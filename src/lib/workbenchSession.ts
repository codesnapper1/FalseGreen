import { readLiveSession } from "./liveState";
import { cookies } from "next/headers";
import type { AuditMode, ChangeReceipt, ContainmentProposal, ProbePair, WorkbenchEvent, WorkflowRun } from "./workbenchTypes";

export interface WorkbenchSession {
  sandboxContainment: boolean;
  latest: ProbePair | null;
  probeError?: string;
  proposal: ContainmentProposal | null;
  receipt: ChangeReceipt | null;
  busy: boolean;
  activity: WorkbenchEvent[];
  workflow: WorkflowRun | null;
}

const COOKIE = "falsegreen_demo";
const processState = globalThis as typeof globalThis & { falseGreenWorkbenchSessions?: Map<string, WorkbenchSession> };
const sessions = processState.falseGreenWorkbenchSessions ??= new Map<string, WorkbenchSession>();

export function auditMode(): AuditMode {
  return process.env.FALSEGREEN_MODE === "flagsmith" ? "flagsmith" : "sandbox";
}

function emptySession(): WorkbenchSession {
  return { sandboxContainment: false, latest: null, proposal: null, receipt: null, busy: false, activity: [], workflow: null };
}

export async function workbenchSession(): Promise<WorkbenchSession> {
  if (auditMode() === "flagsmith") return readLiveSession(emptySession());
  const jar = await cookies();
  const key = jar.get(COOKIE)?.value;
  const existing = key && sessions.get(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  if (sessions.size >= 500) {
    const idle = [...sessions].find(([, value]) => !value.busy);
    if (!idle) throw new Error("Sandbox capacity reached. Try again when another run finishes.");
    sessions.delete(idle[0]);
  }
  const session = emptySession();
  sessions.set(id, session);
  jar.set(COOKIE, id, { httpOnly: true, sameSite: "strict", path: "/", maxAge: 86_400 });
  return session;
}

export function recordWorkbenchEvent(session: WorkbenchSession, event: Omit<WorkbenchEvent, "id" | "at">) {
  session.activity = [
    { ...event, id: crypto.randomUUID(), at: new Date().toISOString() },
    ...(session.activity ?? []),
  ].slice(0, 40);
}
