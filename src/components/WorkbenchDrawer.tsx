"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Check, Code2, Copy, PanelRightClose, ShoppingCart } from "lucide-react";
import { AcmeCheckoutApp } from "@/components/demo/AcmeCheckoutApp";
import type { CheckoutProbe, WorkbenchReport } from "@/lib/workbenchTypes";

const tabs = [
  { id: "checkout", label: "Checkout", icon: ShoppingCart },
  { id: "source", label: "Evidence", icon: Code2 },
  { id: "activity", label: "Activity", icon: Activity },
] as const;
export type DrawerTab = (typeof tabs)[number]["id"];

const prettyPercent = (value: number) => `${(value * 100).toFixed(1)}%`;
const probeLine = (probe: CheckoutProbe) =>
  `${probe.plan} (${probe.identity}): assigned ${probe.flags.assignedVariant}, served ${probe.flags.checkoutVariant}, HTTP ${probe.status}${probe.error ? ` (${probe.error})` : ""}`;

function summarize(report: WorkbenchReport) {
  return [
    `FalseGreen rollout review · ${report.experimentKey}`,
    `Decision: ${report.gate.status}`,
    `Source: ${report.source}`,
    `Integrity: ${report.integrity} · Lift: ${report.liftEvidence} · Checkout: ${report.checkoutReadback}`,
    ...(report.receipt ? report.verificationChecks.map(check => `${check.label}: ${check.state} · ${check.detail}`) : []),
    `Audit checked: ${report.checkedAt}`,
    ...(report.dataAsOf ? [`Results through: ${report.dataAsOf}`] : []),
    ...(report.exposureTrace ? [
      `Synthetic replay · Express ${report.exposureTrace.express.assigned} assigned → ${report.exposureTrace.express.queued} queued → ${report.exposureTrace.express.recorded} recorded by Flagsmith`,
    ] : []),
    ...(report.flagsmithInference ? [
      `Flagsmith Express lift: ${prettyPercent(report.flagsmithInference.lift)} (95% range ${prettyPercent(report.flagsmithInference.low)} to ${prettyPercent(report.flagsmithInference.high)})`,
      `Flagsmith Express win probability: ${prettyPercent(report.flagsmithInference.chanceToWin)}`,
    ] : []),
    "",
    ...report.gate.reasons.map((reason) => `• ${reason}`),
    ...(report.srm ? [
      "",
      `Recorded exposures: ${report.srm.controlExposures} Standard, ${report.srm.variantExposures} Express`,
      `Express share: ${prettyPercent(report.srm.variantPct)} observed / ${prettyPercent(report.srm.expectedSplit[1])} planned`,
    ] : []),
    ...(report.receipt ? [
      "",
      `${report.receipt.verified ? "Verified" : "Verification pending"} · ${report.receipt.proposal.flag}: ${report.receipt.proposal.from ? "on" : "off"} → ${report.receipt.proposal.to ? "on" : "off"}`,
      ...(report.receipt.proposal.baselineAt && report.receipt.firstVerifiedAt ? [
        `Baseline to first verified readback (includes review): ${((Date.parse(report.receipt.firstVerifiedAt) - Date.parse(report.receipt.proposal.baselineAt)) / 1000).toFixed(1)} s`,
      ] : []),
      ...[report.receipt.before.enterprise, report.receipt.before.pro].map((probe) => `Before: ${probeLine(probe)}`),
      ...(report.receipt.after ? [report.receipt.after.enterprise, report.receipt.after.pro].map((probe) => `After: ${probeLine(probe)}`) : []),
    ] : report.latest ? ["", probeLine(report.latest.enterprise), probeLine(report.latest.pro)] : []),
    ...(report.experimentUrl ? ["", `Flagsmith: ${report.experimentUrl}`] : []),
  ].join("\n");
}

