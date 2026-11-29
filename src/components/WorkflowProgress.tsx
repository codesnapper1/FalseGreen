import { Activity, Check, CircleAlert, Clock3, LoaderCircle } from "lucide-react";
import type { WorkbenchReport, WorkflowKind, WorkflowPhase, WorkflowRun } from "@/lib/workbenchTypes";

const phaseNames: Record<WorkflowPhase, string> = {
  evidence: "Read experiment evidence",
  checkout: "Run Enterprise and Pro checkouts",
  decision: "Prepare the rollout decision",
  preflight: "Check current flag and checkout paths",
  write: "Apply the approved flag change",
  readback: "Verify both checkouts",
};

const runNames: Record<WorkflowKind, string> = {
  audit: "Rollout audit",
  containment: "Containment",
  undo: "Undo containment",
};

type Tone = "idle" | "active" | "done" | "attention" | "failed";

const tones: Record<Tone, string> = {
  idle: "border-white/10 text-mute",
  active: "border-sky-300/30 bg-sky-300/8 text-sky-200",
  done: "border-lie/20 bg-lie/8 text-lie",
  attention: "border-amber/25 bg-amber/8 text-amber",
  failed: "border-truth/25 bg-truth/8 text-rose-300",
};
const statusColors: Record<Tone, string> = {
  idle: "text-mute",
  active: "text-sky-200",
  done: "text-lie",
  attention: "text-amber",
  failed: "text-rose-300",
};

function StatusIcon({ tone }: { tone: Tone }) {
  if (tone === "active") return <LoaderCircle size={15} className="shrink-0 motion-safe:animate-spin" aria-hidden />;
  if (tone === "done") return <Check size={15} className="shrink-0" aria-hidden />;
  if (tone === "attention" || tone === "failed") return <CircleAlert size={15} className="shrink-0" aria-hidden />;
  return <Clock3 size={15} className="shrink-0" aria-hidden />;
}

function step(tone: Tone, label: string) {
  return { tone, label };
}

export function WorkflowProgress({ report, run, pending }: {
  report: WorkbenchReport;
  run: WorkflowRun | null;
  pending: WorkflowKind | null;
}) {
  const current = run?.steps.find((item) => item.state === "running")?.phase;
  const auditRunning = pending === "audit" || (run?.kind === "audit" && run.status === "running");
  const changeRunning = pending === "containment" || pending === "undo" ||
    (run?.kind !== "audit" && run?.status === "running");
  const auditFailed = run?.kind === "audit" && run.status === "failed";
  const approved = report.receipt;
  const attemptNeedsReview = run?.status === "failed" && run.kind !== "audit";
  const items = [
    { id: "reproduce", name: "Reproduce", ...(
      auditRunning ? step("active", current === "checkout" ? "Checking checkouts" : "Running audit")
      : auditFailed ? step("failed", "Audit needs attention")
      : report.latest ? step("done", report.latest.enterprise.status === 422 ? "Failure reproduced" : "Checks recorded")
      : step("idle", "Ready to run")
    ) },
    { id: "contain", name: "Approve", ...(
      changeRunning ? step(current === "readback" || current === "evidence" ? "done" : "active",
        current === "readback" || current === "evidence" ? "Change sent" : "Applying change")
      : attemptNeedsReview ? step("failed", "Review last attempt")
      : report.proposal?.to ? step("attention", "Awaiting approval")
      : approved ? step("done", approved.proposal.to ? "Containment requested" : "Undo requested")
      : step("idle", report.latest ? "No change proposed" : "Waiting for audit")
    ) },
    { id: "verify", name: "Verify", ...(
      changeRunning && (current === "readback" || current === "evidence") ? step("active", current === "evidence" ? "Validating rollout gate" : "Checking results")
      : approved?.verified ? step("done", approved.proposal.to ? "Containment verified" : "Undo verified")
      : approved ? step("attention", "Recheck required")
      : step("idle", "Waiting for change")
    ) },
  ];
  const active = Boolean(pending || run?.status === "running");
  const tone: Tone = active ? "active" : run?.status === "attention" ? "attention" : run?.status === "failed" ? "failed" : run ? "done" : "idle";
  const duration = run?.finishedAt ? Math.max(0, Date.parse(run.finishedAt) - Date.parse(run.startedAt)) / 1000 : null;

  return (
    <div className="mt-4 space-y-3">
      <nav aria-label="Audit steps" className="grid grid-cols-3 gap-2">
        {items.map(({ id, name, tone, label }) => (
          <a key={id} href={`#${id}`} aria-current={tone === "active" ? "step" : undefined}
            className={`rounded-xl border px-2.5 py-2.5 transition hover:border-white/30 sm:px-4 ${tones[tone]}`}>
            <span className="flex items-center gap-1.5 text-xs font-semibold sm:text-sm"><StatusIcon tone={tone} />{name}</span>
            <span className="mt-1 block text-[11px] leading-snug sm:text-xs">{label}</span>
          </a>
        ))}
      </nav>
      <section aria-label="Latest server run" className="rounded-xl border border-white/10 bg-white/[0.025] px-3.5 py-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-fg"><Activity size={15} /> {run ? runNames[run.kind] : pending ? runNames[pending] : "Audit runner"}</p>
          <p role="status" className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusColors[tone]}`}>
            <StatusIcon tone={tone} />
            {active ? current ? phaseNames[current] : "Starting server run…" : run?.summary || "Ready for a new run"}
          </p>
        </div>
        {run && (
          <ul className={`mt-3 grid gap-2 border-t border-white/10 pt-3 ${run.steps.length === 4 ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"}`}>
            {run.steps.map(({ phase, state, detail, startedAt, finishedAt }) => {
              const stepTone = state === "queued" ? "idle" : state === "running" ? "active" : state;
              const elapsed = startedAt && finishedAt ? (Date.parse(finishedAt) - Date.parse(startedAt)) / 1000 : null;
              return (
              <li key={phase} className="flex items-start gap-1.5">
                <span className={statusColors[stepTone]}>
                  <StatusIcon tone={stepTone} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-fg">
                    {phaseNames[phase]}
                    {elapsed !== null && elapsed >= 0 && <span className="ml-2 whitespace-nowrap font-mono text-mute">{elapsed < 0.1 ? "<0.1" : elapsed.toFixed(1)} s</span>}
                  </p>
                  <p className="mt-0.5 break-words text-[11px] leading-relaxed text-mute">{detail || (state === "queued" ? run.status === "failed" ? "Stopped before this step" : "Queued" : "In progress")}</p>
                </div>
              </li>
              );
            })}
          </ul>
        )}
        {run?.finishedAt && duration !== null && <p className="mt-3 text-[11px] text-mute">Finished in {duration < 0.1 ? "<0.1" : duration.toFixed(1)} s · {new Date(run.finishedAt).toLocaleTimeString()}</p>}
      </section>
    </div>
  );
}
