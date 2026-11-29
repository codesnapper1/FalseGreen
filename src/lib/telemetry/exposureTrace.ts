import { readFile } from "node:fs/promises";
import { experimentId, type readExperiment } from "../flagsmith/integration";
import type { RawCohortCounts } from "../stats/integrityEngine";
import type { ExposureTrace } from "../workbenchTypes";

const fields = ["controlExposures", "controlConversions", "variantExposures", "variantConversions", "variantErrors"] as const;
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export async function readExposureTrace(
  snapshot: Awaited<ReturnType<typeof readExperiment>>,
  cohorts: RawCohortCounts[],
): Promise<ExposureTrace | null> {
  // The reconciliation step validates these cohort counts against the live
  // snapshot. Require the same per-plan rows before attributing a gap.
  if (snapshot.stale || cohorts.length !== 3 || !process.env.FALSEGREEN_COHORT_FILE) return null;
  try {
    const path = process.env.FALSEGREEN_REPLAY_FILE || ".falsegreen/replay.json";
    const replay = JSON.parse(await readFile(path, "utf8"));
    const completed = typeof replay?.completedAt === "string" ? Date.parse(replay.completedAt) : NaN;
    if (replay?.experiment !== experimentId() || replay.traffic !== "synthetic" ||
        typeof replay.simulatedExposureLoss !== "boolean" || !Number.isFinite(completed) ||
        completed > Date.parse(snapshot.asOf)) return null;

    const plans: ExposureTrace["plans"] = [];
    for (const row of cohorts) {
      const counts = replay.cohorts?.[row.cohort];
      const assigned = replay.assignments?.[row.cohort];
      if (!counts || fields.some(field => counts[field] !== row[field]) ||
          !isCount(assigned?.control) || !isCount(assigned?.express) ||
          assigned.control !== row.controlExposures || assigned.express < row.variantExposures) return null;
      plans.push({ plan: row.label, assignedExpress: assigned.express, queuedExpress: row.variantExposures });
    }
    const assignedExpress = plans.reduce((sum, plan) => sum + plan.assignedExpress, 0);
    const queuedExpress = plans.reduce((sum, plan) => sum + plan.queuedExpress, 0);
    if (!Number.isSafeInteger(assignedExpress) || queuedExpress !== snapshot.variantExposures ||
        replay.simulatedExposureLoss !== (assignedExpress > queuedExpress)) return null;
    return {
      asOf: snapshot.asOf,
      control: snapshot.controlExposures,
      express: { assigned: assignedExpress, queued: queuedExpress, recorded: snapshot.variantExposures },
      plans,
    };
  } catch {
    // Live audit and approval still work when the optional replay file is absent or invalid.
    return null;
  }
}
