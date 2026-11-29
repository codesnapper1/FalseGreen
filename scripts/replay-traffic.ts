import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { loadEnvFile } from "node:process";
import { CHECKOUT_METRIC, checkoutPayload, EXPERIMENT_FLAG, processCheckout } from "../src/lib/checkout";
import { checkoutSdk, environmentKey, evaluateCheckout, experimentId, readExperiment } from "../src/lib/flagsmith/integration";
import type { PlanTier } from "../src/lib/types";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

const vatDetails = { vatId: "DE298114021", poNumber: "PO-2026-8841" };

function random(seed: number) {
  const value = Math.sin(seed * 9999.13) * 10000;
  return value - Math.floor(value);
}

const manifest = process.env.FALSEGREEN_REPLAY_FILE || ".falsegreen/replay.json";
const counts = () => ({ controlExposures: 0, controlConversions: 0, variantExposures: 0, variantConversions: 0, variantErrors: 0 });
const plans = ["starter", "pro", "enterprise"] as const;

async function publishJson(file: string, data: unknown) {
  const pending = file + "." + randomUUID() + ".tmp";
  await mkdir(dirname(file), { recursive: true });
  await writeFile(pending, JSON.stringify(data, null, 2), { flag: "wx" });
  await rename(pending, file);
}

async function reconcile() {
  const output = process.env.FALSEGREEN_COHORT_FILE;
  if (!output) throw new Error("Configure FALSEGREEN_COHORT_FILE for the reconciled snapshot.");
  const { experiment, completedAt, cohorts } = JSON.parse(await readFile(manifest, "utf8"));
  const snapshot = await readExperiment();
  if (experiment !== experimentId() || !Number.isFinite(Date.parse(completedAt)) ||
      Date.parse(snapshot.asOf) < Date.parse(completedAt)) {
    throw new Error("Refresh Flagsmith results for this dedicated experiment after the replay completes.");
  }
  const keys = ["controlExposures", "controlConversions", "variantExposures", "variantConversions"] as const;
  const differences = keys.flatMap(key => {
    const queued = plans.reduce((sum, plan) => sum + Number(cohorts[plan]?.[key]), 0);
    return queued === snapshot[key] ? [] : [`${key}: replay ${queued}, Flagsmith ${snapshot[key]}`];
  });
  if (differences.length) throw new Error("Counts differ. No snapshot published. " + differences.join(" · "));
  await publishJson(output, {
    experimentId: experiment, asOf: snapshot.asOf, cohorts: plans.map(cohort => ({ cohort, ...cohorts[cohort] })),
  });
  console.log("Reconciled synthetic cohort snapshot through", snapshot.asOf);
}

async function main() {
  if (process.argv.includes("--reconcile")) return reconcile();
  if (!/^\d+$/.test(experimentId())) throw new Error("Set FLAGSMITH_EXPERIMENT_ID for the dedicated replay.");
  const cohorts = { starter: counts(), pro: counts(), enterprise: counts() };
  const assignments = Object.fromEntries(plans.map(plan => [plan, { control: 0, express: 0 }]));
  if (!environmentKey()) throw new Error("Set FLAGSMITH_ENV_KEY for a dedicated demo environment.");
  const total = Number(process.env.FALSEGREEN_REPLAY_USERS || 350);
  if (!Number.isInteger(total) || total < 1 || total > 1000) throw new Error("Set FALSEGREEN_REPLAY_USERS between 1 and 1000.");
  const simulateLoss = process.argv.includes("--simulate-exposure-loss");
  const run = randomUUID().slice(0, 8);
  const sdk = await checkoutSdk(`fg_${run}_0`, "starter", true);
  const stats = { assignedControl: 0, assignedExpress: 0, exposureQueued: 0, exposureOmitted: 0, checkoutErrors: 0, conversionsQueued: 0 };
  try {
    for (let i = 1; i <= total; i++) {
      const planRoll = random(i);
      const plan: PlanTier = planRoll < 0.48 ? "starter" : planRoll < 0.78 ? "pro" : "enterprise";
      const savedCard = random(i + 5000) < 0.55;
      await sdk.identify(`fg_${run}_${i}`, { plan, has_saved_card: savedCard });
      const flags = evaluateCheckout(sdk, plan);
      if (!sdk.getState().flags?.[EXPERIMENT_FLAG]?.experiment?.inExperiment) {
        throw new Error("A replay identity was not enrolled. Start the experiment with full demo audience coverage.");
      }
      if (flags.containmentEnabled) throw new Error("Turn containment off in the demo environment before generating a baseline run.");

      const express = flags.assignedVariant === "express_v2";
      assignments[plan][express ? "express" : "control"]++;
      if (express) stats.assignedExpress++;
      else stats.assignedControl++;
      const exposureRecorded = !(simulateLoss && express && savedCard);
      if (!exposureRecorded) {
        stats.exposureOmitted++;
      } else {
        sdk.getExperimentFlag(EXPERIMENT_FLAG);
        stats.exposureQueued++;
        cohorts[plan][express ? "variantExposures" : "controlExposures"]++;
      }

      const attemptRate = express ? 0.55 : 0.26;
      if (random(i + 9000) >= attemptRate) continue;
      const checkout = processCheckout(plan, flags, checkoutPayload(flags.checkoutVariant, vatDetails));
      if (checkout.status === 200) {
        sdk.trackEvent(CHECKOUT_METRIC, { traits: { plan, has_saved_card: savedCard } });
        stats.conversionsQueued++;
        if (exposureRecorded) cohorts[plan][express ? "variantConversions" : "controlConversions"]++;
      } else {
        stats.checkoutErrors++;
        if (express && exposureRecorded) cohorts[plan].variantErrors++;
      }
    }
    await sdk.flushEvents();
    await publishJson(manifest, { experiment: experimentId(), run, completedAt: new Date().toISOString(),
      traffic: "synthetic", simulatedExposureLoss: simulateLoss, cohorts, assignments });
    console.log({ run, traffic: "synthetic", simulatedExposureLoss: simulateLoss, ...stats });
    console.log("Refresh results in Flagsmith, then run npm run traffic:replay -- --reconcile.");
  } finally {
    await sdk.close(5000);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Replay failed.");
  process.exitCode = 1;
});
