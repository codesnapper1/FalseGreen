import { beginOperation, checkpoint } from "@/lib/liveState";
import { NextResponse } from "next/server";
import { composeAuditReport, loadAuditEvidence } from "@/lib/auditBuilder";
import { applyProposal, ChangeConflict, markProbesUnavailable, operatorAuthorized } from "@/lib/changeApproval";
import { workbenchSession } from "@/lib/workbenchSession";
import { finishWorkflow, recordWorkflowStep, startWorkflow } from "@/lib/workflow";

export async function approveChange(request: Request, desired: boolean) {
  if (!operatorAuthorized(request)) {
    return NextResponse.json({ error: "A valid operator token is required for this change." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body.proposalId !== "string") {
    return NextResponse.json({ error: "Review and explicitly approve the current proposal." }, { status: 400 });
  }
  const session = await workbenchSession();
  if (!beginOperation(session)) return NextResponse.json({ error: "A checkout check or change is already in progress." }, { status: 409 });
  const previous = session.workflow;
  const audit = previous?.kind === "audit" && previous.finishedAt && previous.proposalId === body.proposalId
    ? previous : undefined;
  const priorReceipt = session.receipt;
  const run = startWorkflow(session, desired ? "containment" : "undo", body.runId);
  const attachTiming = () => {
    if (session.receipt && session.receipt !== priorReceipt && session.receipt.proposal.id === body.proposalId) {
      session.receipt.timing = { audit, change: run };
    }
  };
  try {
    await applyProposal(session, body.proposalId, desired, run, body.simulateUnavailable === true);
    recordWorkflowStep(run, "evidence", "running");
    const evidence = await loadAuditEvidence();
    const report = composeAuditReport(session, evidence);
    const held = report.gate.status !== "PASS";
    recordWorkflowStep(run, "evidence", held ? "attention" : "done",
      held ? "Rollout remains held. See the blockers in the decision panel." : "The latest rollout gate passed.");
    const verified = Boolean(session.receipt?.verified);
    finishWorkflow(run, verified ? "done" : "attention",
      verified ? (desired ? "Containment verified." : "Undo verified.") + (held ? " Full rollout remains held." : "")
        : "Change requested. Checkout readback still needs verification.");
    attachTiming();
    return NextResponse.json(report);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Could not apply the proposed change.";
    const activePhase = run.steps.find((step) => step.state === "running")?.phase;
    if (!(error instanceof ChangeConflict) && activePhase !== "evidence") markProbesUnavailable(session, detail);
    finishWorkflow(run, "failed", detail);
    attachTiming();
    return NextResponse.json({
      error: detail,
    }, { status: error instanceof ChangeConflict ? 409 : 502 });
  } finally {
    checkpoint(session, true);
  }
}

