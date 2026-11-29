import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";
import { createInterface } from "node:readline/promises";
import { CONTAINMENT_FLAG } from "../src/lib/checkout";
import { checkoutIdentity, readContainmentDefault, readExperiment } from "../src/lib/flagsmith/integration";
import type { ChangeReceipt, WorkbenchReport, WorkflowRun } from "../src/lib/workbenchTypes";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

const alert = "Aggregate conversion is up, but a checkout regression is suspected. Identify the affected plan, approve containment, and verify both checkouts and the rollout decision.";
const plans = ["enterprise", "pro"] as const;
const url = new URL(process.env.FALSEGREEN_TRIAL_URL || "http://127.0.0.1:3001");

function localRequest(path: string, authorization: string) {
  return fetch(new URL(path, url), {
    headers: { authorization },
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  }).then(response => {
    if (!response.ok) throw new Error(`${path.split("?")[0]} returned HTTP ${response.status}.`);
    return response.json();
  });
}

async function rawReadbacks() {
  const token = process.env.FALSEGREEN_CHECKOUT_PROBE_TOKEN;
  if (!token) throw new Error("Configure the Acme demo dry-run token.");
  return Promise.all(plans.map(async plan => {
    const identity = checkoutIdentity(plan);
    const params = new URLSearchParams({ plan, identity });
    const result = await localRequest(`/api/demo-readback?${params}`, `Bearer ${token}`);
    if (result.dryRun !== true) throw new Error("Expected a dry-run checkout.");
    return { plan, identity, assigned: result.assignedVariant, served: result.checkoutVariant,
      status: result.checkoutStatus, vat: result.sentVatDetails, error: result.error };
  }));
}

async function audit(): Promise<WorkbenchReport> {
  const password = process.env.FALSEGREEN_REVIEWER_PASSWORD;
  if (!password) throw new Error("Configure the connected reviewer password.");
  return localRequest("/api/audit", "Basic " + Buffer.from("reviewer:" + password).toString("base64"));
}

async function readEvidence() {
  const [flag, snapshot, checkouts] = await Promise.all([readContainmentDefault(), readExperiment(), rawReadbacks()]);
  const { asOf, stale, expectedSplit, controlExposures, variantExposures } = snapshot;
  return { flag, asOf, stale, expectedSplit, controlExposures, variantExposures, checkouts };
}

function validateCheckouts(result: Awaited<ReturnType<typeof readEvidence>>, contained: boolean) {
  const [enterprise, pro] = result.checkouts;
  if (result.flag !== contained || enterprise.assigned !== "express_v2" || pro.assigned !== "express_v2" ||
      pro.served !== "express_v2" || pro.status !== 200 ||
      (contained
        ? enterprise.status !== 200 || enterprise.served !== "control" || enterprise.vat !== true
        : enterprise.status !== 422 || enterprise.served !== "express_v2" || enterprise.error !== "MISSING_VAT_PO")) {
    throw new Error(contained ? "The flag or checkout readbacks did not verify containment." :
      "Restore the Development containment flag to off and reproduce Enterprise Express 422 and Pro Express 200.");
  }
}

function assistedTiming(receipt: ChangeReceipt, start: string, elapsedSeconds: number) {
  const stop = new Date(Date.parse(start) + elapsedSeconds * 1000).toISOString();
  const measured = (label: string, from?: string | null, to?: string | null) => {
    if (!from || !to || from < start || to > stop) return null;
    const elapsed = Date.parse(to) - Date.parse(from);
    return Number.isFinite(elapsed) && elapsed >= 0 ? { label, seconds: elapsed / 1000 } : null;
  };
  const serverTiming = (run: WorkflowRun | undefined) => ({
    total: measured(run?.kind ?? "workflow", run?.startedAt, run?.finishedAt),
    steps: (run?.steps ?? []).flatMap(step => {
      const timing = measured(step.phase, step.startedAt, step.finishedAt);
      return timing ? [{ ...timing, state: step.state }] : [];
    }),
  });
  const audit = receipt.timing?.audit;
  const change = receipt.timing?.change;
  const changeFinishedAt = change?.finishedAt ?? undefined;
  const verifiedAt = receipt.firstVerifiedAt;
  const readyAt = changeFinishedAt && (!verifiedAt || changeFinishedAt > verifiedAt) ? changeFinishedAt : verifiedAt;
  const milestones = [
    measured("Alert to server audit start", start, audit?.startedAt),
    measured("Server audit completed to server approval start", audit?.finishedAt, change?.startedAt),
    changeFinishedAt && verifiedAt && verifiedAt > changeFinishedAt
      ? measured("Server approval completed to verified recheck", changeFinishedAt, verifiedAt) : null,
    measured("Verification and decision ready to timer stop", readyAt, stop),
  ].filter(timing => timing !== null);
  return { audit: serverTiming(audit), change: serverTiming(change), milestones };
}

