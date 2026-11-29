import { execFileSync } from "node:child_process";
import { loadEnvFile } from "node:process";
import { checkoutIdentity, checkoutSdk, evaluateCheckout, experimentPath, readContainmentDefault, readContainmentWithCli, readExperiment } from "../src/lib/flagsmith/integration";
import { connectedProbeUrl, probeConnectedCheckout } from "../src/lib/connectedCheckoutProbe";
import { readCohortSnapshot } from "../src/lib/telemetry/cohortSnapshot";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

async function main() {
  experimentPath();
  const checks: { label: string; run: () => Promise<string> }[] = [];
  checks.push({ label: "Experiment", run: async () => {
    const snapshot = await readExperiment();
    if (snapshot.stale) throw new Error("Refresh the stale experiment results.");
    return `Occurrence metric and results available through ${snapshot.asOf}`;
  } });
  checks.push({ label: "Containment flag", run: async () => {
    if (await readContainmentDefault()) throw new Error("Start the dedicated rehearsal with containment off.");
    return "Off";
  } });
  for (const plan of ["enterprise", "pro"] as const) {
    checks.push({ label: plan, run: async () => {
      const identity = checkoutIdentity(plan);
      const flags = evaluateCheckout(await checkoutSdk(identity, plan), plan);
      const repeat = evaluateCheckout(await checkoutSdk(identity, plan), plan);
      if (flags.assignedVariant !== "express_v2" || repeat.assignedVariant !== flags.assignedVariant ||
          repeat.checkoutVariant !== flags.checkoutVariant || flags.checkoutVariant !== "express_v2" ||
          flags.containmentEnabled || (plan === "enterprise" && !flags.requiresLegacyVat)) {
        throw new Error("Expected stable Express assignment with containment off and legacy VAT active for Enterprise.");
      }
      if (!connectedProbeUrl()) throw new Error("Set FALSEGREEN_CHECKOUT_PROBE_URL.");
      const probe = await probeConnectedCheckout(identity, plan, flags);
      if (plan === "enterprise" ? probe.status !== 422 || probe.error !== "MISSING_VAT_PO" : probe.status !== 200) {
        throw new Error(`Unexpected baseline HTTP ${probe.status}.`);
      }
      return `Stable Express assignment · application HTTP ${probe.status}`;
    } });
  }
  checks.push({ label: "Flagsmith CLI", run: async () => {
    const version = execFileSync("flagsmith", ["--version"], { encoding: "utf8", timeout: 6000, windowsHide: true });
    if (!/\bv?(?:[2-9]|\d{2,})\.\d+\./.test(version)) throw new Error("Install Flagsmith CLI v2 or later.");
    const containment = await readContainmentWithCli();
    if (containment) throw new Error("The CLI sees containment on. Start the rehearsal with containment off.");
    return `${version.trim()} · verified flag access in the configured project and environment`;
  } });
  checks.push({ label: "Cohort telemetry", run: async () => {
    const snapshot = await readExperiment();
    await readCohortSnapshot(snapshot);
    return `Matches Flagsmith through ${snapshot.asOf}`;
  } });
  const results = await Promise.allSettled(checks.map(check => check.run()));
  results.forEach((result, i) => {
    if (result.status === "fulfilled") console.log(`${checks[i].label} · ${result.value}`);
    else {
      console.error(`${checks[i].label} unavailable · ${result.reason instanceof Error ? result.reason.message : "Check failed."}`);
      process.exitCode = 1;
    }
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Flagsmith setup check failed.");
  process.exitCode = 1;
});
