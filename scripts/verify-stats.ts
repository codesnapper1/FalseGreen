/**
 * Verifies the integrity engine against reference values computed independently
 * with scipy.stats (chi2.sf). Run: npm test
 */
import assert from "node:assert/strict";
import {
  chiSquareSf,
  computeCohortSrm,
  computeHeterogeneity,
  computeSrm,
  computeSrmMulti,
  type RawCohortCounts,
} from "../src/lib/stats/integrityEngine";

let passed = 0;
function near(name: string, actual: number, expected: number, relTol = 1e-6) {
  const err = Math.abs(actual - expected) / Math.max(Math.abs(expected), 1e-300);
  assert.ok(err <= relTol, `${name}: got ${actual}, expected ${expected} (rel err ${err.toExponential(2)})`);
  passed++;
  console.log(`  ✓ ${name}  (rel err ${err.toExponential(1)})`);
}

console.log("Chi-square survival function vs scipy");
near("sf(3.8415, df=1) = 0.05", chiSquareSf(3.841458820694124, 1), 0.05);
near("sf(91.16, df=1)", chiSquareSf(91.16, 1), 1.325120625429099e-21);
near("sf(10, df=4)", chiSquareSf(10, 4), 0.04042768199451279);
near("sf(100, df=10)", chiSquareSf(100, 10), 5.4497019829205215e-17);
near("sf(0.5, df=2)", chiSquareSf(0.5, 2), 0.7788007830714049);
near("sf(250, df=3)", chiSquareSf(250, 3), 6.543750030967994e-54);

console.log("SRM");
const srm = computeSrm(2000, 1440);
near("2000 vs 1440 chi-square", srm.chiSquare, 91.16, 1e-3);
near("2000 vs 1440 p-value", srm.pValue, 1.3232530767580101e-21);
assert.equal(srm.isViolation, true);
const three = computeSrmMulti([1000, 900, 1100], [1, 1, 1]);
near("3-arm chi-square", three.chiSquare, 20);
near("3-arm p-value (df=2)", three.pValue, 4.539992976248486e-5);
assert.equal(three.df, 2);
assert.equal(computeSrm(1000, 1000).isViolation, false);
passed += 2;
console.log("  ✓ balanced split is not a violation; 3-arm df = 2");

const cohorts: RawCohortCounts[] = [
  { cohort: "starter", label: "Starter", controlExposures: 960, controlConversions: 230, variantExposures: 692, variantConversions: 249, variantErrors: 0, collidingFlag: null, avgMonthlyValueUsd: 49 },
  { cohort: "pro", label: "Pro", controlExposures: 600, controlConversions: 144, variantExposures: 432, variantConversions: 154, variantErrors: 0, collidingFlag: null, avgMonthlyValueUsd: 149 },
  { cohort: "enterprise", label: "Enterprise", controlExposures: 440, controlConversions: 132, variantExposures: 316, variantConversions: 0, variantErrors: 316, collidingFlag: "legacy_vat_invoicing", avgMonthlyValueUsd: 499 },
];

console.log("Per-segment SRM");
const pattern = computeCohortSrm(cohorts);
near("starter SRM p", pattern.cohorts[0].pValue, 4.289723205561952e-11);
near("pro SRM p", pattern.cohorts[1].pValue, 1.6986655928768514e-7);
near("enterprise SRM p", pattern.cohorts[2].pValue, 6.487763976485629e-6);
assert.equal(pattern.kind, "uniform");
passed++;
console.log("  ✓ equal skew in every segment is classified as 'uniform'");

console.log("Effect heterogeneity (Cochran's Q)");
const het = computeHeterogeneity(cohorts);
near("Q", het.q, 18.885774597299417);
near("Q p-value (df=2)", het.pValue, 7.925125584960661e-5);
near("I²", het.i2, 0.8941001869054399);
near("Enterprise ln(OR)", het.cohorts[2].lnOr, -5.605331224225011);
near("crude odds ratio", het.crudeOddsRatio, 1.1475507558367726);
near("Mantel-Haenszel adjusted odds ratio", het.adjustedOddsRatio, 1.1441430562441537);
assert.equal(het.kind, "segment_reversal");
assert.deepEqual(het.reversedSegments.map((r) => r.cohort), ["enterprise"]);
assert.equal(het.strictReversal, false);
passed += 3;
console.log("  ✓ Simpson-type reversal detected in Enterprise only");

// Textbook strict reversal: the variant is worse inside BOTH segments (50% vs 55%, 10% vs 11.25%)
// but better in aggregate (45.6% vs 16.1%) because it is mostly exposed to the high-converting segment.
const textbook: RawCohortCounts[] = [
  { cohort: "starter", label: "High-intent", controlExposures: 100, controlConversions: 55, variantExposures: 800, variantConversions: 400, variantErrors: 0, collidingFlag: null, avgMonthlyValueUsd: 1 },
  { cohort: "pro", label: "Low-intent", controlExposures: 800, controlConversions: 90, variantExposures: 100, variantConversions: 10, variantErrors: 0, collidingFlag: null, avgMonthlyValueUsd: 1 },
];
const strict = computeHeterogeneity(textbook);
assert.equal(strict.strictReversal, true);
assert.equal(strict.kind, "strict_reversal");
assert.ok(strict.crudeOddsRatio > 1, "pooled table favours the variant");
assert.ok(strict.adjustedOddsRatio < 1, "segment-adjusted estimate favours control");
passed += 4;
console.log("  ✓ textbook Simpson case (every segment opposes the aggregate) classified as strict reversal");

console.log(`\n${passed} checks passed.`);