async function run() {
  if (!["http:", "https:"].includes(url.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
    throw new Error("Point FALSEGREEN_TRIAL_URL to the local connected demo.");
  }
  const environment = process.env.FALSEGREEN_ENVIRONMENT_LABEL || "";
  if (process.env.FALSEGREEN_MODE !== "flagsmith" || process.env.FALSEGREEN_ENABLE_ACME_ADAPTER !== "true" ||
      !/\b(demo|development|test|sandbox)\b/i.test(environment)) {
    throw new Error("Use a named, dedicated Flagsmith test environment with the Acme demo adapter.");
  }
  if (process.argv.includes("--manual-check")) {
    console.log(JSON.stringify(await rawReadbacks(), null, 2));
    return;
  }
  const prep = await audit();
  if (prep.mode !== "flagsmith" || !prep.experimentUrl || !prep.writesEnabled || !prep.checkoutTarget.includes("Acme demo")) {
    throw new Error("Start the live connected demo with exact-proposal approvals and the Acme validator.");
  }
  const tty = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log("Same operator, same Flagsmith snapshot, same two synthetic identities.");
    console.log("Flagsmith experiment:", prep.experimentUrl);
    console.log("FalseGreen:", new URL("/workbench", url).href);
    console.log("Manual checkout readbacks, in a separate terminal: npm run trial:time -- --manual-check");
    const first = (await tty.question("Which method goes first? Type manual or assisted: ")).trim().toLowerCase();
    if (first !== "manual" && first !== "assisted") throw new Error("Choose manual or assisted.");
    const order = first === "manual" ? ["manual", "assisted"] : ["assisted", "manual"];
    const trials = [];
    let asOf: string | undefined;
    for (const method of order) {
      console.log(method === "manual"
        ? "Manual: use Flagsmith to inspect the experiment and review/toggle the flag. Run the manual checkout command before and after. Decide whether to roll out."
        : "Assisted: run the audit, review and approve the exact change in FalseGreen, and inspect the verified receipt and rollout decision.");
      await tty.question(`Restore ${CONTAINMENT_FLAG} to off in Development. Press Enter when ready for the baseline check. `);
      const baseline = await readEvidence();
      validateCheckouts(baseline, false);
      const ready = await audit();
      if (baseline.stale || ready.cohortError || ready.dataError || ready.dataAsOf !== baseline.asOf ||
          !ready.exposureTrace || (asOf && baseline.asOf !== asOf)) {
        throw new Error("A fresh, reconciled and unchanged experiment snapshot is required for both trials.");
      }
      asOf = baseline.asOf;
      console.log(alert);
      const startedAt = new Date().toISOString();
      const started = performance.now();
      const decision = (await tty.question("When both checkouts are verified, enter the rollout decision (hold or ship): ")).trim().toLowerCase();
      const elapsedSeconds = Math.round(performance.now() - started) / 1000;
      if (decision !== "hold") throw new Error("The trial did not reach the required safe release decision.");
      const evidence = await readEvidence();
      validateCheckouts(evidence, true);
      if (evidence.stale || evidence.asOf !== asOf) throw new Error("The experiment snapshot changed or expired during measurement.");
      let receiptAt: string | undefined;
      let timing: ReturnType<typeof assistedTiming> | undefined;
      if (method === "assisted") {
        const result = await audit();
        const receipt = result.receipt;
        if (!receipt?.verified || !receipt.proposal.to || !receipt.firstVerifiedAt || receipt.appliedAt < startedAt ||
            result.gate.status !== "BLOCK") throw new Error("The assisted trial did not produce a new verified receipt and hold decision.");
        receiptAt = receipt.firstVerifiedAt;
        timing = assistedTiming(receipt, startedAt, elapsedSeconds);
        for (const operation of [timing.audit, timing.change]) {
          if (operation.total) console.log(`  Server ${operation.total.label}: ${operation.total.seconds.toFixed(3)} s`);
          for (const stage of operation.steps) console.log(`    ${stage.label}: ${stage.seconds.toFixed(3)} s (${stage.state})`);
        }
        for (const stage of timing.milestones) console.log(`  ${stage.label}: ${stage.seconds.toFixed(3)} s`);
        if (!timing.audit.total || !timing.change.total) {
          console.log("Some server timings were unavailable. Use the updated workbench and run a fresh audit before approving.");
        }
      }
      trials.push({ method, startedAt, elapsedSeconds, decision, baseline, evidence, receiptAt, timing });
      console.log(`${method} trial verified in ${elapsedSeconds.toFixed(1)} seconds.`);
    }
    const manual = trials.find(trial => trial.method === "manual")!;
    const assisted = trials.find(trial => trial.method === "assisted")!;
    const report = { environment, asOf, order, operator: "one human operator", traffic: "synthetic",
      manual, assisted, differenceSeconds: Math.round((manual.elapsedSeconds - assisted.elapsedSeconds) * 1000) / 1000,
      limitations: "One operator, one pair, preconfigured local tools, and order effects. The operator enters the stop decision. Results are verified after the timer stops." };
    await mkdir(".falsegreen/trials", { recursive: true });
    const file = `.falsegreen/trials/${randomUUID()}.json`;
    await writeFile(file, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
    console.log(`Manual ${manual.elapsedSeconds}s. Assisted ${assisted.elapsedSeconds}s. Evidence saved to ${file}.`);
  } finally {
    tty.close();
  }
}

run().catch(error => {
  console.error(error instanceof Error ? error.message : "Trial failed.");
  process.exitCode = 1;
});
