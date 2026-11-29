import type {
  AggregateBayesianResult,
  CohortMetrics,
  CohortSrm,
  HeterogeneityResult,
  PlanTier,
  SrmPattern,
  SrmResult,
} from "@/lib/types";

/* ───────────── Special functions ─────────────
 * Chi-square survival is computed from the regularized upper incomplete gamma
 * function Q(a, x) (series for x < a+1, Lentz continued fraction otherwise),
 * which stays accurate for extremely small p-values (e.g. 1e-21).
 */
const LANCZOS = [
  76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155,
  0.1208650973866179e-2, -0.5395239384953e-5,
];

export function logGamma(x: number): number {
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += LANCZOS[j] / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function gammaPSeries(a: number, x: number): number {
  let ap = a;
  let sum = 1 / a;
  let del = sum;
  for (let n = 0; n < 500; n++) {
    ap += 1;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * 1e-16) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
}

function gammaQContinuedFraction(a: number, x: number): number {
  const FPMIN = 1e-300;
  let b = x + 1 - a;
  let c = 1 / FPMIN;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
}

/** Regularized upper incomplete gamma Q(a, x). */
export function gammaQ(a: number, x: number): number {
  if (x <= 0) return 1;
  if (x < a + 1) return 1 - gammaPSeries(a, x);
  return gammaQContinuedFraction(a, x);
}

/** P(X >= chi2) for X ~ chi-square(df). */
export function chiSquareSf(chi2: number, df: number): number {
  if (chi2 <= 0 || df <= 0) return 1;
  return gammaQ(df / 2, chi2 / 2);
}

export function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const ans =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 +
                            t *
                              (-1.13520398 +
                                t *
                                  (1.48851587 +
                                    t * (-0.82215223 + t * 0.17087277))))))))
    );
  return x >= 0 ? ans : 2 - ans;
}

export function chiSquarePValueDf1(chi2: number): number {
  return chiSquareSf(chi2, 1);
}

export function normalCdf(z: number): number {
  return 0.5 * erfc(-z / Math.SQRT2);
}

