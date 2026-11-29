import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createFlagsmithInstance } from "@flagsmith/flagsmith";
import { CHECKOUT_METRIC, CONTAINMENT_FLAG, EXPERIMENT_FLAG, VAT_FLAG } from "../checkout";
import type { CheckoutFlags, ExperimentInference } from "../workbenchTypes";
import type { PlanTier } from "../types";

const exec = promisify(execFile);
export const managementBase = () => (process.env.FLAGSMITH_API_BASE || "https://api.flagsmith.com/api/v1").replace(/\/$/, "");
export const environmentKey = () => process.env.FLAGSMITH_ENV_KEY?.trim() || "";
export const experimentId = () => process.env.FLAGSMITH_EXPERIMENT_ID?.trim() || "";
export const flagsmithApiKey = () => process.env.FLAGSMITH_API_KEY?.trim() || "";
const projectId = () => process.env.FLAGSMITH_PROJECT_ID?.trim() || "";
export const liveWritesEnabled = () => Boolean(/^\d+$/.test(projectId()) && flagsmithApiKey() && environmentKey() &&
  process.env.FALSEGREEN_OPERATOR_TOKEN && process.env.FALSEGREEN_CHECKOUT_PROBE_URL?.trim());

export function experimentPath() {
  if (!environmentKey() || !/^\d+$/.test(experimentId())) {
    throw new Error("Set FLAGSMITH_ENV_KEY and FLAGSMITH_EXPERIMENT_ID to read experiment evidence.");
  }
  return `/environments/${encodeURIComponent(environmentKey())}/experiments/${experimentId()}/`;
}

export function experimentUrl() {
  const project = process.env.FLAGSMITH_PROJECT_ID;
  if (!project || !environmentKey() || !experimentId() || !flagsmithApiKey()) return null;
  const dashboard = (process.env.FLAGSMITH_DASHBOARD_URL || "https://app.flagsmith.com").replace(/\/$/, "");
  return `${dashboard}/project/${encodeURIComponent(project)}/environment/${encodeURIComponent(environmentKey())}/experiments/${encodeURIComponent(experimentId())}`;
}

