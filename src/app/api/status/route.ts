import { NextResponse } from "next/server";
import { liveWritesEnabled, readExperiment } from "@/lib/flagsmith/integration";
import { auditMode } from "@/lib/workbenchSession";

export async function GET() {
  if (auditMode() === "sandbox") return NextResponse.json({ mode: "sandbox", source: "Seeded experiment snapshot" });
  try {
    const snapshot = await readExperiment();
    return NextResponse.json({
      mode: "flagsmith", resultsAvailable: true, asOf: snapshot.asOf, stale: snapshot.stale,
      operatorApprovalConfigured: liveWritesEnabled(),
    });
  } catch (error) {
    return NextResponse.json({
      mode: "flagsmith", resultsAvailable: false,
      error: error instanceof Error ? error.message : "Experiment results unavailable.",
    }, { status: 503 });
  }
}
