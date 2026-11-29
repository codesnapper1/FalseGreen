export type PlanTier = "starter" | "pro" | "enterprise";

export interface CohortMetrics {
  cohort: PlanTier;
  label: string;
  trafficShare: number;
  controlExposures: number;
  controlConversions: number;
  controlRate: number;
  variantExposures: number;
  variantConversions: number;
  variantRate: number;
  relativeLift: number;
  errorCount: number;
  errorRate: number;
  collidingFlag: string | null;
  status: "healthy" | "critical";
  posteriorMeanLift: number;
  posteriorStd: number;
  monthlyRevenueAtRiskUsd: number;
}

export interface SrmResult {
  expectedSplit: [number, number];
  controlExposures: number;
  variantExposures: number;
  totalExposures: number;
  controlPct: number;
  variantPct: number;
  missingVariantExposures: number;
  chiSquare: number;
  pValue: number;
  threshold: number;
  df: number;
  isViolation: boolean;
  severity: "PASS" | "CRITICAL_SRM";
}

export interface CohortSrm {
  cohort: PlanTier;
  label: string;
  controlExposures: number;
  variantExposures: number;
  variantPct: number;
  chiSquare: number;
  pValue: number;
  /** Bonferroni-adjusted across the cohorts tested */
  threshold: number;
  isViolation: boolean;
}

export interface SrmPattern {
  cohorts: CohortSrm[];
  /** "uniform": same skew in every segment (points at instrumentation). "segment-specific": skew differs (points at targeting). */
  kind: "uniform" | "segment-specific" | "none";
  spreadPp: number;
}

export interface HeterogeneityResult {
  q: number;
  df: number;
  pValue: number;
  i2: number;
  cohorts: { cohort: PlanTier; label: string; lnOr: number; ci95: [number, number] }[];
  /** A stratum is significantly worse than control while the aggregate looks positive (or vice versa). */
  maskedConflict: boolean;
  /** Strict Simpson reversal: aggregate direction is opposite to every stratum. */
  strictReversal: boolean;
  /** strict_reversal: every segment opposes the aggregate. segment_reversal: the aggregate direction reverses in at least one segment. */
  kind: "strict_reversal" | "segment_reversal" | "none";
  reversedSegments: { cohort: PlanTier; label: string }[];
  /** Odds ratio of the pooled (aggregate) table. */
  crudeOddsRatio: number;
  /** Mantel–Haenszel odds ratio, adjusted for segment mix. */
  adjustedOddsRatio: number;
}

export interface AggregateBayesianResult {
  controlRate: number;
  variantRate: number;
  expectedLift: number;
  chanceToBeatControl: number;
  credibleInterval95: [number, number];
  dashboardRecommendation: string;
  posteriorMeanLift: number;
  posteriorStd: number;
}

export interface AstFinding {
  id: string;
  file: string;
  fullPath: string;
  flag: string;
  flags: string[];
  title: string;
  defectType: "SRM_RACE_CONDITION" | "CROSS_FLAG_COLLISION";
  lineStart: number;
  lineEnd: number;
  explanation: string;
  confidence: "high" | "medium" | "low";
  evidence: string[];
  snippet: { line: number; text: string; highlight?: "bug" | "context" }[];
  fixDiff: { type: "ctx" | "del" | "add"; line: number; text: string }[];
}

export interface ScanSummary {
  filesScanned: number;
  flagsDetected: string[];
  durationMs: number;
  method: "typescript-compiler-api";
}
