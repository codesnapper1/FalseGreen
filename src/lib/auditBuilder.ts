import { scanRepository } from "@/lib/ast/overlapScanner";
import { EXPERIMENT_FLAG } from "@/lib/checkout";
import { verificationChecks } from "./verificationChecks";
import { checkoutTarget, isAcmeDemoAdapter } from "@/lib/checkoutExecution";
import { connectedProbeUrl } from "@/lib/connectedCheckoutProbe";
import { experimentUrl, liveWritesEnabled, readExperiment } from "@/lib/flagsmith/integration";
import { computeAggregateBayesian, computeCohortBreakdown, computeCohortSrm, computeHeterogeneity, computeSrm } from "@/lib/stats/integrityEngine";
import { readCohortSnapshot } from "@/lib/telemetry/cohortSnapshot";
import { readExposureTrace } from "@/lib/telemetry/exposureTrace";
import { createInitialCohortCounts } from "@/lib/telemetry/store";
import { auditMode, type WorkbenchSession } from "@/lib/workbenchSession";
import type { WorkbenchReport } from "@/lib/workbenchTypes";

const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Experiment evidence could not be loaded.";

let cachedFindings: WorkbenchReport["findings"] | undefined;
function sandboxFindings() {
  if (process.env.NODE_ENV === "production" && cachedFindings) return cachedFindings;
  cachedFindings = scanRepository().findings.filter(finding => finding.defectType === "CROSS_FLAG_COLLISION");
  return cachedFindings;
}

export async function loadAuditEvidence() {
  const mode = auditMode();
  const sandbox = mode === "sandbox";
  const live = sandbox ? null : await readExperiment().catch((error: unknown) => ({ error: errorMessage(error) }));
  const snapshot = live && !("error" in live) ? live : null;
  const telemetry = snapshot ? await readCohortSnapshot(snapshot).catch((error: unknown) => ({
    error: error instanceof Error && !("code" in error) && !(error instanceof SyntaxError)
      ? error.message : "Could not read the configured cohort telemetry.",
  })) : null;
  const counts = sandbox ? createInitialCohortCounts() : Array.isArray(telemetry) ? telemetry : [];
  const exposureTrace = snapshot ? await readExposureTrace(snapshot, counts) : null;
  const cohorts = computeCohortBreakdown(counts);
  const totals = snapshot ? [{
    cohort: "starter" as const,
    label: "All recorded identities",
    ...snapshot,
    variantErrors: 0,
    collidingFlag: null,
    avgMonthlyValueUsd: 0,
  }] : counts;
  const [control, express] = totals.reduce(([control, express], cohort) => [
    control + cohort.controlExposures, express + cohort.variantExposures,
  ], [0, 0]);
  const expectedSplit: [number, number] = snapshot?.expectedSplit ?? [0.5, 0.5];
  const enoughData = (control + express) * Math.min(...expectedSplit) >= 5;
  const srm = enoughData ? computeSrm(control, express, expectedSplit, 0.001) : null;
  const srmPattern = counts.length ? computeCohortSrm(
    counts.filter((row) => (row.controlExposures + row.variantExposures) * Math.min(...expectedSplit) >= 5),
    expectedSplit,
  ) : null;
  const aggregate = sandbox && control > 0 && express > 0 ? computeAggregateBayesian(totals) : null;
  const inference = snapshot?.flagsmithInference;
  const range = inference ? [inference.low, inference.high] : aggregate?.credibleInterval95;
  const liftEvidence: WorkbenchReport["liftEvidence"] = range
    ? range[0] > 0 ? "express" : range[1] < 0 ? "standard" : "inconclusive"
    : snapshot && (control < 50 || express < 50 || snapshot.controlConversions < 5 || snapshot.variantConversions < 5)
      ? "collecting" : "unavailable";
  const dataError = live && "error" in live ? live.error
    : snapshot?.stale ? "The Flagsmith results are over an hour old. Refresh results before relying on this audit."
    : !srm ? "There are too few recorded exposures to check the allocation."
    : null;
  const cohortError = sandbox ? null
    : telemetry && "error" in telemetry ? telemetry.error
    : !telemetry ? "Live cohort checks are pending experiment results."
    : counts.some((row) => row.controlExposures < 5 || row.variantExposures < 5)
      ? "Each checked cohort needs more observations from both arms."
      : null;
  const findings = sandbox ? sandboxFindings() : [];
  return { mode, sandbox, exposureTrace, nativeSrmPValue: snapshot?.nativeSrmPValue ?? null,
    liftEvidence, armCounts: totals.length ? {
      control, express,
      controlConversions: totals.reduce((sum, row) => sum + row.controlConversions, 0),
      expressConversions: totals.reduce((sum, row) => sum + row.variantConversions, 0),
    } : null, flagsmithInference: snapshot?.flagsmithInference ?? null,
    dataAsOf: snapshot?.asOf ?? null, dataError, cohortError, aggregate, srm, srmPattern, cohorts, counts, findings };
}

