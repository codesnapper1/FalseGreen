import { beginOperation, checkpoint } from "@/lib/liveState";
import { NextResponse } from "next/server";
import { composeAuditReport, loadAuditEvidence } from "@/lib/auditBuilder";
import { refreshProbes } from "@/lib/changeApproval";
import { recordWorkflowStep, finishWorkflow, startWorkflow } from "@/lib/workflow";
import { workbenchSession } from "@/lib/workbenchSession";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const session = await workbenchSession();
  if (!beginOperation(session)) return NextResponse.json({ error: "An audit or change is already in progress." }, { status: 409 });
  const run = startWorkflow(session, "audit", body?.runId);
  try {
    recordWorkflowStep(run, "evidence", "running");
    const evidence = await loadAuditEvidence();
    const issue = evidence.dataError || evidence.cohortError;
    recordWorkflowStep(run, "evidence", issue ? "attention" : "done",
      issue || (evidence.sandbox ? "Sample snapshot read." : "Flagsmith results and matching cohort data read."));
    recordWorkflowStep(run, "checkout", "running");
    const pair = await refreshProbes(session);
    recordWorkflowStep(run, "checkout", "done", `Enterprise HTTP ${pair.enterprise.status} · Pro HTTP ${pair.pro.status}.`);
    run.proposalId = session.proposal?.id;
    recordWorkflowStep(run, "decision", "running");
    const report = composeAuditReport(session, evidence);
    const needsVerification = session.receipt && !session.receipt.verified;
    const summary = needsVerification ? "The last change still needs verification."
      : session.proposal?.to ? "Containment proposal ready. Review it before applying."
      : report.gate.status === "PASS" ? "Audit complete. The rollout gate passed."
      : "Audit complete. The rollout is still held.";
    recordWorkflowStep(run, "decision", report.gate.status === "PASS" ? "done" : "attention", summary);
    finishWorkflow(run, report.gate.status === "PASS" ? "done" : "attention", summary);
    return NextResponse.json(report);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "The audit could not finish.";
    finishWorkflow(run, "failed", detail);
    return NextResponse.json({ error: detail }, { status: 503 });
  } finally {
    checkpoint(session, true);
  }
}
