import type { WorkbenchSession } from "./workbenchSession";
import type { CheckoutProbe, ProbePair, WorkbenchReport } from "./workbenchTypes";

function sameCheckout(a: CheckoutProbe, b: CheckoutProbe) {
  return a.identity === b.identity && a.flags.assignedVariant === b.flags.assignedVariant &&
    a.flags.checkoutVariant === b.flags.checkoutVariant && a.status === b.status &&
    a.error === b.error && a.sentVatDetails === b.sentVatDetails &&
    a.flags.containmentEnabled === b.flags.containmentEnabled &&
    a.flags.requiresLegacyVat === b.flags.requiresLegacyVat;
}

export function matchesBaseline(a: ProbePair, b: ProbePair) {
  return sameCheckout(a.enterprise, b.enterprise) && sameCheckout(a.pro, b.pro);
}

export function proUnchanged(a: ProbePair, b: ProbePair) {
  const before = a.pro;
  const after = b.pro;
  return before.identity === after.identity && before.flags.assignedVariant === after.flags.assignedVariant &&
    before.flags.checkoutVariant === after.flags.checkoutVariant && after.status === 200;
}

export function enterpriseMatchesChange(a: ProbePair, b: ProbePair, containment: boolean) {
  const before = a.enterprise;
  const after = b.enterprise;
  return before.identity === after.identity && before.flags.assignedVariant === after.flags.assignedVariant &&
    after.flags.containmentEnabled === containment &&
    (containment
      ? after.flags.checkoutVariant === "control" && after.sentVatDetails && after.status === 200
      : after.flags.checkoutVariant === "express_v2" && after.status === 422 && after.error === "MISSING_VAT_PO");
}

const split = (value: [number, number]) => value.map(share => (100 * share).toFixed(1)).join(" / ");

export function verificationChecks(session: WorkbenchSession): WorkbenchReport["verificationChecks"] {
  const receipt = session.receipt;
  const empty = receipt ? "unavailable" : "waiting";
  const check = (label: string, result: boolean | undefined, detail: string): WorkbenchReport["verificationChecks"][number] => ({
    label, state: result === undefined ? empty : result ? "passed" as const : "failed" as const, detail,
  });
  const after = receipt?.after;
  const flag = receipt?.flagReadback;
  const beforeSplit = receipt?.proposal.allocation;
  const afterSplit = receipt?.allocationReadback;
  const baseline = receipt?.proposal.baseline;
  return [
    check("Reviewed baseline", receipt && baseline ? matchesBaseline(baseline, receipt.before) : undefined,
      baseline ? `Enterprise ${baseline.enterprise.status} · Pro ${baseline.pro.status} · ${baseline.checkedAt}` : "Awaiting approved preflight."),
    check("Containment flag", flag && receipt ? flag.value === receipt.proposal.to : undefined,
      flag ? `${flag.value ? "On" : "Off"} · ${flag.at}${receipt?.writeOutcome === "uncertain" ? " · CLI acknowledgement unavailable" : ""}`
        : receipt?.writeOutcome === "uncertain" ? "CLI acknowledgement unavailable. Recheck the flag." : "Awaiting flag readback."),
    check("Configured experiment allocation", beforeSplit && afterSplit ? beforeSplit[1] === afterSplit.value[1] : undefined,
      beforeSplit && afterSplit ? `${split(beforeSplit)} → ${split(afterSplit.value)} · ${afterSplit.at}` : "Awaiting both allocation reads."),
    check(receipt?.proposal.to === false ? "Enterprise undo" : "Enterprise recovery",
      receipt && after ? enterpriseMatchesChange(receipt.before, after, receipt.proposal.to) : undefined,
      after ? `HTTP ${after.enterprise.status} · ${after.checkedAt}` : "Awaiting Enterprise checkout."),
    check("Pro unaffected", receipt && after ? proUnchanged(receipt.before, after) : undefined,
      after ? `HTTP ${after.pro.status} · ${after.checkedAt}` : "Awaiting Pro checkout."),
  ];
}
