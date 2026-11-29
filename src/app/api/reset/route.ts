import { NextResponse } from "next/server";
import { buildAuditReport } from "@/lib/auditBuilder";
import { auditMode, workbenchSession } from "@/lib/workbenchSession";

export async function POST() {
  if (auditMode() !== "sandbox") return NextResponse.json({ error: "Reset is available only in the sandbox." }, { status: 403 });
  const session = await workbenchSession();
  if (session.busy) return NextResponse.json({ error: "Wait for the current operation to finish." }, { status: 409 });
  session.sandboxContainment = false;
  session.latest = null;
  session.probeError = undefined;
  session.proposal = null;
  session.receipt = null;
  session.activity = [];
  session.workflow = null;
  return NextResponse.json(await buildAuditReport(session));
}
