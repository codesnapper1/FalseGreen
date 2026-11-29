import { setTimeout as delay } from "node:timers/promises";
import { enterpriseMatchesChange, matchesBaseline, proUnchanged } from "./verificationChecks";
import { checkpoint } from "./liveState";
import { timingSafeEqual } from "node:crypto";
import { CONTAINMENT_FLAG } from "@/lib/checkout";
import { reproducesIncident, runCheckoutProbes, verifiesContainment } from "@/lib/checkoutExecution";
import { liveWritesEnabled, readContainmentDefault, readExperimentAllocation, writeContainment } from "@/lib/flagsmith/integration";
import { auditMode, recordWorkbenchEvent, type WorkbenchSession } from "@/lib/workbenchSession";
import { recordWorkflowStep } from "@/lib/workflow";
import type { ChangeReceipt, ContainmentProposal, ProbePair, WorkflowRun } from "@/lib/workbenchTypes";

export function operatorAuthorized(request: Request) {
  if (auditMode() === "sandbox") return true;
  const expected = process.env.FALSEGREEN_OPERATOR_TOKEN;
  const supplied = request.headers.get("authorization");
  if (!liveWritesEnabled() || !expected || !supplied?.startsWith("Bearer ")) return false;
  const actual = Buffer.from(supplied.slice(7));
  const target = Buffer.from(expected);
  return actual.length === target.length && timingSafeEqual(actual, target);
}

async function readAllocation(): Promise<[number, number]> {
  return auditMode() === "sandbox" ? [0.5, 0.5] : readExperimentAllocation();
}

async function readFlag(session: WorkbenchSession) {
  return auditMode() === "sandbox" ? session.sandboxContainment : readContainmentDefault();
}

export async function refreshProbes(session: WorkbenchSession, simulateUnavailable = false) {
  const receipt = session.receipt;
  const pairRequest = simulateUnavailable
    ? Promise.reject(new Error("Demo application readback is unavailable."))
    : runCheckoutProbes(session);
  const [pairResult, flagResult, allocationResult] = await Promise.allSettled([
    pairRequest, receipt ? readFlag(session) : Promise.resolve(null), readAllocation(),
  ]);
  const at = new Date().toISOString();
  if (receipt) {
    receipt.flagReadback = flagResult.status === "fulfilled" && flagResult.value !== null
      ? { value: flagResult.value, at } : undefined;
    receipt.allocationReadback = allocationResult.status === "fulfilled"
      ? { value: allocationResult.value, at } : undefined;
  }
  if (pairResult.status === "rejected") {
    markProbesUnavailable(session, pairResult.reason instanceof Error ? pairResult.reason.message : undefined);
    throw pairResult.reason;
  }
  const pair = pairResult.value;
  session.latest = pair;
  session.probeError = undefined;
  if (receipt) {
    receipt.after = pair;
    receipt.verified = verifiedChange(receipt, pair) && receipt.flagReadback?.value === receipt.proposal.to &&
      receipt.proposal.allocation !== undefined &&
      receipt.allocationReadback?.value[1] === receipt.proposal.allocation[1];
    if (receipt.verified) receipt.firstVerifiedAt ??= pair.checkedAt;
    receipt.note = changeNote(receipt);
  }
  recordWorkbenchEvent(session, {
    kind: receipt ? "verification" : "probe",
    title: receipt ? (receipt.verified ? "Change verified" : "Change needs verification") : "Checkout checks completed",
    detail: `Enterprise HTTP ${pair.enterprise.status} · Pro HTTP ${pair.pro.status}.`,
    tone: receipt?.verified ? "success" : pair.enterprise.status >= 400 || receipt ? "warning" : "info",
  });
  const baselineRestored = receipt && flagResult.status === "fulfilled" &&
    flagResult.value === receipt.proposal.from && matchesBaseline(receipt.before, pair);
  const canContain = !pair.enterprise.flags.containmentEnabled && reproducesIncident(pair);
  const canUndo = pair.enterprise.flags.containmentEnabled && Boolean(receipt?.proposal.to && receipt.verified);
  if ((!canContain && !canUndo) || allocationResult.status !== "fulfilled" ||
      (receipt && !receipt.verified && !baselineRestored)) {
    session.proposal = null;
    return pair;
  }
  const mode = auditMode();
  const previous = session.proposal;
  if (previous?.from === canUndo && previous.mode === mode && previous.baseline &&
      matchesBaseline(previous.baseline, pair) && previous.allocation?.[1] === allocationResult.value[1]) return pair;
  const proposal: ContainmentProposal = {
    id: crypto.randomUUID(),
    baselineAt: pair.checkedAt,
    baseline: pair,
    allocation: allocationResult.value,
    mode,
    environment: mode === "sandbox" ? "Local sandbox" : (process.env.FALSEGREEN_ENVIRONMENT_LABEL || "Configured Flagsmith environment"),
    flag: CONTAINMENT_FLAG,
    from: canUndo,
    to: canContain,
  };
  session.proposal = proposal;
  return pair;
}

