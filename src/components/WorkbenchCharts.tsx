"use client";

import { useState } from "react";
import { Focus, Layers3 } from "lucide-react";
import type { WorkbenchReport } from "@/lib/workbenchTypes";

const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
const signed = (value: number) => `${value > 0 ? "+" : ""}${pct(value)}`;
const number = new Intl.NumberFormat("en");

function RateBars({ label, control, express, scale, warning = false, detail }: {
  label: string;
  control: number;
  express: number;
  scale: number;
  warning?: boolean;
  detail?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-fg">{label}</p>
        {detail && <span className={`text-right text-xs ${warning ? "text-rose-300" : "text-mute"}`}>{detail}</span>}
      </div>
      {([["Standard", control], ["Express", express]] as const).map(([arm, rate]) => (
        <div key={arm} className="grid grid-cols-[4rem_1fr_3.1rem] items-center gap-2.5" aria-label={`${label} ${arm}: ${pct(rate)}`}>
          <span className="text-xs text-mute">{arm}</span>
          <div className="h-2 rounded-sm bg-white/7" aria-hidden="true">
            <div className={`h-full rounded-sm transition-[width] duration-300 motion-reduce:transition-none ${arm === "Standard" ? "bg-slate-400/80" : warning ? "bg-truth" : "bg-lie/90"}`} style={{ width: `${Math.max(0, rate / scale) * 100}%` }} />
          </div>
          <span className="text-right font-mono text-xs tabular-nums text-fg">{pct(rate)}</span>
        </div>
      ))}
    </div>
  );
}

