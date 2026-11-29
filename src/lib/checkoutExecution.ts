import { checkoutPayload, processCheckout } from "./checkout";
import { connectedProbeUrl, probeConnectedCheckout } from "./connectedCheckoutProbe";
import { checkoutIdentity, checkoutSdk, evaluateCheckout } from "./flagsmith/integration";
import type { PlanTier } from "./types";
import { auditMode, type WorkbenchSession } from "./workbenchSession";
import type { CheckoutFlags, CheckoutProbe, ProbePair } from "./workbenchTypes";

export const demoVatDetails = { vatId: "DE298114021", poNumber: "PO-2026-8841" };

export function checkoutTarget() {
  if (auditMode() === "sandbox") return "Acme sandbox checkout";
  if (isAcmeDemoAdapter()) return "Acme demo application · live Flagsmith";
  return connectedProbeUrl() ? "Connected application dry-run" : "Acme checkout with live Flagsmith flags";
}

export function isAcmeDemoAdapter() {
  const url = connectedProbeUrl();
  return Boolean(url && URL.canParse(url) && new URL(url).pathname === "/api/demo-readback");
}

export async function resolveCheckout(plan: PlanTier, session: WorkbenchSession): Promise<CheckoutFlags> {
  if (auditMode() === "flagsmith") {
    try {
      return evaluateCheckout(await checkoutSdk(checkoutIdentity(plan), plan), plan);
    } catch (error) {
      if (!process.env.FLAGSMITH_ENV_KEY) throw new Error("Set FLAGSMITH_ENV_KEY before running checkout checks.");
      throw new Error("Flagsmith checkout evaluation failed. Check the SDK connection and the test account's flag values.", { cause: error });
    }
  }
  const requiresLegacyVat = plan === "enterprise";
  return {
    assignedVariant: "express_v2",
    checkoutVariant: session.sandboxContainment && requiresLegacyVat ? "control" : "express_v2",
    containmentEnabled: session.sandboxContainment,
    requiresLegacyVat,
    source: "sandbox",
  };
}

async function probeCheckout(plan: PlanTier, session: WorkbenchSession): Promise<CheckoutProbe> {
  const flags = await resolveCheckout(plan, session);
  const identity = auditMode() === "flagsmith" ? checkoutIdentity(plan) : `fg_demo_${plan}`;
  if (auditMode() === "flagsmith" && connectedProbeUrl()) return probeConnectedCheckout(identity, plan, flags);
  const payload = checkoutPayload(flags.checkoutVariant, demoVatDetails);
  const result = processCheckout(plan, flags, payload);
  return {
    identity,
    plan,
    flags,
    status: result.status,
    error: result.status === 422 ? result.body.error : undefined,
    sentVatDetails: "vatId" in payload && "poNumber" in payload,
  };
}

export async function runCheckoutProbes(session: WorkbenchSession): Promise<ProbePair> {
  const [enterprise, pro] = await Promise.all([
    probeCheckout("enterprise", session),
    probeCheckout("pro", session),
  ]);
  const target = auditMode() === "flagsmith" && connectedProbeUrl() ? "application" : "acme";
  return { target, checkedAt: new Date().toISOString(), enterprise, pro };
}

export function reproducesIncident(pair: ProbePair) {
  return pair.enterprise.status === 422 && pair.enterprise.flags.checkoutVariant === "express_v2" &&
    pair.enterprise.error === "MISSING_VAT_PO" && pair.pro.status === 200;
}

export function verifiesContainment(before: ProbePair, after: ProbePair) {
  return reproducesIncident(before) &&
    after.enterprise.flags.containmentEnabled &&
    after.enterprise.flags.assignedVariant === before.enterprise.flags.assignedVariant &&
    after.enterprise.flags.checkoutVariant === "control" &&
    after.enterprise.sentVatDetails &&
    after.enterprise.status === 200 &&
    before.pro.flags.assignedVariant === after.pro.flags.assignedVariant &&
    before.pro.flags.checkoutVariant === after.pro.flags.checkoutVariant &&
    after.pro.status === 200;
}
