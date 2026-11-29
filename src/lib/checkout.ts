import type { PlanTier } from "./types";
import type { CheckoutFlags } from "./workbenchTypes";

export const EXPERIMENT_FLAG = "checkout_flow_v2";
export const VAT_FLAG = "legacy_vat_invoicing";
export const CONTAINMENT_FLAG = "checkout_enterprise_containment";
export const CHECKOUT_METRIC = "checkout_completed";

export interface CheckoutDetails {
  vatId: string;
  poNumber: string;
}

export function isPlan(value: unknown): value is PlanTier {
  return value === "starter" || value === "pro" || value === "enterprise";
}

export function checkoutPayload(variant: CheckoutFlags["checkoutVariant"], details: CheckoutDetails) {
  return variant === "express_v2" ? {} : { vatId: details.vatId, poNumber: details.poNumber };
}

export function processCheckout(plan: PlanTier, flags: CheckoutFlags, details: Partial<CheckoutDetails>) {
  const { checkoutVariant, requiresLegacyVat } = flags;
  const vatId = details.vatId?.trim();
  const poNumber = details.poNumber?.trim();
  if (requiresLegacyVat && plan === "enterprise" && (!vatId || !poNumber)) {
    return {
      status: 422,
      body: { ok: false, ...flags, error: "MISSING_VAT_PO", message: "Enterprise checkout requires a VAT ID and purchase order number." },
    } as const;
  }
  return {
    status: 200,
    body: {
      ok: true,
      ...flags,
      orderId: `ord_${crypto.randomUUID().slice(0, 8)}`,
      message: checkoutVariant === "control" ? "Standard checkout completed." : "Express checkout completed.",
    },
  } as const;
}
