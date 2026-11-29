"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, ArrowUpRight, Check, CircleAlert, Code2, FlaskConical, PanelRightOpen, RefreshCw, RotateCcw, ShieldCheck } from "lucide-react";
import { AllocationEvidence, ConversionLens } from "@/components/WorkbenchCharts";
import { WorkbenchDrawer, type DrawerTab } from "@/components/WorkbenchDrawer";
import { WorkflowProgress } from "@/components/WorkflowProgress";
import { Wordmark } from "@/components/ui/Logo";
import type { CheckoutProbe, ProbePair, WorkbenchReport, WorkflowKind, WorkflowRun } from "@/lib/workbenchTypes";

const panel = "rounded-[1.35rem] border border-white/10 bg-panel";
const secondary = "inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-fg transition hover:bg-white/10 disabled:opacity-40";
const primary = "shine-btn inline-flex items-center justify-center gap-2 rounded-full bg-lie px-4 py-2.5 text-sm font-semibold text-bg transition hover:bg-emerald-200 disabled:opacity-40";
const integer = new Intl.NumberFormat("en");
const formatTime = (value: string) => new Date(value).toLocaleString();
const variantName = (value: string) => value === "control" ? "Standard" : "Express";

async function readReport(url: string, init?: RequestInit): Promise<WorkbenchReport> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "The workbench couldn't load. Try again.");
  return data;
}

function StepHeading({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-white/15 text-xs font-semibold text-mute">{number}</span>
      <div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mute">{children}</p>
      </div>
    </div>
  );
}

function ProbeReading({ probe }: { probe: CheckoutProbe }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-sm text-fg">{variantName(probe.flags.checkoutVariant)}</span>
      <span className={`rounded px-1.5 py-0.5 font-mono text-xs ${probe.status === 200 ? "bg-lie/10 text-lie" : "bg-truth/10 text-rose-300"}`}>{probe.status === 200 ? "Accepted" : "Rejected"} ({probe.status})</span>
      {probe.flags.assignedVariant !== probe.flags.checkoutVariant && (
        <span className="basis-full text-xs text-mute">Assigned {variantName(probe.flags.assignedVariant)}</span>
      )}
      {probe.error && <span className="basis-full break-words text-xs text-mute">{probe.error === "MISSING_VAT_PO" ? "VAT ID and purchase order missing" : probe.error}</span>}
    </div>
  );
}

