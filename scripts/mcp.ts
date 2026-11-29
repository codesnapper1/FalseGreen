import { createInterface } from "node:readline";
import { buildAuditReport } from "../src/lib/auditBuilder";
import { runCheckoutProbes } from "../src/lib/checkoutExecution";
import { serviceUrl } from "../src/lib/trustedJson";
import type { WorkbenchSession } from "../src/lib/workbenchSession";
import type { ProbePair, WorkbenchReport } from "../src/lib/workbenchTypes";

const descriptions = {
  audit: "Read the experiment evidence, latest checkout checks, and proposed change. Refresh the connected checkout checks in the workbench.",
  gate: "Read the current deterministic rollout verdict and the reasons returned by FalseGreen.",
  receipt: "Read the latest change receipt and its verification status, if one is available.",
  explain: "Explain the rollout verdict using only the gate's recorded evidence.",
};
type ToolName = keyof typeof descriptions;
type Gate = Pick<WorkbenchReport, "mode" | "gate" | "integrity" | "liftEvidence" | "checkoutReadback">;
const tools = Object.entries(descriptions).map(([name, description]) => ({
  name, description,
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true, idempotentHint: true },
}));

const target = process.env.FALSEGREEN_MCP_WORKBENCH_URL;
const reviewerPassword = process.env.FALSEGREEN_MCP_REVIEWER_PASSWORD;

async function readWorkbench<T>(path: "/api/audit" | "/api/gate"): Promise<T> {
  if (!target || !reviewerPassword) throw new Error("Set the workbench URL and reviewer password for connected reads.");
  const url = new URL(path, serviceUrl(target, "the MCP workbench URL"));
  const response = await fetch(url, {
    headers: {
      authorization: "Basic " + Buffer.from("reviewer:" + reviewerPassword).toString("base64"),
      accept: "application/json",
    },
    method: "GET", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok && !(path === "/api/gate" && [409, 503].includes(response.status))) {
    throw new Error(`Workbench read failed with HTTP ${response.status}.`);
  }
  return response.json() as Promise<T>;
}

async function sampleReport() {
  process.env.FALSEGREEN_MODE = "sandbox";
  const session: WorkbenchSession = {
    sandboxContainment: false, latest: null, proposal: null, receipt: null, workflow: null, activity: [], busy: false,
  };
  session.latest = await runCheckoutProbes(session);
  return buildAuditReport(session);
}

function checkoutSummary(pair: ProbePair | null) {
  if (!pair) return null;
  const summarize = ({ status, flags, error }: ProbePair["enterprise"]) => ({
    status, assigned: flags.assignedVariant, served: flags.checkoutVariant, ...(error && { error }),
  });
  return { enterprise: summarize(pair.enterprise), pro: summarize(pair.pro) };
}

async function runTool(name: ToolName) {
  if (name === "gate" || name === "explain") {
    const report = target ? await readWorkbench<Gate>("/api/gate") : await sampleReport();
    const { mode, gate, integrity, liftEvidence, checkoutReadback } = report;
    if (!gate || !["PASS", "BLOCK", "UNKNOWN"].includes(gate.status)) throw new Error("The workbench returned no rollout verdict.");
    return name === "gate" ? { mode, ...gate, integrity, liftEvidence, checkoutReadback } : {
      mode, verdict: gate.status, reasons: gate.reasons, checkoutReadback,
      basis: "Deterministic experiment, cohort, and checkout checks.",
    };
  }
  const report = target ? await readWorkbench<WorkbenchReport>("/api/audit") : await sampleReport();
  if (name === "receipt") {
    const receipt = report.receipt;
    return { mode: report.mode, receipt: receipt ? {
      flag: receipt.proposal.flag, environment: receipt.proposal.environment, appliedAt: receipt.appliedAt,
      verified: receipt.verified, verifiedAt: receipt.firstVerifiedAt ?? null, flagReadback: receipt.flagReadback?.value ?? null,
      allocationReadback: receipt.allocationReadback?.value ?? null,
      before: checkoutSummary(receipt.before), after: checkoutSummary(receipt.after), note: receipt.note,
    } : null };
  }
  const { mode, experimentKey, dataAsOf, latest, proposal, srm, exposureTrace, dataError, cohortError } = report;
  return {
    mode, experiment: experimentKey, asOf: dataAsOf, checkoutCheckedAt: latest?.checkedAt ?? null,
    checkouts: checkoutSummary(latest),
    allocation: srm ? { expected: srm.expectedSplit, recorded: [srm.controlExposures, srm.variantExposures] } : null,
    expressTrace: exposureTrace?.express ?? null, issues: [dataError, cohortError].filter(Boolean),
    proposal: proposal ? { flag: proposal.flag, environment: proposal.environment, from: proposal.from, to: proposal.to } : null,
  };
}

const versions = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
let version: string | undefined;
let ready = false;
type Id = number | string | null;
const send = (id: Id, body: Record<string, unknown>) =>
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, ...body }) + "\n");
const fail = (id: Id, code: number, message: string) => send(id, { error: { code, message } });
const content = (id: Id, value: unknown, isError = false) =>
  send(id, { result: { content: [{ type: "text", text: JSON.stringify(value) }], ...(isError && { isError }) } });

async function handle(line: string) {
  let request;
  try {
    request = JSON.parse(line);
  } catch {
    fail(null, -32700, "Invalid JSON");
    return;
  }
  const { id, method, params } = request ?? {};
  if (request?.jsonrpc !== "2.0" || typeof method !== "string" ||
      (id !== undefined && typeof id !== "number" && typeof id !== "string")) {
    fail(null, -32600, "Invalid request");
    return;
  }
  if (id === undefined) {
    if (method === "notifications/initialized" && version) ready = true;
    return;
  }
  if (method === "ping") {
    send(id, { result: {} });
  } else if (method === "initialize" && !version && typeof params?.protocolVersion === "string") {
    version = versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0];
    send(id, { result: { protocolVersion: version, serverInfo: { name: "falsegreen", version: "2.0.0" }, capabilities: { tools: {} } } });
  } else if (!ready) {
    fail(id, -32002, "Server not initialized");
  } else if (method === "tools/list") {
    send(id, { result: { tools } });
  } else if (method !== "tools/call") {
    fail(id, -32601, "Method not found");
  } else if (typeof params?.name !== "string" || !Object.hasOwn(descriptions, params.name)) {
    fail(id, -32602, "Unknown tool");
  } else if (params.arguments !== undefined && (params.arguments === null || typeof params.arguments !== "object" ||
      Array.isArray(params.arguments) || Object.keys(params.arguments).length > 0)) {
    fail(id, -32602, "This tool accepts no arguments");
  } else {
    try {
      content(id, await runTool(params.name as ToolName));
    } catch (error) {
      content(id, { error: error instanceof Error ? error.message : "Evidence unavailable." }, true);
    }
  }
}

async function main() {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) await handle(line);
}

void main().catch(() => {
  process.stderr.write("FalseGreen MCP transport failed.\n");
  process.exitCode = 1;
});