export function gaussianPdf(x: number, mean: number, std: number): number {
  const s = Math.max(std, 0.001);
  const z = (x - mean) / s;
  return (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

export interface SrmMultiResult {
  chiSquare: number;
  df: number;
  pValue: number;
  expectedCounts: number[];
}

/** Goodness-of-fit for any number of arms against an expected allocation. */
export function computeSrmMulti(observed: number[], expected: number[]): SrmMultiResult {
  const total = observed.reduce((s, n) => s + n, 0);
  const wsum = expected.reduce((s, n) => s + n, 0) || 1;
  const exp = expected.map((w) => (total * w) / wsum);
  let chi = 0;
  for (let i = 0; i < observed.length; i++) {
    if (exp[i] > 0) chi += Math.pow(observed[i] - exp[i], 2) / exp[i];
  }
  const df = Math.max(1, observed.length - 1);
  return { chiSquare: chi, df, pValue: chiSquareSf(chi, df), expectedCounts: exp };
}

export function computeSrm(
  controlExposures: number,
  variantExposures: number,
  expectedSplit: [number, number] = [0.5, 0.5],
  threshold = 0.001
): SrmResult {
  const total = controlExposures + variantExposures;
  const multi = computeSrmMulti([controlExposures, variantExposures], expectedSplit);
  const pValue = multi.pValue;
  const isViolation = pValue < threshold;
  // Which arm is "wrong" is not knowable from counts alone; this is the gap versus the plan,
  // measured against the larger arm.
  const missingVariantExposures = Math.max(
    0,
    Math.round(controlExposures * (expectedSplit[1] / expectedSplit[0]) - variantExposures)
  );

  return {
    expectedSplit,
    controlExposures,
    variantExposures,
    totalExposures: total,
    controlPct: total > 0 ? controlExposures / total : 0.5,
    variantPct: total > 0 ? variantExposures / total : 0.5,
    missingVariantExposures,
    chiSquare: Number(multi.chiSquare.toFixed(2)),
    pValue,
    threshold,
    df: multi.df,
    isViolation,
    severity: isViolation ? "CRITICAL_SRM" : "PASS",
  };
}

export interface RawCohortCounts {
  cohort: PlanTier;
  label: string;
  controlExposures: number;
  controlConversions: number;
  variantExposures: number;
  variantConversions: number;
  variantErrors: number;
  collidingFlag: string | null;
  avgMonthlyValueUsd: number;
}

export function computeAggregateBayesian(
  cohorts: RawCohortCounts[]
): AggregateBayesianResult {
  const cExp = cohorts.reduce((s, c) => s + c.controlExposures, 0);
  const cConv = cohorts.reduce((s, c) => s + c.controlConversions, 0);
  const vExp = cohorts.reduce((s, c) => s + c.variantExposures, 0);
  const vConv = cohorts.reduce((s, c) => s + c.variantConversions, 0);

  const aC = 1 + cConv;
  const bC = 1 + Math.max(0, cExp - cConv);
  const aV = 1 + vConv;
  const bV = 1 + Math.max(0, vExp - vConv);

  const muC = aC / (aC + bC);
  const muV = aV / (aV + bV);
  const varC = (aC * bC) / (Math.pow(aC + bC, 2) * (aC + bC + 1));
  const varV = (aV * bV) / (Math.pow(aV + bV, 2) * (aV + bV + 1));

  const diffMean = muV - muC;
  const diffStd = Math.sqrt(varC + varV);
  const chanceToBeatControl = normalCdf(diffMean / Math.max(diffStd, 1e-6));

  const relativeLiftMean = (muV - muC) / Math.max(muC, 1e-6);
  const relativeLiftStd = diffStd / Math.max(muC, 1e-6);

  return {
    controlRate: cExp > 0 ? cConv / cExp : 0,
    variantRate: vExp > 0 ? vConv / vExp : 0,
    expectedLift: relativeLiftMean,
    chanceToBeatControl,
    credibleInterval95: [
      relativeLiftMean - 1.96 * relativeLiftStd,
      relativeLiftMean + 1.96 * relativeLiftStd,
    ],
    dashboardRecommendation:
      chanceToBeatControl >= 0.95
        ? "Ready to Roll Out (100%)"
        : "Keep Collecting Data",
    posteriorMeanLift: relativeLiftMean,
    posteriorStd: Math.max(relativeLiftStd, 0.035),
  };
}

export function computeCohortBreakdown(
  raw: RawCohortCounts[]
): CohortMetrics[] {
  const totalTraffic = raw.reduce(
    (s, r) => s + r.controlExposures + r.variantExposures,
    0
  );

  return raw.map((r) => {
    const cRate = r.controlExposures > 0 ? r.controlConversions / r.controlExposures : 0;
    const vRate = r.variantExposures > 0 ? r.variantConversions / r.variantExposures : 0;
    const relLift = cRate > 0 ? (vRate - cRate) / cRate : 0;
    const errRate = r.variantExposures > 0 ? r.variantErrors / r.variantExposures : 0;

    const aC = 1 + r.controlConversions;
    const bC = 1 + Math.max(0, r.controlExposures - r.controlConversions);
    const aV = 1 + r.variantConversions;
    const bV = 1 + Math.max(0, r.variantExposures - r.variantConversions);
    const varC = (aC * bC) / (Math.pow(aC + bC, 2) * (aC + bC + 1));
    const varV = (aV * bV) / (Math.pow(aV + bV, 2) * (aV + bV + 1));
    const liftStd = Math.min(
      0.18,
      Math.max(0.06, Math.sqrt(varC + varV) / Math.max(cRate, 0.1))
    );

    const isCritical = relLift < -0.25 || errRate > 0.2;
    const monthlyRevenueAtRiskUsd = isCritical
      ? Math.round(r.controlExposures * cRate * 2 * r.avgMonthlyValueUsd)
      : 0;

    return {
      cohort: r.cohort,
      label: r.label,
      trafficShare:
        totalTraffic > 0
          ? (r.controlExposures + r.variantExposures) / totalTraffic
          : 0,
      controlExposures: r.controlExposures,
      controlConversions: r.controlConversions,
      controlRate: cRate,
      variantExposures: r.variantExposures,
      variantConversions: r.variantConversions,
      variantRate: vRate,
      relativeLift: relLift,
      errorCount: r.variantErrors,
      errorRate: errRate,
      collidingFlag: isCritical ? r.collidingFlag : null,
      status: isCritical ? "critical" : "healthy",
      posteriorMeanLift: relLift,
      posteriorStd: liftStd,
      monthlyRevenueAtRiskUsd,
    };
  });
}


/* ───────────── Per-segment SRM ───────────── */
export function computeCohortSrm(
  raw: RawCohortCounts[],
  expectedSplit: [number, number] = [0.5, 0.5],
  alpha = 0.001
): SrmPattern {
  const threshold = alpha / Math.max(1, raw.length); // Bonferroni across segments
  const cohorts: CohortSrm[] = raw.map((r) => {
    const m = computeSrmMulti([r.controlExposures, r.variantExposures], expectedSplit);
    const total = r.controlExposures + r.variantExposures;
    return {
      cohort: r.cohort,
      label: r.label,
      controlExposures: r.controlExposures,
      variantExposures: r.variantExposures,
      variantPct: total > 0 ? r.variantExposures / total : 0.5,
      chiSquare: Number(m.chiSquare.toFixed(2)),
      pValue: m.pValue,
      threshold,
      isViolation: m.pValue < threshold,
    };
  });
  const flagged = cohorts.filter((c) => c.isViolation);
  const pcts = cohorts.map((c) => c.variantPct);
  const spreadPp = pcts.length ? (Math.max(...pcts) - Math.min(...pcts)) * 100 : 0;
  let kind: SrmPattern["kind"] = "none";
  if (flagged.length > 0) {
    kind = flagged.length === cohorts.length && spreadPp < 3 ? "uniform" : "segment-specific";
  }
  return { cohorts, kind, spreadPp };
}

/* ───────────── Effect heterogeneity (Cochran's Q on log odds ratios) ───────────── */
export function computeHeterogeneity(raw: RawCohortCounts[]): HeterogeneityResult {
  const strata = raw.map((r) => {
    // Haldane–Anscombe 0.5 correction keeps zero cells finite.
    const a = r.variantConversions + 0.5;
    const b = Math.max(0, r.variantExposures - r.variantConversions) + 0.5;
    const c = r.controlConversions + 0.5;
    const d = Math.max(0, r.controlExposures - r.controlConversions) + 0.5;
    const lnOr = Math.log((a * d) / (b * c));
    const variance = 1 / a + 1 / b + 1 / c + 1 / d;
    return { cohort: r.cohort, label: r.label, lnOr, variance, w: 1 / variance };
  });
  const wsum = strata.reduce((s, x) => s + x.w, 0) || 1;
  const pooled = strata.reduce((s, x) => s + x.w * x.lnOr, 0) / wsum;
  const q = strata.reduce((s, x) => s + x.w * Math.pow(x.lnOr - pooled, 2), 0);
  const df = Math.max(1, strata.length - 1);
  const pValue = chiSquareSf(q, df);
  const i2 = q > 0 ? Math.max(0, (q - df) / q) : 0;

  const cohorts = strata.map((x) => {
    const se = Math.sqrt(x.variance);
    return {
      cohort: x.cohort,
      label: x.label,
      lnOr: x.lnOr,
      ci95: [x.lnOr - 1.96 * se, x.lnOr + 1.96 * se] as [number, number],
    };
  });

  const cT = raw.reduce((s, r) => s + r.controlExposures, 0);
  const cC = raw.reduce((s, r) => s + r.controlConversions, 0);
  const vT = raw.reduce((s, r) => s + r.variantExposures, 0);
  const vC = raw.reduce((s, r) => s + r.variantConversions, 0);
  const aggPositive = cT > 0 && vT > 0 ? vC / vT > cC / cT : false;

  // A segment "reverses" the aggregate when it is significantly on the other side of no-effect.
  const reversed = cohorts.filter((c) => (aggPositive ? c.ci95[1] < 0 : c.ci95[0] > 0));
  const maskedConflict = reversed.length > 0;
  const strictReversal =
    cohorts.length > 0 && cohorts.every((c) => (aggPositive ? c.lnOr < 0 : c.lnOr > 0));
  const kind: HeterogeneityResult["kind"] = strictReversal
    ? "strict_reversal"
    : maskedConflict
    ? "segment_reversal"
    : "none";

  // Crude odds ratio from the pooled table vs Mantel–Haenszel odds ratio across segments.
  const crudeA = vC + 0.5;
  const crudeB = Math.max(0, vT - vC) + 0.5;
  const crudeC = cC + 0.5;
  const crudeD = Math.max(0, cT - cC) + 0.5;
  const crudeOddsRatio = (crudeA * crudeD) / (crudeB * crudeC);
  let mhNum = 0;
  let mhDen = 0;
  for (const r of raw) {
    const a = r.variantConversions;
    const b = Math.max(0, r.variantExposures - r.variantConversions);
    const c = r.controlConversions;
    const d = Math.max(0, r.controlExposures - r.controlConversions);
    const n = a + b + c + d;
    if (n > 0) {
      mhNum += (a * d) / n;
      mhDen += (b * c) / n;
    }
  }
  const adjustedOddsRatio = mhDen > 0 ? mhNum / mhDen : crudeOddsRatio;
  const reversedSegments = reversed.map((c) => ({ cohort: c.cohort, label: c.label }));

  return {
    q,
    df,
    pValue,
    i2,
    cohorts,
    maskedConflict,
    strictReversal,
    kind,
    reversedSegments,
    crudeOddsRatio,
    adjustedOddsRatio,
  };
}