function verifiedChange(receipt: ChangeReceipt, pair: ProbePair) {
  return enterpriseMatchesChange(receipt.before, pair, receipt.proposal.to) && proUnchanged(receipt.before, pair);
}

function changeNote(receipt: ChangeReceipt) {
  if (!receipt.verified) return "The change was requested, but checkout readback did not confirm the expected behavior. Recheck both checkouts.";
  return receipt.proposal.to
    ? "Enterprise now uses standard checkout and returned 200. Pro kept its previous checkout and returned 200."
    : "Containment is off. The Enterprise Express failure is visible again and Pro still returns 200.";
}

export class ChangeConflict extends Error {}

export function markProbesUnavailable(session: WorkbenchSession, detail?: string) {
  session.latest = null;
  session.proposal = null;
  session.probeError = detail || "Checkout readback unavailable.";
  recordWorkbenchEvent(session, {
    kind: "verification",
    title: "Readback unavailable",
    detail: "Recheck both accounts before relying on the current checkout state.",
    tone: "warning",
  });
  if (session.receipt) {
    session.receipt.after = null;
    session.receipt.verified = false;
    session.receipt.note = "The latest checkout results are unavailable. Recheck both accounts to verify the current state.";
  }
}

export async function applyProposal(session: WorkbenchSession, proposalId: string, desired: boolean, run: WorkflowRun, simulateUnavailable = false) {
  recordWorkflowStep(run, "preflight", "running");
  const proposal = session.proposal;
  if (!proposal || proposal.id !== proposalId || proposal.to !== desired || proposal.mode !== auditMode()) {
    throw new ChangeConflict("This proposal is no longer current. Recheck both checkouts and review the new proposal.");
  }
  const [before, allocation, flag] = await Promise.all([runCheckoutProbes(session), readAllocation(), readFlag(session)]);
  const baselineMatches = desired ? reproducesIncident(before)
    : Boolean(session.receipt?.proposal.to && verifiesContainment(session.receipt.before, before));
  if (before.enterprise.flags.containmentEnabled !== proposal.from || !baselineMatches ||
      !proposal.baseline || !matchesBaseline(proposal.baseline, before) || proposal.allocation?.[1] !== allocation[1]) {
    session.proposal = null;
    throw new ChangeConflict("Checkout changed since this proposal was created. Recheck both checkouts before approving.");
  }
  if (flag !== proposal.from) {
    session.proposal = null;
    throw new ChangeConflict("The Flagsmith environment default differs from the proposal. Check the containment flag and its overrides.");
  }
  recordWorkflowStep(run, "preflight", "done", "Current flag state and both checkout paths matched the approved proposal.");
  recordWorkflowStep(run, "write", "running");
  session.proposal = null;
  session.receipt = {
    proposal, appliedAt: new Date().toISOString(), before, after: null, verified: false,
    note: "The change was requested. Recheck both checkouts to verify it.",
  };
  recordWorkbenchEvent(session, {
    kind: "approval",
    title: desired ? "Containment approved" : "Undo approved",
    detail: `${proposal.environment} · ${proposal.flag} → ${desired ? "on" : "off"}.`,
    tone: "info",
  });
  checkpoint(session); // Persist the approved intent before contacting Flagsmith.
  try {
    if (proposal.mode === "sandbox") session.sandboxContainment = desired;
    else await writeContainment(desired);
  } catch {
    session.receipt.writeOutcome = "uncertain";
    markProbesUnavailable(session, "Flagsmith did not acknowledge the write. Recheck the flag and checkout.");
    recordWorkflowStep(run, "write", "attention", session.probeError);
    return;
  }
  session.receipt.writeOutcome = "acknowledged";
  recordWorkflowStep(run, "write", "done", `${proposal.flag} write acknowledged in ${proposal.environment}.`);
  recordWorkflowStep(run, "readback", "running");
  const simulate = desired && proposal.mode === "sandbox" && simulateUnavailable;
  const deadline = Date.now() + 20_000;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await refreshProbes(session, simulate);
    } catch {
      // The receipt already records unavailable checkout evidence.
    }
    const receipt = session.receipt;
    const allocationDrift = receipt.allocationReadback && receipt.allocationReadback.value[1] !== allocation[1];
    if (receipt.verified || simulate || allocationDrift || Date.now() + 13_000 >= deadline || attempt === 2) break;
    await delay(750);
  }
  recordWorkflowStep(run, "readback", session.receipt.verified ? "done" : "attention", session.receipt.note);
}
