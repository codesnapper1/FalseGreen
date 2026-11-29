import { loadEnvFile } from "node:process";
import { serviceUrl } from "../src/lib/trustedJson";

async function main() {
  try { loadEnvFile(".env.local"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const base = serviceUrl(process.env.FALSEGREEN_WORKBENCH_URL || "http://localhost:3000", "the workbench URL");
  const password = process.env.FALSEGREEN_REVIEWER_PASSWORD;
  if (!password) throw new Error("Set FALSEGREEN_REVIEWER_PASSWORD for the connected workbench.");
  const headers = { Authorization: "Basic " + Buffer.from("reviewer:" + password).toString("base64") };
  const get = (path: string, method = "GET") => fetch(new URL(path, base), {
    method, headers, redirect: "error", signal: AbortSignal.timeout(60_000),
  });
  const status = await get("/api/status");
  if (!status.ok || (await status.json()).mode !== "flagsmith") throw new Error("A connected workbench with available Flagsmith results is required.");
  const audit = await get("/api/probe", "POST");
  if (!audit.ok) throw new Error(`Checkout audit did not complete (HTTP ${audit.status}).`);
  const gate = await get("/api/gate");
  const result = await gate.json();
  console.log(JSON.stringify(result, null, 2));
  if (gate.status !== 200 || result.mode !== "flagsmith" || result.gate?.status !== "PASS") process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Rollout audit failed.");
  process.exitCode = 1;
});
