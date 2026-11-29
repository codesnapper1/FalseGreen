import type { AggregateBayesianResult, AstFinding, CohortMetrics, PlanTier, SrmPattern, SrmResult } from "./types";

export type CheckoutVariant = "control" | "express_v2";
export type AuditMode = "sandbox" | "flagsmith";

export interface CheckoutFlags {
  checkoutVariant: CheckoutVariant;
  assignedVariant: CheckoutVariant;
  requiresLegacyVat: boolean;
  containmentEnabled: boolean;
  source: AuditMode;
}

export interface CheckoutProbe {
  identity: string;
  plan: PlanTier;
  flags: CheckoutFlags;
  status: number;
  error?: string;
  sentVatDetails: boolean;
}

export interface ProbePair {
  target?: "application" | "acme";
  checkedAt: string;
  enterprise: CheckoutProbe;
  pro: CheckoutProbe;
}

export interface ContainmentProposal {
  id: string;
  baselineAt?: string;
  baseline?: ProbePair;
  allocation?: [number, number];
  mode: AuditMode;
  environment: string;
  flag: string;
  from: boolean;
  to: boolean;
}

export interface ChangeReceipt {
  proposal: ContainmentProposal;
  firstVerifiedAt?: string;
  writeOutcome?: "acknowledged" | "uncertain";
  flagReadback?: { value: boolean; at: string };
  allocationReadback?: { value: [number, number]; at: string };
  appliedAt: string;
  before: ProbePair;
  after: ProbePair | null;
  verified: boolean;
  note: string;
  timing?: { audit?: WorkflowRun; change: WorkflowRun };
}

export interface WorkbenchEvent {
  id: string;
  at: string;
  kind: "checkout" | "probe" | "approval" | "verification";
  title: string;
  detail: string;
  tone: "info" | "success" | "warning";
}

export type WorkflowKind = "audit" | "containment" | "undo";
export type WorkflowPhase = "evidence" | "checkout" | "decision" | "preflight" | "write" | "readback";
export type WorkflowStepState = "queued" | "running" | "done" | "attention" | "failed";

export interface WorkflowRun {
  id: string;
  proposalId?: string;
  kind: WorkflowKind;
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "done" | "attention" | "failed";
  summary: string | null;
  steps: {
    phase: WorkflowPhase;
    state: WorkflowStepState;
    detail: string | null;
    startedAt?: string;
    finishedAt?: string;
  }[];
}

export interface ExperimentInference {
  lift: number;
  low: number;
  high: number;
  chanceToWin: number;
}

export interface ExposureTrace {
  asOf: string;
  control: number;
  express: { assigned: number; queued: number; recorded: number };
  plans: { plan: string; assignedExpress: number; queuedExpress: number }[];
}

export interface WorkbenchReport {
  mode: AuditMode;
  experimentKey: string;
  checkedAt: string;
  source: string;
  dataAsOf: string | null;
  nativeSrmPValue: number | null;
  exposureTrace: ExposureTrace | null;
  armCounts: { control: number; express: number; controlConversions: number; expressConversions: number } | null;
  liftEvidence: "collecting" | "unavailable" | "inconclusive" | "standard" | "express";
  integrity: "pass" | "blocked" | "unavailable";
  checkoutReadback: "pass" | "failed" | "unavailable";
  verificationChecks: { label: string; state: "waiting" | "passed" | "failed" | "unavailable"; detail: string }[];
  flagsmithInference: ExperimentInference | null;
  dataError: string | null;
  experimentUrl: string | null;
  aggregate: AggregateBayesianResult | null;
  srm: SrmResult | null;
  srmPattern: SrmPattern | null;
  cohorts: CohortMetrics[];
  findings: AstFinding[];
  cohortError: string | null;
  gate: { status: "BLOCK" | "PASS" | "UNKNOWN"; reasons: string[] };
  latest: ProbePair | null;
  proposal: ContainmentProposal | null;
  receipt: ChangeReceipt | null;
  writesEnabled: boolean;
  activity: WorkbenchEvent[];
  workflow: WorkflowRun | null;
  checkoutTarget: string;
}
