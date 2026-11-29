import { serviceUrl, readServiceJson } from "../trustedJson";
import { readFile } from "node:fs/promises";
import { isPlan } from "../checkout";
import { experimentId, type readExperiment } from "../flagsmith/integration";
import type { RawCohortCounts } from "../stats/integrityEngine";

const keys = ["controlExposures", "controlConversions", "variantExposures", "variantConversions", "variantErrors"] as const;

export async function readCohortSnapshot(experiment: Awaited<ReturnType<typeof readExperiment>>): Promise<RawCohortCounts[]> {
  const path = process.env.FALSEGREEN_COHORT_FILE;
  const endpoint = process.env.FALSEGREEN_COHORT_URL?.trim();
  if (endpoint && path) throw new Error("Choose one cohort data source in the server configuration.");
  let data;
  if (endpoint) {
    const url = serviceUrl(endpoint, "the cohort telemetry URL");
    url.searchParams.set("experimentId", experimentId());
    url.searchParams.set("asOf", experiment.asOf);
    data = await readServiceJson(url, process.env.FALSEGREEN_COHORT_TOKEN, "Cohort telemetry");
  } else if (path) {
    data = JSON.parse(await readFile(path, "utf8"));
  } else {
    throw new Error("Connect the cohort telemetry endpoint or configure a matching snapshot file.");
  }
  if (String(data?.experimentId) !== experimentId() || Date.parse(data?.asOf) !== Date.parse(experiment.asOf)) {
    throw new Error("The cohort telemetry does not match the experiment and results window.");
  }
  if (!Array.isArray(data.cohorts) || data.cohorts.length !== 3) throw new Error("Cohort telemetry must include Starter, Pro, and Enterprise.");
  const cohorts: RawCohortCounts[] = data.cohorts.map((row: Record<string, unknown>) => {
    if (!row || !isPlan(row.cohort) || keys.some((key) =>
      typeof row[key] !== "number" || !Number.isSafeInteger(row[key]) || row[key] < 0
    )) throw new Error("Cohort telemetry contains invalid counts.");
    const counts = Object.fromEntries(keys.map((key) => [key, row[key]])) as Pick<RawCohortCounts, typeof keys[number]>;
    if (counts.controlConversions > counts.controlExposures ||
        counts.variantConversions + counts.variantErrors > counts.variantExposures) {
      throw new Error("Cohort conversions and errors cannot exceed exposed identities.");
    }
    return {
      ...counts,
      cohort: row.cohort,
      label: row.cohort[0].toUpperCase() + row.cohort.slice(1),
      collidingFlag: null,
      avgMonthlyValueUsd: 0,
    };
  });
  if (new Set(cohorts.map((row) => row.cohort)).size !== 3 ||
      keys.slice(0, 4).some((key) => cohorts.reduce((sum, row) => sum + row[key], 0) !== experiment[key as Exclude<typeof keys[number], "variantErrors">])) {
    throw new Error("Cohort totals do not reconcile with the Flagsmith results.");
  }
  return cohorts;
}
