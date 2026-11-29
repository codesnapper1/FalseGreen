import { composeAuditReport, loadAuditEvidence } from "../src/lib/auditBuilder";
import { applyProposal, refreshProbes } from "../src/lib/changeApproval";
import { computeAggregateBayesian, computeCohortBreakdown, computeCohortSrm, computeSrm } from "../src/lib/stats/integrityEngine";
import { startWorkflow } from "../src/lib/workflow";
import type { WorkbenchSession } from "../src/lib/workbenchSession";
import type { WorkbenchReport } from "../src/lib/workbenchTypes";

type Evidence = Awaited<ReturnType<typeof loadAuditEvidence>>;
type Scenario = {
  name: string;
  session: WorkbenchSession;
  evidence: Evidence;
  expected: WorkbenchReport["gate"]["status"];
  reason?: RegExp;
  checkoutReadback?: WorkbenchReport["checkoutReadback"];
};

function seededEvidence(base: Evidence, counts: Evidence["counts"]): Evidence {
  const sum = (key: "controlExposures" | "variantExposures" | "controlConversions" | "variantConversions") =>
    counts.reduce((total, cohort) => total + cohort[key], 0);
  const control = sum("controlExposures");
  const express = sum("variantExposures");
  const expectedSplit: [number, number] = [0.5, 0.5];
  const srm = (control + express) / 2 >= 5 ? computeSrm(control, express, expectedSplit, 0.001) : null;
  const aggregate = control > 0 && express > 0 ? computeAggregateBayesian(counts) : null;
  const range = aggregate?.credibleInterval95;
  const liftEvidence = !range ? "unavailable" : range[0] > 0 ? "express" : range[1] < 0 ? "standard" : "inconclusive";
  return {
    ...base, counts, cohorts: computeCohortBreakdown(counts), srm, aggregate, liftEvidence,
    srmPattern: counts.length ? computeCohortSrm(counts, expectedSplit) : null,
    armCounts: { control, express, controlConversions: sum("controlConversions"), expressConversions: sum("variantConversions") },
    dataError: srm ? null : "There are too few recorded exposures to check the allocation.",
  };
}

async function main() {
  process.env.FALSEGREEN_MODE = "sandbox";
  const incident = await loadAuditEvidence();
  const baseline: WorkbenchSession = {
    sandboxContainment: false, latest: null, receipt: null, proposal: null, workflow: null, activity: [], busy: false,
  };
  await refreshProbes(baseline);
  if (!baseline.proposal?.to) throw new Error("The seeded checkout failure did not produce a sandbox proposal.");
  const id = baseline.proposal.id;
  const contained = structuredClone(baseline);
  await applyProposal(contained, id, true, startWorkflow(contained, "containment", undefined));
  const incomplete = structuredClone(baseline);
  await applyProposal(incomplete, id, true, startWorkflow(incomplete, "containment", undefined), true);
  if (!contained.receipt?.verified || incomplete.receipt?.verified !== false) {
    throw new Error("Sandbox checkout verification did not match the scenario setup.");
  }
  const drift = structuredClone(contained);
  drift.receipt = { ...contained.receipt, verified: false, allocationReadback: { value: [0.4, 0.6], at: contained.receipt.appliedAt } };
  const balanced = incident.counts.map(row => ({ ...row, controlExposures: 1_000, variantExposures: 1_000,
    controlConversions: 250, variantConversions: 400, variantErrors: 0 }));
  const healthy = seededEvidence(incident, balanced);
  const hiddenSkew = seededEvidence(incident, balanced.map((row, index) => {
    const controlExposures = [1_500, 500, 1_000][index];
    const variantExposures = 2_000 - controlExposures;
    return { ...row, controlExposures, variantExposures,
      controlConversions: controlExposures / 4, variantConversions: variantExposures * 0.4 };
  }));
  const cohortErrors = seededEvidence(incident, balanced.map(row => row.cohort === "pro" ? { ...row, variantErrors: 35 } : row));

  const scenarios: Scenario[] = [
    { name: "Balanced exposures and verified checkout", session: contained, evidence: healthy, expected: "PASS", checkoutReadback: "pass" },
    { name: "Seeded checkout incident", session: baseline, evidence: incident, expected: "BLOCK",
      reason: /exposure counts do not match/i, checkoutReadback: "failed" },
    { name: "Checkout recovered while exposure skew persists", session: contained, evidence: incident, expected: "BLOCK",
      reason: /exposure counts do not match/i, checkoutReadback: "pass" },
    { name: "Cohort skew hidden by balanced aggregate", session: contained, evidence: hiddenSkew, expected: "BLOCK",
      reason: /allocation is inconsistent for/i },
    { name: "Pro errors exceed the checkout guardrail", session: contained, evidence: cohortErrors, expected: "BLOCK",
      reason: /Pro exceeds the 2% checkout error limit/ },
    { name: "Experiment allocation drifts during containment", session: drift, evidence: healthy, expected: "BLOCK",
      reason: /allocation changed during containment/ },
    { name: "Exposure evidence missing", session: contained, evidence: seededEvidence(incident, []), expected: "UNKNOWN",
      reason: /too few recorded exposures/ },
    { name: "Approved change awaits checkout readback", session: incomplete, evidence: healthy, expected: "UNKNOWN",
      reason: /approved flag change still needs verification/, checkoutReadback: "unavailable" },
  ];

  let correct = 0;
  for (const { name, session, evidence, expected, reason, checkoutReadback } of scenarios) {
    const report = composeAuditReport(session, evidence);
    const matched = report.gate.status === expected &&
      (!reason || report.gate.reasons.some(detail => reason.test(detail))) &&
      (!checkoutReadback || report.checkoutReadback === checkoutReadback);
    if (matched) correct++;
    console.log(`${matched ? "PASS" : "FAIL"} ${name} · expected ${expected} · got ${report.gate.status}`);
    if (!matched) console.log(`  ${report.gate.reasons.join(" ")} · checkout ${report.checkoutReadback}`);
  }
  console.log(`${correct}/${scenarios.length} correct`);
  if (correct !== scenarios.length) process.exitCode = 1;
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Gate evaluation failed.");
  process.exitCode = 1;
});