export function composeAuditReport(session: WorkbenchSession, evidence: Awaited<ReturnType<typeof loadAuditEvidence>>): WorkbenchReport {
  const { mode, sandbox, dataAsOf, dataError, cohortError, aggregate, srm, srmPattern, cohorts, counts, findings } = evidence;
  const contained = Boolean(
    session.receipt?.verified && session.receipt.proposal.to &&
    session.latest?.enterprise.flags.containmentEnabled &&
    session.latest.enterprise.status === 200
  );
  const reasons: string[] = [];
  if (!dataError && evidence.nativeSrmPValue !== null && evidence.nativeSrmPValue < 0.001) {
    reasons.push("Flagsmith reports a sample-ratio mismatch in the experiment exposure counts.");
  }
  if (!dataError && srm?.isViolation) reasons.push("Exposure counts do not match the configured allocation. Collect fresh measurements after investigating the mismatch.");
  if (!dataError && srmPattern && !srm?.isViolation) {
    const mismatched = srmPattern.cohorts.filter((cohort) => cohort.isViolation);
    if (mismatched.length) reasons.push(`Exposure allocation is inconsistent for ${mismatched.map((cohort) => cohort.label).join(", ")}.`);
  }
  for (const cohort of cohorts) {
    if (cohort.cohort === "enterprise" && contained && sandbox) continue;
    if (cohort.errorRate > 0.02) reasons.push(`${cohort.label} exceeds the 2% checkout error limit in the measured window.`);
    else if (cohort.status === "critical") reasons.push(`${cohort.label} has a large conversion drop in the measured window.`);
  }
  const reversals = computeHeterogeneity(counts).reversedSegments.filter((cohort) =>
    !(sandbox && contained && cohort.cohort === "enterprise") &&
    !cohorts.some((row) => row.cohort === cohort.cohort && (row.status === "critical" || row.errorRate > 0.02))
  );
  if (!dataError && !cohortError && reversals.length && evidence.armCounts && evidence.armCounts.control > 0 && evidence.armCounts.express > 0 &&
      evidence.armCounts.expressConversions / evidence.armCounts.express > evidence.armCounts.controlConversions / evidence.armCounts.control) {
    reasons.push(`The positive aggregate masks a conversion drop in ${reversals.map((cohort) => cohort.label).join(", ")}.`);
  }
  const receipt = session.receipt;
  const allocation = receipt?.proposal.allocation;
  const allocationAfter = receipt?.allocationReadback?.value;
  const allocationDrift = Boolean(allocation && allocationAfter && allocation[1] !== allocationAfter[1]);
  if (allocationDrift) reasons.push("Configured experiment allocation changed during containment.");
  const integrity = reasons.length ? "blocked" : dataError || cohortError ? "unavailable" : "pass";
  const checked = session.latest ? Date.parse(session.latest.checkedAt) : NaN;
  const validationMissing = !sandbox && (session.latest?.target !== "application" ||
    session.latest.enterprise.flags.source !== "flagsmith" || session.latest.pro.flags.source !== "flagsmith" ||
    !Number.isFinite(checked) || checked > Date.now() + 60_000 || Date.now() - checked > 60 * 60 * 1000);
  if (!validationMissing && !contained && session.latest?.enterprise.error === "MISSING_VAT_PO" && !sandbox) {
    reasons.push("The Enterprise test checkout failed because VAT and purchase order details were missing.");
  } else if (!sandbox && !validationMissing && session.latest && session.latest.enterprise.status !== 200) {
    reasons.push(`The Enterprise validation returned checkout status ${session.latest.enterprise.status}.`);
  }
  if (!sandbox && !validationMissing && session.latest && session.latest.pro.status !== 200) {
    reasons.push(`The Pro validation returned checkout status ${session.latest.pro.status}.`);
  }
  if (!sandbox && !dataError && integrity === "pass" && evidence.liftEvidence === "standard") {
    reasons.push("The Flagsmith interval favors Standard checkout.");
  }
  const validationError = session.probeError
    ? "Checkout validation is unavailable. Rerun the audit before relying on the result."
    : !sandbox && !connectedProbeUrl() ? "Connect your application dry-run endpoint to clear the rollout gate."
    : validationMissing ? "Connected checkout validation is missing or over an hour old. Run the audit to check it again." : null;
  const checkoutReadback = validationError || !session.latest ? "unavailable"
    : session.latest.enterprise.status === 200 && session.latest.pro.status === 200 ? "pass" : "failed";
  const liftHold = !sandbox && evidence.liftEvidence !== "express" && evidence.liftEvidence !== "standard"
    ? "Fresh Flagsmith evidence does not yet establish positive Express lift." : null;
  const changeHold = receipt && !receipt.verified ? "The approved flag change still needs verification." : null;
  const demoHold = !sandbox && isAcmeDemoAdapter() ? "The Acme demo application provides test readback only." : null;
  const missing = [dataError, cohortError, validationError, liftHold, changeHold, demoHold].filter((reason): reason is string => Boolean(reason));

  const status = reasons.length ? "BLOCK" : missing.length ? "UNKNOWN" : "PASS";
  const checks = verificationChecks(session);
  checks.push({ label: "Full rollout decision", state: status === "BLOCK" ? "failed" : status === "UNKNOWN" ? "unavailable" : "passed",
    detail: srm?.isViolation ? `Expected ${srm.expectedSplit.map(value => Math.round(value * 100)).join("/")} · observed ${[srm.controlPct, srm.variantPct].map(value => Math.round(value * 100)).join("/")}`
      : reasons[0] || missing[0] || "Connected checks passed." });
  return {
    mode,
    experimentKey: EXPERIMENT_FLAG,
    checkedAt: new Date().toISOString(),
    source: sandbox ? "Seeded experiment snapshot" : "Flagsmith experiment results",
    dataAsOf,
    nativeSrmPValue: evidence.nativeSrmPValue,
    exposureTrace: evidence.exposureTrace,
    liftEvidence: evidence.liftEvidence,
    armCounts: evidence.armCounts,
    integrity,
    checkoutReadback,
    verificationChecks: checks,
    flagsmithInference: evidence.flagsmithInference,
    dataError,
    cohortError,
    experimentUrl: sandbox ? null : experimentUrl(),
    aggregate,
    srm,
    srmPattern,
    cohorts,
    findings,
    gate: { status, reasons: [...reasons, ...missing] },
    latest: session.latest,
    proposal: session.proposal,
    receipt: session.receipt,
    writesEnabled: sandbox || liveWritesEnabled(),
    activity: session.activity ?? [],
    workflow: session.workflow ?? null,
    checkoutTarget: checkoutTarget(),
  };
}

export async function buildAuditReport(session: WorkbenchSession): Promise<WorkbenchReport> {
  return composeAuditReport(session, await loadAuditEvidence());
}