export async function managementGet(path: string): Promise<unknown> {
  if (!flagsmithApiKey()) throw new Error("Set FLAGSMITH_API_KEY to connect the Flagsmith Management API.");
  let response: Response;
  try {
    response = await fetch(managementBase() + path, {
      headers: { Authorization: `Api-Key ${flagsmithApiKey()}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    throw new Error("The Flagsmith Management API could not be reached.");
  }
  if (!response.ok) throw new Error(`Flagsmith Management API returned HTTP ${response.status}.`);
  return response.json().catch(() => { throw new Error("Flagsmith returned an unreadable API response."); });
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function records(value: unknown) {
  return Array.isArray(value) ? value.map(record) : [];
}

function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function readInference(value: unknown): ExperimentInference | null {
  const { lift, ci_low: low, ci_high: high, chance_to_win: chanceToWin } = record(value);
  if (!finite(lift) || !finite(low) || !finite(high) || !finite(chanceToWin) ||
      low > high || chanceToWin < 0 || chanceToWin > 1) return null;
  return { lift, low, high, chanceToWin };
}

async function readExperimentConfiguration() {
  const experiment = record(await managementGet(experimentPath()));
  const feature = record(experiment.feature);
  const rollout = record(experiment.experiment_rollout);
  if (feature.name !== EXPERIMENT_FLAG || !experiment.started_at) {
    throw new Error(`Choose a started experiment for ${EXPERIMENT_FLAG}.`);
  }
  const options = records(feature.multivariate_options);
  const express = options.find((item) => item.key === "express_v2");
  const allocations = records(rollout.multivariate_feature_state_values);
  const expressAllocation = allocations.find((item) => express && item.multivariate_feature_option === express.id);
  const weight = Number(expressAllocation?.percentage_allocation);
  if (record(rollout.feature_state_value).value !== "control" ||
      !Number.isFinite(weight) || weight <= 0 || weight >= 100 ||
      allocations.some((item) => item !== expressAllocation && Number(item.percentage_allocation) !== 0)) {
    throw new Error("This audit expects a control and express_v2 experiment with a configured allocation for both.");
  }
  const metricId = process.env.FLAGSMITH_CHECKOUT_METRIC_ID?.trim();
  const metric = records(experiment.metrics).find((item) =>
    (metricId ? String(item.metric) === metricId : item.metric_name === CHECKOUT_METRIC) &&
    item.aggregation === "occurrence"
  );
  if (!metric) throw new Error(`Attach an occurrence metric named ${CHECKOUT_METRIC} or set FLAGSMITH_CHECKOUT_METRIC_ID.`);
  return { expectedSplit: [1 - weight / 100, weight / 100] as [number, number], metricId: metric.metric };
}

export async function readExperimentAllocation() {
  return (await readExperimentConfiguration()).expectedSplit;
}

export async function readExperiment() {
  const [{ expectedSplit, metricId }, resultsResponse] = await Promise.all([
    readExperimentConfiguration(), managementGet(experimentPath() + "results/"),
  ]);
  const results = record(record(resultsResponse).results);
  const asOf = typeof results.as_of === "string" ? results.as_of : null;
  const timestamp = asOf ? Date.parse(asOf) : NaN;
  if (!asOf || !Number.isFinite(timestamp)) throw new Error("Flagsmith results are pending. Refresh results in Flagsmith after events arrive.");
  if (timestamp > Date.now() + 60_000) throw new Error("Flagsmith results are dated in the future. Check the source clock.");
  const lastError = typeof results.last_error_at === "string" ? Date.parse(results.last_error_at) : NaN;
  if (lastError >= timestamp) throw new Error("Flagsmith failed to refresh the most recent results.");
  const nativeSrm = record(results.payload).srm_p_value;
  if (nativeSrm != null && (typeof nativeSrm !== "number" || !Number.isFinite(nativeSrm) || nativeSrm < 0 || nativeSrm > 1)) {
    throw new Error("Flagsmith returned an invalid sample-ratio test result.");
  }
  const resultMetric = records(record(results.payload).metrics).find((item) => item.metric_id === metricId);
  const variants = record(resultMetric?.variants);
  const control = record(variants.control);
  const variant = record(variants.express_v2);
  if (Object.keys(variants).some((key) => key !== "control" && key !== "express_v2") ||
      !count(control.n) || !count(control.sum) || !count(variant.n) || !count(variant.sum) ||
      control.sum > control.n || variant.sum > variant.n) {
    throw new Error("Flagsmith has not returned usable exposure and conversion counts for both arms.");
  }
  return {
    asOf,
    nativeSrmPValue: typeof nativeSrm === "number" ? nativeSrm : null,
    flagsmithInference: control.n < 50 || variant.n < 50 || control.sum < 5 || variant.sum < 5
      ? null : readInference(record(resultMetric?.inference).express_v2),
    stale: Date.now() - timestamp > 60 * 60 * 1000,
    expectedSplit,
    controlExposures: control.n,
    controlConversions: control.sum,
    variantExposures: variant.n,
    variantConversions: variant.sum,
  };
}

export function checkoutIdentity(plan: PlanTier) {
  if (plan === "enterprise") return process.env.FLAGSMITH_ENTERPRISE_PROBE_ID || "fg_probe_enterprise";
  if (plan === "pro") return process.env.FLAGSMITH_PRO_PROBE_ID || "fg_probe_pro";
  return "fg_probe_starter";
}

export async function checkoutSdk(identity: string | null, plan: PlanTier, events = false, savedCard = true) {
  if (!environmentKey()) throw new Error("Set FLAGSMITH_ENV_KEY to evaluate checkout flags.");
  const sdk = createFlagsmithInstance();
  await sdk.init({
    environmentID: environmentKey(),
    identity: identity ?? undefined,
    traits: identity ? {
      plan: { value: plan, transient: true },
      has_saved_card: { value: savedCard, transient: true },
    } : undefined,
    api: process.env.FLAGSMITH_SDK_API_BASE || undefined,
    enableEvents: events,
    eventProcessorConfig: events && process.env.FLAGSMITH_EVENTS_API_BASE
      ? { eventsApiUrl: process.env.FLAGSMITH_EVENTS_API_BASE }
      : undefined,
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(6000) }),
  });
  return sdk;
}

export async function readContainmentDefault() {
  const sdk = await checkoutSdk(null, "starter");
  const flag = sdk.getState().flags?.[CONTAINMENT_FLAG];
  if (!flag) throw new Error("The containment flag must be visible in the Flagsmith environment defaults.");
  return flag.enabled;
}

export function evaluateCheckout(sdk: Awaited<ReturnType<typeof checkoutSdk>>, plan: PlanTier): CheckoutFlags {
  const flags = sdk.getState().flags;
  const experiment = flags?.[EXPERIMENT_FLAG];
  if (!experiment || (experiment.value !== "control" && experiment.value !== "express_v2")) {
    throw new Error("Flagsmith checkout assignment is unavailable.");
  }
  if (!flags?.[CONTAINMENT_FLAG] || !flags?.[VAT_FLAG]) {
    throw new Error("The containment and legacy VAT flags must both be visible to the checkout SDK.");
  }
  const assignedVariant = experiment.enabled ? experiment.value : "control";
  const containmentEnabled = flags[CONTAINMENT_FLAG].enabled;
  const requiresLegacyVat = flags[VAT_FLAG].enabled && plan === "enterprise";
  return {
    assignedVariant,
    checkoutVariant: containmentEnabled && requiresLegacyVat ? "control" : assignedVariant,
    containmentEnabled,
    requiresLegacyVat,
    source: "flagsmith",
  };
}

async function containmentCli(args: string[]) {
  if (!/^\d+$/.test(projectId()) || !environmentKey() || !flagsmithApiKey()) {
    throw new Error("Configure the Flagsmith project ID, environment key, and Management API key.");
  }
  return exec("flagsmith", [
    "flag", ...args, "--project", projectId(), "--environment", environmentKey(),
    "--api-url", managementBase().replace(/\/api\/v1$/, ""), "--no-input",
  ], {
    env: { ...process.env, FLAGSMITH_API_KEY: flagsmithApiKey() },
    timeout: 12_000,
    windowsHide: true,
  });
}

export async function readContainmentWithCli(): Promise<boolean> {
  try {
    const { stdout } = await containmentCli(["get", CONTAINMENT_FLAG, "--json"]);
    const flag = record(JSON.parse(stdout));
    if (flag.feature !== CONTAINMENT_FLAG || typeof flag.enabled !== "boolean") throw new Error("Invalid CLI output.");
    return flag.enabled;
  } catch {
    throw new Error("Flagsmith CLI could not read the containment flag. Check its project, environment, and Management API access.");
  }
}

export async function writeContainment(enabled: boolean) {
  if (!liveWritesEnabled()) throw new Error("Live changes require an operator token and a configured Flagsmith project and environment.");
  try {
    await containmentCli(["update", CONTAINMENT_FLAG, enabled ? "--enable" : "--disable", "--yes"]);
  } catch {
    throw new Error("Flagsmith CLI did not confirm the change. Check the flag in Flagsmith, then recheck both checkouts.");
  }
}
