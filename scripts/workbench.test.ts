import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";
import { runCheckoutProbes } from "../src/lib/checkoutExecution";
import { composeAuditReport, loadAuditEvidence } from "../src/lib/auditBuilder";
import { applyProposal, ChangeConflict, operatorAuthorized, refreshProbes } from "../src/lib/changeApproval";
import { beginOperation, checkpoint, closeLiveDatabase, readLiveSession } from "../src/lib/liveState";
import { startWorkflow } from "../src/lib/workflow";
import type { WorkbenchSession } from "../src/lib/workbenchSession";
import { readCohortSnapshot } from "../src/lib/telemetry/cohortSnapshot";
import { readExperiment } from "../src/lib/flagsmith/integration";

function blank(): WorkbenchSession {
  return { sandboxContainment: false, latest: null, receipt: null, proposal: null, workflow: null, activity: [], busy: false };
}

test("connected access separates reviewer reads from operator writes", async (t) => {
  const previous = { ...process.env };
  const config = { FALSEGREEN_MODE: "flagsmith", FALSEGREEN_REVIEWER_PASSWORD: "test-reviewer",
    FALSEGREEN_OPERATOR_TOKEN: "test-operator", FLAGSMITH_API_KEY: "fixture", FLAGSMITH_ENV_KEY: "fixture", FLAGSMITH_PROJECT_ID: "12",
    FALSEGREEN_CHECKOUT_PROBE_URL: "https://checkout.example.test/validate" };
  Object.assign(process.env, config);
  t.after(() => {
    for (const key of Object.keys(config)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  const read = new NextRequest("http://localhost/api/audit");
  assert.equal((await middleware(read)).status, 401);
  read.headers.set("authorization", "Basic " + Buffer.from("reviewer:test-reviewer").toString("base64"));
  assert.equal((await middleware(read)).status, 200);
  assert.equal(operatorAuthorized(read), false);
  const write = new NextRequest("http://localhost/api/approve", { method: "POST", headers: {
    host: "localhost", authorization: "Bearer test-operator", origin: "http://localhost",
  } });
  assert.equal((await middleware(write)).status, 200);
  assert.equal(operatorAuthorized(write), true);
  write.headers.set("origin", "https://different.example.test");
  assert.equal((await middleware(write)).status, 403);
});

test("operator approval verifies only the scoped change, rejects replay and supports undo", async () => {
  process.env.FALSEGREEN_MODE = "sandbox";
  const session = blank();
  await refreshProbes(session);
  const id = session.proposal!.id;
  const run = startWorkflow(session, "containment", undefined);
  await applyProposal(session, id, true, run);
  assert.equal(session.receipt?.verified, true);
  assert.equal(session.receipt?.before.enterprise.status, 422);
  assert.equal(session.latest?.enterprise.status, 200);
  assert.equal(session.latest?.pro.flags.checkoutVariant, "express_v2");
  assert.ok(session.receipt?.firstVerifiedAt);
  assert.equal(composeAuditReport(session, await loadAuditEvidence()).gate.status, "BLOCK");
  await assert.rejects(applyProposal(session, id, true, run), ChangeConflict);
  await applyProposal(session, session.proposal!.id, false, startWorkflow(session, "undo", undefined));
  assert.equal(session.latest?.enterprise.status, 422);
  assert.equal(session.receipt?.verified, true);
});

test("sandbox keeps the flag readback when checkout is unavailable and rechecks without writing", async () => {
  process.env.FALSEGREEN_MODE = "sandbox";
  const session = blank();
  await refreshProbes(session);
  const id = session.proposal!.id;
  await applyProposal(session, id, true, startWorkflow(session, "containment", undefined), true);
  const receipt = session.receipt!;
  assert.equal(receipt.writeOutcome, "acknowledged");
  assert.equal(receipt.flagReadback?.value, true);
  assert.equal(receipt.verified, false);
  assert.equal(receipt.after, null);
  await refreshProbes(session);
  assert.equal(receipt.verified, true);
  assert.equal(receipt.proposal.id, id);
  const report = composeAuditReport(session, await loadAuditEvidence());
  assert.ok(report.verificationChecks.slice(0, -1).every(check => check.state === "passed"));
  assert.equal(report.verificationChecks.at(-1)?.state, "failed");
  assert.equal(report.gate.status, "BLOCK");
  await applyProposal(session, session.proposal!.id, false, startWorkflow(session, "undo", undefined), true);
  assert.equal(session.receipt?.verified, true);
  assert.equal(session.latest?.enterprise.status, 422);
});

test("approval detects baseline drift before the write", async () => {
  process.env.FALSEGREEN_MODE = "sandbox";
  const session = blank();
  await refreshProbes(session);
  const proposal = session.proposal!;
  proposal.baseline = structuredClone(proposal.baseline!);
  proposal.baseline.pro.identity = "a-different-account";
  await assert.rejects(applyProposal(session, proposal.id, true, startWorkflow(session, "containment", undefined)), ChangeConflict);
  assert.equal(session.sandboxContainment, false);
  assert.equal(session.receipt, null);
});

test("durable approval survives reopening, locks out concurrent writers and closes on interrupted writes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "falsegreen-store-"));
  const file = join(dir, "state.sqlite");
  process.env.FALSEGREEN_STATE_DB = file;
  try {
    const first = readLiveSession(blank());
    const concurrent = readLiveSession(blank());
    assert.ok(beginOperation(first));
    assert.equal(beginOperation(concurrent), false);
    await refreshProbes(first);
    await applyProposal(first, first.proposal!.id, true, startWorkflow(first, "containment", undefined));
    checkpoint(first, true);
    closeLiveDatabase();
    const reloaded = readLiveSession(blank());
    assert.equal(reloaded.receipt?.verified, true);
    assert.ok(reloaded.proposal?.id);
    assert.ok(beginOperation(reloaded));
    startWorkflow(reloaded, "undo", undefined);
    checkpoint(reloaded);
    const db = new DatabaseSync(file);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM change_receipts").get()?.n, 1);
    db.prepare("UPDATE workspaces SET expires=0").run();
    db.close();
    const recovered = readLiveSession(blank());
    assert.equal(recovered.workflow?.status, "failed");
    assert.equal(recovered.receipt?.verified, false);
    assert.equal(recovered.proposal, null);
    assert.equal(recovered.latest, null);
    assert.ok(beginOperation(recovered));
    assert.throws(() => checkpoint(reloaded), /lease expired/);
    checkpoint(recovered, true);
  } finally {
    closeLiveDatabase();
    delete process.env.FALSEGREEN_STATE_DB;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("connected gate enforces matched telemetry, native SRM, application validation and freshness", async (t) => {
  const session = blank();
  process.env.FALSEGREEN_MODE = "sandbox";
  session.sandboxContainment = true;
  await refreshProbes(session);
  const asOf = new Date().toISOString();
  let window = asOf;
  let nativeSrm = 0.9;
  let armCounts = { n: 300, sum: 90 };
  let weight = 50;
  let inference = { lift: 0.12, ci_low: -0.02, ci_high: 0.26, chance_to_win: 0.93 };
  const settings = { FALSEGREEN_MODE: "flagsmith", FLAGSMITH_ENV_KEY: "test", FLAGSMITH_EXPERIMENT_ID: "12",
    FLAGSMITH_API_KEY: "local-test", FLAGSMITH_SDK_API_BASE: "https://sdk.example.test/api/v1/", FALSEGREEN_COHORT_URL: "https://telemetry.example.test/results" };
  const previous = { ...process.env };
  Object.assign(process.env, settings);
  delete process.env.FALSEGREEN_COHORT_FILE;
  delete process.env.FALSEGREEN_CHECKOUT_PROBE_URL;
  delete process.env.FLAGSMITH_CHECKOUT_METRIC_ID;
  t.after(() => {
    for (const key of [...Object.keys(settings), "FALSEGREEN_COHORT_FILE", "FALSEGREEN_CHECKOUT_PROBE_URL", "FLAGSMITH_CHECKOUT_METRIC_ID"]) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  t.mock.method(globalThis, "fetch", async (input: URL | string) => {
    const url = new URL(input);
    if (url.hostname === "sdk.example.test") {
      const flags = [
        { feature: { name: "checkout_flow_v2", id: 1 }, enabled: true, feature_state_value: "express_v2" },
        { feature: { name: "checkout_enterprise_containment", id: 2 }, enabled: true, feature_state_value: null },
        { feature: { name: "legacy_vat_invoicing", id: 3 }, enabled: true, feature_state_value: null },
      ];
      return Response.json(url.pathname.includes("identities") ? { traits: [], flags } : flags);
    }
    if (url.hostname === "checkout.example.test") {
      const enterprise = url.searchParams.get("plan") === "enterprise";
      assert.ok(url.searchParams.get("identity"));
      return Response.json({ dryRun: true, assignedVariant: "express_v2", checkoutVariant: enterprise ? "control" : "express_v2",
        checkoutStatus: 200, sentVatDetails: enterprise });
    }
    if (url.hostname === "telemetry.example.test") {
      assert.equal(url.searchParams.get("asOf"), asOf);
      assert.equal(url.searchParams.get("experimentId"), "12");
      return Response.json({ experimentId: "12", asOf: window, cohorts: ["starter", "pro", "enterprise"].map(cohort => ({
        cohort, controlExposures: 100, controlConversions: 30, variantExposures: 100, variantConversions: 30, variantErrors: 0,
      })) });
    }
    if (url.pathname.endsWith("/results/")) {
      const arm = armCounts;
      return Response.json({ results: { as_of: asOf, payload: { srm_p_value: nativeSrm,
        metrics: [{ metric_id: 1, variants: { control: arm, express_v2: arm },
          inference: { express_v2: inference } }] } } });
    }
    return Response.json({ started_at: asOf, feature: { name: "checkout_flow_v2",
      multivariate_options: [{ key: "express_v2", id: 2 }] }, experiment_rollout: { feature_state_value: { value: "control" },
      multivariate_feature_state_values: [{ multivariate_feature_option: 2, percentage_allocation: weight }] },
      metrics: [{ metric: 1, metric_name: "checkout_completed", aggregation: "occurrence" }] });
  });
  const evidence = await loadAuditEvidence();
  assert.equal(evidence.dataError, null);
  assert.equal(evidence.cohortError, null);
  assert.deepEqual(composeAuditReport(session, evidence).flagsmithInference,
    { lift: 0.12, low: -0.02, high: 0.26, chanceToWin: 0.93 });
  inference = { ...inference, chance_to_win: 93 };
  assert.equal((await readExperiment()).flagsmithInference, null);
  assert.equal(composeAuditReport(session, evidence).gate.status, "UNKNOWN");
  process.env.FALSEGREEN_CHECKOUT_PROBE_URL = "https://checkout.example.test/validate";
  assert.equal(composeAuditReport(blank(), evidence).gate.status, "UNKNOWN");
  assert.equal(composeAuditReport(session, evidence).gate.status, "UNKNOWN");
  session.latest = await runCheckoutProbes(session);
  assert.equal(session.latest.target, "application");
  assert.equal(composeAuditReport(session, evidence).gate.status, "UNKNOWN");
  inference = { lift: 0.12, ci_low: 0.02, ci_high: 0.26, chance_to_win: 0.98 };
  const healthy = await loadAuditEvidence();
  assert.equal(composeAuditReport(session, healthy).gate.status, "PASS");
  inference = { lift: -0.12, ci_low: -0.26, ci_high: -0.02, chance_to_win: 0.02 };
  assert.equal(composeAuditReport(session, await loadAuditEvidence()).gate.status, "BLOCK");
  armCounts = { n: 40, sum: 4 };
  assert.equal((await loadAuditEvidence()).liftEvidence, "collecting");
  armCounts = { n: 300, sum: 90 };
  inference = { lift: 0.12, ci_low: 0.02, ci_high: 0.26, chance_to_win: 0.98 };
  const before = structuredClone(session.latest);
  before.enterprise.flags.checkoutVariant = "express_v2";
  before.enterprise.flags.containmentEnabled = false;
  before.enterprise.status = 422;
  before.enterprise.error = "MISSING_VAT_PO";
  session.receipt = { proposal: { id: "change", mode: "flagsmith", environment: "test", flag: "checkout_enterprise_containment",
    from: false, to: true, baseline: before, allocation: [0.5, 0.5] }, appliedAt: asOf, before, after: null,
    verified: false, note: "", writeOutcome: "uncertain" };
  weight = 60;
  await refreshProbes(session);
  assert.equal(session.receipt.verified, false);
  assert.equal(composeAuditReport(session, await loadAuditEvidence()).verificationChecks[2]?.state, "failed");
  weight = 50;
  await refreshProbes(session);
  assert.equal(session.receipt.verified, true);
  assert.equal(session.receipt.writeOutcome, "uncertain");
  session.receipt = null;
  nativeSrm = 0.00001;
  assert.equal(composeAuditReport(session, await loadAuditEvidence()).gate.status, "BLOCK");
  session.latest!.checkedAt = new Date(0).toISOString();
  assert.equal(composeAuditReport(session, evidence).gate.status, "UNKNOWN");
  window = new Date(0).toISOString();
  await assert.rejects(readCohortSnapshot(await readExperiment()), /results window/);
});