export function ConversionLens({ report }: { report: WorkbenchReport }) {
  const [requested, setRequested] = useState<"aggregate" | "cohorts">("aggregate");
  const { aggregate, cohorts, flagsmithInference, armCounts } = report;
  const controlRate = armCounts?.control ? armCounts.controlConversions / armCounts.control : 0;
  const expressRate = armCounts?.express ? armCounts.expressConversions / armCounts.express : 0;
  const lift = flagsmithInference?.lift ?? aggregate?.expectedLift ?? 0;
  const range = flagsmithInference ? [flagsmithInference.low, flagsmithInference.high] : aggregate?.credibleInterval95;
  const byCohort = requested === "cohorts" && cohorts.length > 0;
  const scale = Math.max(0.4, ...cohorts.flatMap((cohort) => [cohort.controlRate, cohort.variantRate]), controlRate, expressRate);
  return (
    <section aria-labelledby="conversion-lens" className="relative overflow-hidden border-t border-white/10 bg-[#0c1014] p-5 lg:p-7 min-[660px]:border-l min-[660px]:border-t-0">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(107,255,158,0.12),transparent_63%)]" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="conversion-lens" className="flex items-center gap-2 text-sm font-semibold text-fg"><Focus size={16} className="text-lie" /> Conversion X-Ray</h2>
            <p className="mt-1 text-xs text-mute">{report.source}</p>
          </div>
          <div className="inline-flex gap-0.5 rounded-full border border-white/10 bg-black/40 p-1" role="group" aria-label="Conversion breakdown">
            <button type="button" aria-pressed={!byCohort} onClick={() => setRequested("aggregate")} className={`rounded-full px-2.5 py-1.5 text-xs font-medium ${!byCohort ? "bg-white/12 text-white" : "text-mute hover:text-fg"}`}>Aggregate</button>
            <button type="button" aria-pressed={byCohort} disabled={!cohorts.length} onClick={() => setRequested("cohorts")} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 ${byCohort ? "bg-truth/20 text-rose-200" : "text-mute hover:text-fg"}`}><Layers3 size={13} /> By plan</button>
          </div>
        </div>
        {byCohort ? (
          <div className="mt-5 space-y-3.5" aria-label="Conversion rates by customer plan">
            {cohorts.map((cohort) => (
              <div className={cohort.status === "critical" ? "rounded-xl border border-truth/25 bg-truth/8 px-3 py-2.5" : "px-3 py-1"} key={cohort.cohort}>
                <RateBars label={cohort.label} control={cohort.controlRate} express={cohort.variantRate} scale={scale} warning={cohort.status === "critical"}
                  detail={cohort.errorCount ? `${number.format(cohort.errorCount)} Express failures` : undefined} />
              </div>
            ))}
          </div>
        ) : armCounts ? (
          <>
            {(aggregate || flagsmithInference) && <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-[clamp(3.5rem,7vw,5.8rem)] leading-[0.84] tracking-tight text-fg">{signed(lift)}</span>
              <span className="text-sm text-mute">estimated lift</span>
            </div>}
            {range && <p className="mt-3 text-xs leading-relaxed text-mute">
              95% credible range {signed(range[0])} to {signed(range[1])} · {flagsmithInference ? "Flagsmith" : "FalseGreen estimate"}
              {flagsmithInference && <> · {pct(flagsmithInference.chanceToWin)} win probability</>}
            </p>}
            {range && range[0] <= 0 && range[1] >= 0 && (
              <p className="mt-2 text-sm text-amber">Lift is inconclusive. The range includes zero.</p>
            )}
            {report.mode === "flagsmith" && !flagsmithInference && (
              <p className="mt-2 text-xs text-mute">{report.liftEvidence === "collecting" ? "Collecting data. Flagsmith requires at least 50 identities and five conversions per arm." : "Flagsmith inference unavailable for this snapshot."}</p>
            )}
            {report.dataError && <p className="mt-2 text-sm text-amber">{report.dataError}</p>}
            <div className="mt-4"><RateBars label="All recorded identities" control={controlRate} express={expressRate} scale={scale} /></div>
            <p className="mt-2 text-xs text-mute">Standard {number.format(armCounts.controlConversions)} / {number.format(armCounts.control)} · Express {number.format(armCounts.expressConversions)} / {number.format(armCounts.express)}</p>
            {cohorts.some((cohort) => cohort.status === "critical" || cohort.errorRate > 0.02) && (
              <button onClick={() => setRequested("cohorts")} type="button" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-rose-300 hover:text-rose-100">
                <Focus size={15} /> Reveal the affected plan
              </button>
            )}
          </>
        ) : (
          <p className="mt-8 max-w-sm text-sm leading-relaxed text-mute">{report.dataError || "Conversion estimates need exposures in both arms."}</p>
        )}
        {report.dataAsOf && <p className="mt-4 text-xs text-mute">Flagsmith snapshot · {new Date(report.dataAsOf).toLocaleString()}</p>}
      </div>
    </section>
  );
}

function SplitBar({ expected, observed }: { expected: number; observed: number }) {
  return (
    <div className="relative h-3 rounded-full bg-white/10" aria-label={`Express share ${pct(observed)} observed, ${pct(expected)} planned`}>
      <div className="h-full rounded-full bg-[#ffbd63]/85" style={{ width: pct(observed) }} />
      <span className="absolute -top-1 bottom-[-4px] w-0.5 rounded bg-fg shadow-[0_0_7px_rgba(255,255,255,0.55)]" style={{ left: pct(expected) }} aria-hidden="true" />
    </div>
  );
}

export function AllocationEvidence({ report }: { report: WorkbenchReport }) {
  const { srm, srmPattern, exposureTrace } = report;
  if (!srm) return null;
  const expected = srm.expectedSplit[1];
  return (
    <section id="allocation" aria-labelledby="allocation-title" className="scroll-mt-24 overflow-hidden rounded-[1.35rem] border border-white/10 bg-panel">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 px-5 py-5 sm:px-7">
        <div>
          <h2 id="allocation-title" className="text-lg font-semibold text-white">Exposure allocation</h2>
          <p className="mt-1 text-sm leading-relaxed text-mute">Compare the recorded Express share with the plan.</p>
          {report.nativeSrmPValue !== null && <p className="mt-1 text-xs text-mute">Flagsmith exposure test · p = {report.nativeSrmPValue.toPrecision(3)}</p>}
        </div>
        <span className={`rounded-full border px-3 py-1 font-mono text-xs ${srm.isViolation ? "border-amber/30 bg-amber/10 text-amber" : "border-white/10 text-mute"}`}>{srm.isViolation ? "Mismatch detected" : "Overall split within threshold"}</span>
      </div>
      <div className="grid sm:grid-cols-[1.05fr_1fr]">
        <div className="px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <strong className="font-display text-5xl leading-none text-amber">{pct(srm.variantPct)}</strong>
            <span className="text-sm text-mute">recorded · {pct(expected)} planned</span>
          </div>
          <div className="mt-4"><SplitBar expected={expected} observed={srm.variantPct} /></div>
          <p className="mt-3 text-xs text-mute">{number.format(srm.variantExposures)} Express · {number.format(srm.controlExposures)} Standard · p {srm.pValue.toExponential(2)}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-fg">{srm.isViolation ? "The mismatch blocks rollout. Compare assignment with recorded exposure by identity to see where the counts diverged." : "The overall counts are consistent with the planned split at the configured threshold."}</p>
        </div>
        <div className="border-t border-white/10 bg-white/[0.02] px-5 py-5 sm:border-l sm:border-t-0 sm:px-7">
          <p className="mb-3 text-sm font-medium text-fg">Allocation by plan</p>
          {srmPattern?.cohorts.length ? (
            <ul className="space-y-3.5">
              {srmPattern.cohorts.map((cohort) => (
                <li key={cohort.cohort} className="grid grid-cols-[5.1rem_1fr_3.15rem] items-center gap-2.5">
                  <span className="text-xs text-mute">{cohort.label}</span>
                  <SplitBar expected={expected} observed={cohort.variantPct} />
                  <span className={`text-right font-mono text-xs ${cohort.isViolation ? "text-amber" : "text-fg"}`}>{pct(cohort.variantPct)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm leading-relaxed text-mute">{report.cohortError || "More data is needed to compare individual plans."}</p>}
          <p className="mt-4 flex items-center gap-2 text-xs text-mute"><span className="h-3 w-0.5 rounded bg-fg" aria-hidden="true" /> Planned Express share</p>
        </div>
      </div>
      {exposureTrace ? (
        <section aria-labelledby="exposure-trace-title" className="border-t border-white/10 px-5 py-5 sm:px-7">
          <h3 id="exposure-trace-title" className="text-base font-semibold text-fg">Synthetic exposure trace</h3>
          <p className="mt-1 text-sm text-mute">Express assignments in the replay and exposures in the live Flagsmith snapshot.</p>
          <dl className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
            {([["Assigned", exposureTrace.express.assigned], ["Queued", exposureTrace.express.queued],
              ["Recorded by Flagsmith", exposureTrace.express.recorded]] as const).map(([label, count]) => (
              <div className="rounded-lg border border-white/10 bg-white/5 p-2 sm:p-3" key={label}>
                <dt className="text-xs text-mute">{label}</dt>
                <dd className="mt-1 font-mono text-xl text-fg">{number.format(count)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-amber">
            {number.format(exposureTrace.express.assigned - exposureTrace.express.queued)} Express exposures omitted by the replay before sending.
            Flagsmith recorded {number.format(exposureTrace.control)} Control exposures.
          </p>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-fg">Express assignments and queued exposures by plan</summary>
            <ul className="mt-2 grid gap-1 text-mute sm:grid-cols-3">
              {exposureTrace.plans.map(row => <li key={row.plan}>{row.plan} · {row.assignedExpress} assigned → {row.queuedExpress} queued</li>)}
            </ul>
          </details>
          <p className="mt-3 text-xs text-mute">Flagsmith result reconciled at {new Date(exposureTrace.asOf).toLocaleString()}.</p>
        </section>
      ) : (
        <p className="border-t border-white/10 px-5 py-3 text-xs text-mute sm:px-7">
          {report.mode === "sandbox" ? "The sandbox contains sample exposure totals. The connected replay adds assignment and queue evidence."
            : "Exposure trace unavailable. It requires a fresh Flagsmith snapshot and matching synthetic replay and cohort files."}
        </p>
      )}
    </section>
  );
}