export function WorkbenchDrawer({ tab, report, onTab, onClose, onCheckout }: {
  tab: DrawerTab | null;
  report: WorkbenchReport;
  onTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onCheckout: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = tab !== null;
  const [copyState, setCopyState] = useState<"ready" | "copied" | "manual">("ready");
  const manual = useRef<HTMLTextAreaElement>(null);
  const recent = report.latest;
  const containment = recent?.enterprise.flags.containmentEnabled ?? false;

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    if (copyState === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
  }, [copyState]);

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summarize(report));
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  }

  function close() {
    setCopyState("ready");
    onClose();
  }

  return (
    <dialog ref={dialog} aria-labelledby="inspector-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-[100dvh] max-h-none w-full max-w-[31rem] bg-transparent p-0 text-fg backdrop:bg-black/60">
      {tab && (
        <div className="flex h-full flex-col border-white/10 bg-[#0b0d12] shadow-2xl sm:border-l">
          <div className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top_right,rgba(107,255,158,0.12),transparent_65%)] px-5 pb-4 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-mute">{report.mode === "sandbox" ? "Sandbox session" : "Flagsmith environment"}</p>
                <h2 id="inspector-title" className="mt-1 font-display text-4xl leading-none text-white">Inspector</h2>
              </div>
              <button type="button" aria-label="Close inspector" onClick={close} className="grid size-9 place-items-center rounded-full border border-white/10 text-mute transition hover:bg-white/10 hover:text-white"><PanelRightClose size={17} /></button>
            </div>
            <nav aria-label="Inspector views" className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/35 p-1">
              {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)} className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-xs font-medium transition sm:px-2 ${tab === id ? "bg-lie/13 text-lie" : "text-mute hover:bg-white/5 hover:text-white"}`}><Icon size={15} />{label}</button>)}
            </nav>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
            {tab === "checkout" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">Try the customer flow</h3>
                    <p className="mt-1 max-w-sm text-sm leading-relaxed text-mute">Choose a plan, then submit checkout. The response below comes from the same endpoint used by the standalone demo.</p>
                  </div>
                  <Link href="/demo-checkout" className="inline-flex items-center gap-1 text-xs text-lie hover:underline">Open full page <ArrowUpRight size={14} /></Link>
                </div>
                <AcmeCheckoutApp compact quarantineActive={containment} onCheckoutResult={onCheckout} />
              </div>
            )}

            {tab === "source" && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-white">Checkout validation</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{report.mode === "sandbox" ? "The source scan points to the validation rule in the sample application." : report.checkoutTarget}</p>
                </div>
                {report.findings.length ? report.findings.map((finding) => (
                  <article key={finding.id} className="overflow-hidden rounded-xl border border-white/10 bg-black/30">
                    <p className="break-all border-b border-white/10 px-3 py-2.5 font-mono text-xs text-fg">{finding.fullPath}:{finding.lineStart}</p>
                    <pre className="overflow-auto py-2 font-mono text-[11px] leading-6 text-mute"><code>{finding.snippet.map((line) => (
                      <span key={line.line} className={`block min-w-max px-3 ${line.highlight === "bug" ? "bg-truth/12 text-rose-200" : ""}`}><span className="mr-3 inline-block w-5 text-right text-faint">{line.line}</span>{line.text.trimEnd()}</span>
                    ))}</code></pre>
                    <ul className="list-disc space-y-1.5 border-t border-white/10 py-3 pl-7 pr-3 text-xs leading-relaxed text-mute">
                      {finding.evidence.slice(0, 4).map((evidence) => <li key={evidence}>{evidence}</li>)}
                    </ul>
                  </article>
                )) : null}
                {recent && (
                  <section className="rounded-xl border border-white/10 p-4">
                    <h4 className="text-sm font-medium text-fg">Most recent checkout checks</h4>
                    {[recent.enterprise, recent.pro].map((probe) => (
                      <div className="mt-3 text-xs leading-relaxed text-mute" key={probe.plan}>
                        <p className="font-medium capitalize text-fg">{probe.plan} · HTTP {probe.status}</p>
                        <p className="break-all font-mono">{probe.identity}</p>
                        <p>Assigned {probe.flags.assignedVariant} · served {probe.flags.checkoutVariant} · VAT and PO {probe.sentVatDetails ? "included" : "omitted"}</p>
                      </div>
                    ))}
                  </section>
                )}
                {report.srm?.isViolation && (
                  <section className="rounded-xl border border-amber/20 bg-amber/5 p-4">
                    <h4 className="text-sm font-medium text-amber">Investigate the missing exposures</h4>
                    <ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-mute">
                      <li>Compare assignment counts with the configured split.</li>
                      <li>Join assignment and recorded exposure by stable identity and separate by checkout path.</li>
                      <li>Find the first stage where the split diverges, then recheck on fresh data.</li>
                    </ol>
                    <a href="https://www.microsoft.com/en-us/research/publication/diagnosing-sample-ratio-mismatch-in-online-controlled-experiments-a-taxonomy-and-rules-of-thumb-for-practitioners/" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-amber underline underline-offset-4">SRM investigation reference <ArrowUpRight size={13} /></a>
                  </section>
                )}
              </div>
            )}

            {tab === "activity" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-white">Session log</h3>
                  <button type="button" onClick={() => void copySummary()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-2 text-xs font-medium text-lie hover:bg-lie/10">
                    {copyState === "copied" ? <Check size={14} /> : <Copy size={14} />}{copyState === "copied" ? "Copied" : "Copy audit summary"}
                  </button>
                </div>
                {copyState === "manual" && <textarea ref={manual} aria-label="Audit summary" readOnly value={summarize(report)} className="h-40 w-full rounded-lg border border-white/10 bg-bg p-3 font-mono text-xs text-fg" />}
                <p className="text-xs leading-relaxed text-mute">Checkout requests, approvals, and readbacks from this workbench session. Copy the current decision and evidence for a handoff.</p>
                {(report.activity?.length ?? 0) > 0 ? (
                  <ol className="divide-y divide-white/8 rounded-xl border border-white/10">
                    {report.activity.map((entry) => (
                      <li key={entry.id} className="flex items-start gap-3 px-3 py-3">
                        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${entry.tone === "success" ? "bg-lie" : entry.tone === "warning" ? "bg-amber" : "bg-slate-400"}`} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2"><p className="text-sm font-medium text-fg">{entry.title}</p><time dateTime={entry.at} className="text-xs text-mute">{new Date(entry.at).toLocaleTimeString()}</time></div>
                          <p className="mt-1 break-words text-xs leading-relaxed text-mute">{entry.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : <p className="rounded-xl border border-white/10 px-4 py-6 text-sm text-mute">Run a checkout check to populate this log.</p>}
                <a href="/api/gate" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-lie hover:underline">View CI gate response <ArrowUpRight size={15} /></a>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