function CheckoutComparison({ before, after }: { before: ProbePair; after: ProbePair | null }) {
  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="bg-white/5 text-xs font-medium text-mute">
          <tr><th className="w-[29%] px-3 py-2.5 sm:px-4" scope="col">Test account</th><th className="px-3 py-2.5 sm:px-4" scope="col">{after ? "Before change" : "Checkout result"}</th>{after && <th className="px-3 py-2.5 sm:px-4" scope="col">After change</th>}</tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {(["enterprise", "pro"] as const).map((plan) => (
            <tr key={plan}>
              <th scope="row" className="px-3 py-3 align-top font-medium capitalize sm:px-4">{plan}</th>
              <td className="px-3 py-3 align-top sm:px-4"><ProbeReading probe={before[plan]} /></td>
              {after && <td className="px-3 py-3 align-top sm:px-4"><ProbeReading probe={after[plan]} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function WorkbenchPage() {
  const [report, setReport] = useState<WorkbenchReport | null>(null);
  const [running, setRunning] = useState("");
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState("");
  const [operatorToken, setOperatorToken] = useState("");
  const [drawer, setDrawer] = useState<DrawerTab | null>(null);
  const [pendingRun, setPendingRun] = useState<{ id: string; kind: WorkflowKind } | null>(null);
  const [serverRun, setServerRun] = useState<WorkflowRun | null>(null);
  const [watching, setWatching] = useState(false);
  const [watchError, setWatchError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    void readReport("/api/audit", { signal: abort.signal })
      .then(setReport)
      .catch((error: Error) => { if (!abort.signal.aborted) setError(error.message); });
    return () => abort.abort();
  }, []);

  const remoteRunning = !pendingRun && report?.workflow?.status === "running";
  const trackRunId = pendingRun?.id ?? (remoteRunning ? report.workflow?.id : undefined);
  const mode = report?.mode;
  const workflow = trackRunId
    ? serverRun?.id === trackRunId ? serverRun : pendingRun ? null : report?.workflow ?? null
    : report?.workflow ?? null;

  useEffect(() => {
    if (!trackRunId) return;
    const abort = new AbortController();
    let timer: number;
    async function poll() {
      try {
        const response = await fetch("/api/workflow", { cache: "no-store", signal: abort.signal });
        if (!response.ok) return;
        const { workflow: latest } = await response.json() as { workflow: WorkflowRun | null };
        if (abort.signal.aborted) return;
        if (latest?.id === trackRunId) setServerRun(latest);
        if (remoteRunning && (!latest || latest.id !== trackRunId || latest.status !== "running")) {
          const updated = await readReport("/api/audit", { signal: abort.signal });
          if (!abort.signal.aborted) setReport(updated);
        }
      } catch {
        // The original action response or next poll will supply the latest server state.
      } finally {
        if (!abort.signal.aborted) timer = window.setTimeout(poll, 500);
      }
    }
    void poll();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [trackRunId, remoteRunning]);

  useEffect(() => {
    if (!watching || mode !== "flagsmith" || running || remoteRunning) return;
    const abort = new AbortController();
    let timer: number;
    async function watch() {
      try {
        if (document.visibilityState !== "visible") return;
        const updated = await readReport("/api/audit", { signal: abort.signal });
        if (!abort.signal.aborted) {
          setReport(updated);
          setWatchError("");
        }
      } catch (error) {
        if (!abort.signal.aborted) setWatchError(error instanceof Error ? error.message : "Could not refresh Flagsmith evidence.");
      } finally {
        if (!abort.signal.aborted) timer = window.setTimeout(watch, 30_000);
      }
    }
    void watch();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [watching, mode, running, remoteRunning]);

  const [simulateUnavailable, setSimulateUnavailable] = useState(false);

  async function perform(action: "probe" | "approve" | "rollback" | "reset" | "audit") {
    setRunning(action);
    setError("");
    const change = action === "approve" || action === "rollback";
    const kind: WorkflowKind | null = action === "probe" ? "audit" : action === "approve" ? "containment" : action === "rollback" ? "undo" : null;
    const runId = kind ? Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, "0")).join("") : undefined;
    if (kind && runId) {
      setServerRun(null);
      setPendingRun({ id: runId, kind });
    }
    try {
      const updated = await readReport(`/api/${action}`, {
        method: action === "audit" ? "GET" : "POST",
        ...(kind ? {
          headers: {
            "Content-Type": "application/json",
            ...(change && operatorToken ? { Authorization: `Bearer ${operatorToken}` } : {}),
          },
          body: JSON.stringify({ runId, ...(change ? { proposalId: report?.proposal?.id, simulateUnavailable } : {}) }),
        } : {}),
      });
      setReport(updated);
      if (action === "reset" || action === "approve") setSimulateUnavailable(false);
      setReviewing("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "The request failed.");
      if (change || action === "probe") {
        setReviewing("");
        try {
          setReport(await readReport("/api/audit"));
        } catch {
          setReport(null);
        }
      }
    } finally {
      setOperatorToken("");
      setRunning("");
      setPendingRun(null);
    }
  }

  const disabled = Boolean(running || remoteRunning);
  const proposal = report?.proposal;
  const receipt = report?.receipt;
  const last = report?.latest;
  const approved = Boolean(receipt?.verified && receipt.proposal.to);
  const checks = report?.gate.status;
  const reviewingProposal = Boolean(proposal && reviewing === proposal.id);
  const enterprise = report?.cohorts.find((cohort) => cohort.cohort === "enterprise");

  function startAudit() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("workflow")?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
    void perform("probe");
  }

  async function refreshDrawerActivity() {
    try {
      setReport(await readReport("/api/audit"));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not refresh activity.");
    }
  }

  return (
    <div className="relative isolate min-h-screen bg-bg">
      <div className="bg-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem] opacity-80" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem] bg-[radial-gradient(ellipse_at_80%_5%,rgba(107,255,158,0.10),transparent_47%),radial-gradient(ellipse_at_5%_27%,rgba(255,69,101,0.12),transparent_45%)]" />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-bg/83 backdrop-blur-xl">
        <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="FalseGreen home"><Wordmark /></Link>
            <span className="hidden border-l border-white/15 pl-4 font-mono text-xs text-mute sm:inline">Workbench</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {report && <button type="button" onClick={() => void perform("audit")} disabled={disabled} className="inline-flex items-center gap-2 rounded-full p-2 text-sm text-mute hover:text-white disabled:opacity-40" aria-label="Refresh evidence"><RefreshCw size={15} className={running === "audit" ? "motion-safe:animate-spin" : ""} /><span className="hidden sm:inline">Refresh evidence</span></button>}
            <button type="button" disabled={!report} onClick={() => setDrawer("checkout")} className={secondary} aria-haspopup="dialog"><PanelRightOpen size={15} /> Inspector</button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-8 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-medium text-fg"><span className={`size-1.5 rounded-full ${report?.mode === "flagsmith" ? "bg-lie" : "bg-amber"}`} />{report?.mode === "flagsmith" ? "Flagsmith environment" : report ? "Sandbox · sample data" : "Experiment integrity"}</span>
              {report && <code className="text-mute">{report.experimentKey}</code>}
            </div>
            <h1 className="mt-4 font-display text-[clamp(3rem,7vw,5.25rem)] leading-[0.88] tracking-tight text-white">Checkout rollout <em className="text-lie-grad">review</em></h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {report?.experimentUrl && <a href={report.experimentUrl} target="_blank" rel="noreferrer" className={secondary}>Open Flagsmith <ArrowUpRight size={15} /></a>}
            {report?.mode === "flagsmith" && (
              <button type="button" aria-pressed={watching} onClick={() => { setWatching(!watching); setWatchError(""); }} className={secondary}>
                <Activity size={15} className={watching ? "text-lie" : ""} /> {watching ? "Stop watching" : "Watch Flagsmith"}
              </button>
            )}
            {report?.mode === "sandbox" && <button type="button" disabled={disabled} onClick={() => void perform("reset")} className={secondary}><RotateCcw size={15} /> Reset demo</button>}
          </div>
        </div>

        {error && <div role="alert" className="mt-5 rounded-xl border border-truth/40 bg-truth/10 px-4 py-3 text-sm text-rose-200">{error} {!report && <button className="ml-2 underline" disabled={disabled} onClick={() => void perform("audit")}>Retry</button>}</div>}
        {watching && report && (
          <p role="status" className="mt-4 text-xs text-mute">
            {watchError ? `Watch refresh failed. ${watchError}` : disabled ? "Watch waits for the current operation." : `Watching Flagsmith every 30 seconds while this tab is visible. Last checked ${formatTime(report.checkedAt)}.`}
          </p>
        )}
        {!report && !error && <p className="mt-8 text-sm text-mute">Loading experiment evidence…</p>}

        {report && (
          <>
            <section aria-label="Rollout decision" className={`${panel} mt-7 grid overflow-hidden min-[660px]:grid-cols-[1fr_1.05fr]`}>
              <div className="bg-[radial-gradient(ellipse_at_top_left,rgba(255,69,101,0.10),transparent_65%)] p-5 sm:p-7">
                <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-xs font-semibold ${checks === "PASS" ? "border-lie/25 bg-lie/8 text-lie" : "border-truth/25 bg-truth/8 text-rose-300"}`}>
                  {checks === "PASS" ? <ShieldCheck size={16} /> : <CircleAlert size={16} />}
                  {checks === "BLOCK" ? "Rollout blocked" : checks === "PASS" ? "Checks passed" : "Rollout held · awaiting evidence"}
                </span>
                <h2 className="mt-4 max-w-lg font-display text-[clamp(2.4rem,4.6vw,3.75rem)] leading-[0.96] tracking-tight text-white">
                  {approved ? "Enterprise test checkout recovered" : enterprise?.errorCount || last?.enterprise.error ? "Enterprise checkout is failing" : report.dataError ? "Experiment evidence is unavailable" : "Review experiment integrity"}
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-mute">
                  {approved
                    ? "The approved change redirected Enterprise to standard checkout. The rollout decision still depends on the experiment evidence below."
                    : enterprise?.errorCount
                      ? `${integer.format(enterprise.errorCount)} Enterprise Express checkout failures appear in the ${report.mode === "sandbox" ? "sample" : "cohort telemetry"}. Run both checkouts to see what fails and why.`
                      : "Check the allocation and run the two test checkouts before approving a change."}
                </p>
                {report.gate.reasons.length > 0 && (
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium text-fg">Decision evidence ({report.gate.reasons.length})</summary>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-fg marker:text-truth">
                    {report.gate.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                  </details>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button type="button" className={primary} disabled={disabled} onClick={startAudit}>
                    <FlaskConical size={15} /> {running === "probe" ? "Audit running…" : last ? "Run audit again" : "Run audit"}
                  </button>
                  <a href="/api/gate" target="_blank" rel="noreferrer" className={secondary}>CI gate <ArrowUpRight size={14} /></a>
                  {report.exposureTrace && <a href="#allocation" className={secondary}>Trace exposures <ArrowRight size={14} /></a>}
                </div>
              </div>
              <ConversionLens report={report} />
            </section>

            <div id="workflow" className="mt-8 scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-4xl leading-none text-white">Rollout workflow</h2>
                  <p className="mt-2 text-sm text-mute">Reproduce the issue, review the change, and check its effect.</p>
                </div>
                <button type="button" onClick={() => setDrawer("activity")} className={secondary} aria-haspopup="dialog"><Activity size={15} /> Activity</button>
              </div>
              {proposal && report.writesEnabled && !reviewingProposal && (
                <button type="button" disabled={disabled} className={secondary + " mt-3"} onClick={() => {
                  setReviewing(proposal.id);
                  document.getElementById("contain")?.scrollIntoView({ block: "start" });
                }}>{proposal.to ? "Review proposed change" : "Review undo"} <ArrowRight size={14} /></button>
              )}
              <WorkflowProgress report={report} run={workflow} pending={pendingRun?.kind ?? null} />
            </div>

            <section id="verify" className={`${panel} mt-4 scroll-mt-24 p-5 sm:p-6`}>
              <h2 className="text-lg font-semibold text-white">{receipt?.verified ? "Verified checkout results" : "Checkout results"}</h2>
              <p className="mt-1 text-sm text-mute">{report.checkoutTarget}</p>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                <div><dt className="text-mute">Experiment integrity</dt><dd className="capitalize">{report.integrity}</dd></div>
                <div><dt className="text-mute">Lift evidence</dt><dd className="capitalize">{report.liftEvidence}</dd></div>
                <div><dt className="text-mute">Checkout readback</dt><dd className="capitalize">{report.checkoutReadback}</dd></div>
              </dl>
              {(proposal || receipt) && (
                <ul aria-label="Verification checklist" className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10 px-4">
                  {report.verificationChecks.map(check => (
                    <li key={check.label} className="grid gap-1 py-2 text-sm sm:grid-cols-[1fr_5.5rem_2fr]">
                      <span>{check.label}</span>
                      <span className={check.state === "passed" ? "capitalize text-lie" : "capitalize text-amber"}>{check.state}</span>
                      <span className="break-words text-xs text-mute">{check.detail}</span>
                    </li>
                  ))}
                </ul>
              )}
              {receipt ? (
                <>
                  <div className={`mt-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${receipt.verified ? "bg-lie/10 text-emerald-100" : "bg-amber/10 text-amber"}`}>
                    {receipt.verified ? <Check className="mt-0.5 shrink-0" size={16} /> : <Activity className="mt-0.5 shrink-0" size={16} />}
                    <div><strong>{receipt.verified ? "Verified" : "Verification pending"}</strong><p className="mt-1">{receipt.note}</p></div>
                  </div>
                  <CheckoutComparison before={receipt.before} after={receipt.after} />
                  {!receipt.verified && <button type="button" disabled={disabled} onClick={() => void perform("probe")} className={secondary + " mt-3"}>Recheck flag and checkout</button>}
                  {receipt.firstVerifiedAt && receipt.proposal.baselineAt && (
                    <p className="mt-3 text-xs text-mute">
                      {((Date.parse(receipt.firstVerifiedAt) - Date.parse(receipt.proposal.baselineAt)) / 1000).toFixed(1)} s from baseline to first verified readback, including operator review.
                    </p>
                  )}
                  {receipt.verified && receipt.proposal.to && checks !== "PASS" && (
                    <p className="mt-4 border-l-2 border-amber/60 pl-3 text-sm leading-relaxed text-fg">
                      Enterprise validation passed. Full rollout remains held.{report.srm?.isViolation && (
                        <> Express received {(report.srm.variantPct * 100).toFixed(1)}% of recorded exposures against a {(report.srm.expectedSplit[1] * 100).toFixed(1)}% target. The cause of the mismatch is still open.</>
                      )}
                    </p>
                  )}
                  <p className="mt-3 text-xs text-mute">{receipt.proposal.environment} · Change requested {formatTime(receipt.appliedAt)}{receipt.after ? ` · Checked ${formatTime(receipt.after.checkedAt)}` : ""}</p>
                </>
              ) : last ? <CheckoutComparison before={last} after={null} /> : <p className="mt-5 text-sm text-mute">Run the audit to record the first checkout results.</p>}
            </section>

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
              <section id="reproduce" className={`${panel} scroll-mt-24 p-5 sm:p-6`}>
                <StepHeading number="1" title="Reproduce the failure">
                  Run Enterprise and Pro against {report.checkoutTarget}.
                </StepHeading>
                {last?.enterprise.error === "MISSING_VAT_PO" && (
                  <p className="mt-4 text-sm leading-relaxed text-fg">Express skips VAT and purchase order fields. The legacy VAT rule still requires both for Enterprise, so the server rejects the request.</p>
                )}
                {last && !proposal && !receipt && last.enterprise.status === 200 && (
                  <p className="mt-4 text-sm text-mute">The Enterprise test account returned 200. No containment change is proposed.</p>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => void perform("probe")} disabled={disabled} className={last ? secondary : primary}>
                    <FlaskConical size={16} /> {running === "probe" ? "Running checkouts…" : last ? "Recheck both checkouts" : "Run both checkouts"}
                  </button>
                  <button type="button" onClick={() => setDrawer("checkout")} className={secondary} aria-haspopup="dialog"><PanelRightOpen size={15} /> Try manual checkout</button>
                </div>
                {last && <p className="mt-2 text-xs text-mute">Checked {formatTime(last.checkedAt)}</p>}
              </section>

              <section id="contain" className={`${panel} scroll-mt-24 p-5 sm:p-6`}>
                <StepHeading number="2" title="Review the containment change">
                  Route Enterprise accounts that require VAT through standard checkout. Their experiment assignment stays the same.
                </StepHeading>
                {!proposal && <p className="mt-5 text-sm text-mute">{receipt ? "Recheck both checkouts to confirm the current flag state." : "Run the checkout checks to get a proposal for a reproduced failure."}</p>}
                {proposal && (
                  <>
                    <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-white/5 p-4 text-sm">
                      <dt className="text-mute">Environment</dt><dd>{proposal.environment}</dd>
                      <dt className="text-mute">Flag</dt><dd className="break-all font-mono text-xs">{proposal.flag}</dd>
                      <dt className="text-mute">Change</dt><dd className="flex items-center gap-2">{proposal.from ? "On" : "Off"} <ArrowRight size={14} /> {proposal.to ? "On" : "Off"}</dd>
                      {proposal.allocation && <><dt className="text-mute">Control / Express</dt><dd>{proposal.allocation.map(value => (100 * value).toFixed(1) + "%").join(" / ")}</dd></>}
                      <dt className="text-mute">Scope</dt><dd>Enterprise with legacy VAT</dd>
                    </dl>
                    {report.writesEnabled && !reviewingProposal && (
                      <button type="button" disabled={disabled} onClick={() => setReviewing(proposal.id)} className={`${proposal.to ? primary : secondary} mt-4`}>
                        {proposal.to ? "Review approval" : "Review undo"} <ArrowRight size={16} />
                      </button>
                    )}
                    {!report.writesEnabled && <p className="mt-4 text-sm text-mute">Operator approval is unavailable in this environment.</p>}
                    {reviewingProposal && (
                      <form className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); void perform(proposal.to ? "approve" : "rollback"); }}>
                        <p className="text-sm text-fg">{proposal.to ? "Enterprise checkouts will switch to Standard." : "Enterprise Express checkouts can fail again."} {proposal.mode === "sandbox" ? "This change applies to your sandbox session." : "This changes the flag in Flagsmith."}</p>
                        {proposal.mode === "sandbox" && proposal.to && (
                          <label className="flex items-center gap-2 text-sm text-mute">
                            <input type="checkbox" checked={simulateUnavailable} onChange={event => setSimulateUnavailable(event.target.checked)} />
                            Demo scenario: application readback unavailable
                          </label>
                        )}
                        {proposal.mode === "flagsmith" && <label className="block text-sm text-mute">Operator token<input type="password" required value={operatorToken} onChange={(event) => setOperatorToken(event.target.value)} className="mt-1 block w-full rounded-lg border border-white/15 bg-bg px-3 py-2 text-fg" /></label>}
                        <div className="flex flex-wrap gap-2">
                          <button disabled={disabled} type="submit" className={primary}>{disabled ? "Applying and checking…" : proposal.to ? "Approve containment" : "Confirm undo"}</button>
                          <button disabled={disabled} type="button" className={secondary} onClick={() => { setReviewing(""); setOperatorToken(""); }}>Cancel</button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              </section>
            </div>

            <div className="mt-7 space-y-4">
              <AllocationEvidence report={report} />
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <p className="text-xs text-mute">Audit checked {formatTime(report.checkedAt)}</p>
                <button type="button" onClick={() => setDrawer("source")} className={secondary} aria-haspopup="dialog"><Code2 size={15} /> Inspect source and readbacks</button>
              </div>
            </div>
          </>
        )}
      </main>
      {report && <WorkbenchDrawer tab={drawer} report={report} onTab={setDrawer} onClose={() => setDrawer(null)} onCheckout={() => void refreshDrawerActivity()} />}
    </div>
  );
}
