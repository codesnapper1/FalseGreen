import { NextResponse } from "next/server";
import { composeAuditReport, loadAuditEvidence } from "@/lib/auditBuilder";
import { workbenchSession } from "@/lib/workbenchSession";

export async function GET() {
  const evidence = await loadAuditEvidence();
  const session = await workbenchSession();
  const report = composeAuditReport(session, evidence);
  if (session.busy) {
    report.gate = { status: "UNKNOWN", reasons: ["A check or change is in progress. Query the gate again when it finishes."] };
  }
  const status = report.gate.status === "PASS" && report.mode === "flagsmith" ? 200
    : report.gate.status === "BLOCK" ? 409 : 503;
  return NextResponse.json({
    experiment: report.experimentKey,
    gate: report.gate,
    mode: report.mode,
    asOf: report.dataAsOf,
    integrity: report.integrity,
    liftEvidence: report.liftEvidence,
    checkoutReadback: report.checkoutReadback,
  }, { status, headers: { "Cache-Control": "no-store" } });
}
