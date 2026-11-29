import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { WorkbenchSession } from "./workbenchSession";

// Requests to external services have shorter deadlines than this lease. Every
// phase renews it, and a writer must still own it before dispatching a change.
const leaseMs = 90_000;
interface StoredRow { body: string; revision: number; owner: string | null; expires: number }
interface Handle { scope: string; revision: number; owner?: string }
const handles = new WeakMap<WorkbenchSession, Handle>();
let connection: DatabaseSync | undefined;

function database() {
  if (connection) return connection;
  const file = resolve(process.env.FALSEGREEN_STATE_DB || ".falsegreen/workbench.sqlite");
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS workspaces (
      scope TEXT PRIMARY KEY, body TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0,
      owner TEXT, expires INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS change_receipts (
      scope TEXT NOT NULL, proposal_id TEXT NOT NULL, body TEXT NOT NULL,
      PRIMARY KEY(scope, proposal_id)
    );`);
  connection = db;
  return db;
}

export function closeLiveDatabase() {
  connection?.close();
  connection = undefined;
}

function scopeKey() {
  const target = ["FLAGSMITH_API_BASE", "FLAGSMITH_ENV_KEY", "FLAGSMITH_EXPERIMENT_ID",
    "FLAGSMITH_SDK_API_BASE", "FLAGSMITH_ENTERPRISE_PROBE_ID", "FLAGSMITH_PRO_PROBE_ID", "FALSEGREEN_CHECKOUT_PROBE_URL"];
  return createHash("sha256").update(JSON.stringify(target.map(key => process.env[key] || ""))).digest("hex");
}

export function readLiveSession(empty: WorkbenchSession): WorkbenchSession {
  const db = database();
  const scope = scopeKey();
  db.prepare("INSERT OR IGNORE INTO workspaces(scope, body) VALUES (?, ?)").run(scope, JSON.stringify(empty));
  const row = db.prepare("SELECT * FROM workspaces WHERE scope=?").get(scope) as unknown as StoredRow;
  const session = JSON.parse(row.body) as WorkbenchSession;
  const expired = Boolean(row.owner && row.expires <= Date.now());
  session.busy = Boolean(row.owner && !expired);
  if (expired) {
    const message = "Operation interrupted. Run the audit to reconcile the actual flag and checkout state.";
    session.latest = null;
    session.proposal = null;
    session.probeError = message;
    if (session.receipt) {
      session.receipt.verified = false;
      session.receipt.after = null;
      session.receipt.note = message;
    }
    if (session.workflow?.status === "running") {
      session.workflow.status = "failed";
      session.workflow.summary = message;
      session.workflow.finishedAt = new Date(row.expires).toISOString();
      for (const step of session.workflow.steps.filter(step => step.state === "running")) {
        step.state = "failed";
        step.detail = message;
      }
    }
  }
  handles.set(session, { scope, revision: row.revision });
  return session;
}

export function beginOperation(session: WorkbenchSession) {
  if (session.busy) return false;
  const handle = handles.get(session);
  if (handle) {
    const owner = randomUUID();
    const now = Date.now();
    const result = database().prepare(`UPDATE workspaces SET owner=?, expires=?, revision=revision+1, body=?
      WHERE scope=? AND revision=? AND (owner IS NULL OR expires<=?)`)
      .run(owner, now + leaseMs, JSON.stringify(session), handle.scope, handle.revision, now);
    if (!result.changes) return false;
    handle.owner = owner;
  }
  session.busy = true;
  return true;
}

export function checkpoint(session: WorkbenchSession, release = false) {
  const handle = handles.get(session);
  if (!handle) {
    if (release) session.busy = false;
    return;
  }
  if (!handle.owner) throw new Error("This operation does not hold the workspace lock.");
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const now = Date.now();
    const result = db.prepare(`UPDATE workspaces SET body=?, owner=?, expires=?, revision=revision+1
      WHERE scope=? AND owner=? AND expires>?`).run(JSON.stringify(session), release ? null : handle.owner,
        release ? 0 : now + leaseMs, handle.scope, handle.owner, now);
    if (!result.changes) throw new Error("Operation lease expired. Recheck both checkouts.");
    if (session.receipt) {
      db.prepare("INSERT OR REPLACE INTO change_receipts(scope, proposal_id, body) VALUES (?, ?, ?)")
        .run(handle.scope, session.receipt.proposal.id, JSON.stringify(session.receipt));
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  if (release) {
    session.busy = false;
    delete handle.owner;
  }
}
