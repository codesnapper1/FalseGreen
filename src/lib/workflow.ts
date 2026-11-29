import { checkpoint } from "./liveState";
import type { WorkbenchSession } from "./workbenchSession";
import type { WorkflowKind, WorkflowPhase, WorkflowRun } from "./workbenchTypes";

const sessions = new WeakMap<WorkflowRun, WorkbenchSession>();

const phases: Record<WorkflowKind, WorkflowPhase[]> = {
  audit: ["evidence", "checkout", "decision"],
  containment: ["preflight", "write", "readback", "evidence"],
  undo: ["preflight", "write", "readback", "evidence"],
};

export function startWorkflow(session: WorkbenchSession, kind: WorkflowKind, requestedId: unknown) {
  const id = typeof requestedId === "string" && /^[0-9a-f-]{36}$/i.test(requestedId) ? requestedId : crypto.randomUUID();
  const run: WorkflowRun = {
    id,
    kind,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    status: "running",
    summary: null,
    steps: phases[kind].map((phase) => ({ phase, state: "queued", detail: null })),
  };
  sessions.set(run, session);
  session.workflow = run;
  return run;
}

export function recordWorkflowStep(run: WorkflowRun, phase: WorkflowPhase, state: WorkflowRun["steps"][number]["state"], detail?: string) {
  const step = run.steps.find((step) => step.phase === phase);
  if (step) {
    if (state === "running") {
      step.startedAt ??= new Date().toISOString();
    } else if (step.state === "running") {
      step.finishedAt = new Date().toISOString();
    }
    step.state = state;
    step.detail = detail ?? null;
    const session = sessions.get(run);
    if (session) checkpoint(session);
  }
}

export function finishWorkflow(run: WorkflowRun, status: Exclude<WorkflowRun["status"], "running">, summary: string) {
  const finishedAt = new Date().toISOString();
  if (status === "failed") {
    for (const step of run.steps) {
      if (step.state === "running") {
        step.state = "failed";
        step.detail = summary;
        step.finishedAt = finishedAt;
      }
    }
  }
  run.status = status;
  run.summary = summary;
  run.finishedAt = finishedAt;
}
