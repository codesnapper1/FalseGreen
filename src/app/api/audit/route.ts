import { NextResponse } from "next/server";
import { composeAuditReport, loadAuditEvidence } from "@/lib/auditBuilder";
import { workbenchSession } from "@/lib/workbenchSession";

export async function GET() {
  const evidence = await loadAuditEvidence();
  return NextResponse.json(composeAuditReport(await workbenchSession(), evidence), {
    headers: { "Cache-Control": "no-store" },
  });
}
