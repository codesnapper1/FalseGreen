import type { RawCohortCounts } from "@/lib/stats/integrityEngine";

export function createInitialCohortCounts(): RawCohortCounts[] {
  return [
    {
      cohort: "starter",
      label: "Starter",
      controlExposures: 960,
      controlConversions: 230,
      variantExposures: 692,
      variantConversions: 249,
      variantErrors: 0,
      collidingFlag: null,
      avgMonthlyValueUsd: 49,
    },
    {
      cohort: "pro",
      label: "Pro",
      controlExposures: 600,
      controlConversions: 144,
      variantExposures: 432,
      variantConversions: 154,
      variantErrors: 0,
      collidingFlag: null,
      avgMonthlyValueUsd: 149,
    },
    {
      cohort: "enterprise",
      label: "Enterprise",
      controlExposures: 440,
      controlConversions: 132,
      variantExposures: 316,
      variantConversions: 0,
      variantErrors: 316,
      collidingFlag: "legacy_vat_invoicing",
      avgMonthlyValueUsd: 499,
    },
  ];
}
