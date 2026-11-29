import { serviceUrl, readServiceJson } from "./trustedJson";
import type { PlanTier } from "./types";
import type { CheckoutFlags, CheckoutProbe } from "./workbenchTypes";

export const connectedProbeUrl = () => process.env.FALSEGREEN_CHECKOUT_PROBE_URL?.trim();

export async function probeConnectedCheckout(identity: string, plan: PlanTier, flags: CheckoutFlags): Promise<CheckoutProbe> {
  const url = serviceUrl(connectedProbeUrl() || "", "the checkout validation URL");
  url.searchParams.set("identity", identity);
  url.searchParams.set("plan", plan);
  const result = await readServiceJson(url, process.env.FALSEGREEN_CHECKOUT_PROBE_TOKEN, "Checkout validation");
  if (!result || result.dryRun !== true || !Number.isInteger(result.checkoutStatus) ||
      result.checkoutStatus < 200 || result.checkoutStatus > 599 || typeof result.sentVatDetails !== "boolean") {
    throw new Error("The checkout endpoint did not return a valid dry-run readback.");
  }
  if (result.assignedVariant !== flags.assignedVariant || result.checkoutVariant !== flags.checkoutVariant) {
    throw new Error("The application and Flagsmith disagree about the checkout path for the test account.");
  }
  return {
    identity, plan, flags,
    status: result.checkoutStatus,
    sentVatDetails: result.sentVatDetails,
    error: typeof result.error === "string" && /^[A-Z0-9_]{1,80}$/.test(result.error) ? result.error : undefined,
  };
}
