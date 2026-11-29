"use client";

import Link from "next/link";
import { ArrowUpRight, FlaskConical, ShieldCheck, Split } from "lucide-react";
import { motion } from "motion/react";
import { Spotlight } from "@/components/ui/Spotlight";
import { CountUp } from "@/components/ui/CountUp";
import { Wordmark } from "@/components/ui/Logo";

const TICKER: { t: string; bad?: boolean }[] = [
  { t: "SRM p = 1.3e-21", bad: true },
  { t: "χ² = 91.16 (df=1)" },
  { t: "Enterprise · HTTP 422 × 316", bad: true },
  { t: "Aggregate +10.6% lift" },
  { t: "~560 exposures short of plan", bad: true },
  { t: "Starter +50.2% · Pro +48.5%" },
  { t: "Aggregate masks Enterprise harm", bad: true },
  { t: "legacy_vat_invoicing ✕ express_v2", bad: true },
];

function Marquee() {
  const row = [...TICKER, ...TICKER];
  return (
    <div className="relative overflow-hidden border-y border-white/[0.07] bg-white/[0.015] py-4 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-mono text-[13px]">
        {row.map((x, i) => (
          <span key={i} className={`flex items-center gap-10 ${x.bad ? "text-truth" : "text-lie/80"}`}>
            {x.t}
            <span className="text-faint">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.2, 0.7, 0.2, 1] as [number, number, number, number] },
};

/* ── Card 1: Simpson's paradox bars ── */
function ParadoxViz() {
  // Pixel geometry: zero line at ZERO px from the top of a H px plot.
  const H = 290;
  const ZERO = 120;
  const K = 1.45; // px per percentage point
  const bars = [
    { k: "Starter", v: 50.2 },
    { k: "Pro", v: 48.5 },
    { k: "Enterprise", v: -100 },
  ];
  const aggY = ZERO - 10.6 * K;
  return (
    <div className="mt-8">
      <div className="relative" style={{ height: H }}>
        <div className="absolute inset-x-0 border-t border-dashed border-white/15" style={{ top: ZERO }} />
        <span className="absolute left-0 font-mono text-[10px] text-faint" style={{ top: ZERO + 4 }}>0%</span>
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.9, duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
          style={{ top: aggY, originX: 0 }}
          className="absolute inset-x-0 z-10 border-t-2 border-lie shadow-[0_0_18px_rgba(107,255,158,0.8)]"
        />
        <motion.span
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 1.5 }}
          className="absolute right-0 z-10 rounded-full bg-lie px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#04150b]"
          style={{ top: aggY - 30 }}
        >
          Dashboard says +10.6%
        </motion.span>
        <div className="absolute inset-0 flex justify-around gap-6 px-2">
          {bars.map((b, i) => {
            const pos = b.v > 0;
            const h = Math.abs(b.v) * K;
            return (
              <div key={b.k} className="relative h-full w-full max-w-[110px]">
                <motion.div
                  initial={{ height: 0 }}
                  whileInView={{ height: h }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.15 + i * 0.15, duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
                  className={`absolute inset-x-0 rounded-md ${pos ? "bg-lie" : "bg-truth"}`}
                  style={
                    pos
                      ? { bottom: H - ZERO }
                      : { top: ZERO, boxShadow: "0 0 44px rgba(255,69,101,0.55)" }
                  }
                />
                <div
                  className={`absolute inset-x-0 text-center font-mono text-xs font-semibold ${pos ? "text-lie" : "text-truth"}`}
                  style={pos ? { top: ZERO - h - 22 } : { top: ZERO + h + 6 }}
                >
                  {pos ? "+" : "−"}
                  {Math.abs(b.v).toFixed(1)}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-around gap-6 px-2 text-xs text-mute">
        {bars.map((b) => (
          <div key={b.k} className="w-full max-w-[110px] text-center">{b.k}</div>
        ))}
      </div>
    </div>
  );
}

/* ── Card 2: SRM ring ── */
function SrmRing() {
  const r = 62;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto mt-6 h-44 w-44">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
        <motion.circle
          cx="80" cy="80" r={r} fill="none" stroke="#8b919d" strokeWidth="14" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - 0.581) }}
          viewport={{ once: true }}
          transition={{ duration: 1.3, ease: [0.2, 0.7, 0.2, 1] }}
        />
        <motion.circle
          cx="80" cy="80" r={r - 20} fill="none" stroke="#ff4565" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={2 * Math.PI * (r - 20)}
          initial={{ strokeDashoffset: 2 * Math.PI * (r - 20) }}
          whileInView={{ strokeDashoffset: 2 * Math.PI * (r - 20) * (1 - 0.419) }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 1.3, ease: [0.2, 0.7, 0.2, 1] }}
          style={{ filter: "drop-shadow(0 0 8px rgba(255,69,101,0.8))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl leading-none text-white">58 / 42</span>
      </div>
    </div>
  );
}

/* ── Card 3: code ── */
function CodeViz() {
  const lines: { n: number; t: string; bad?: boolean }[] = [
    { n: 1, t: "if (requiresLegacyVat && (!vatId || !poNumber)) {" },
    { n: 2, t: '  return { status: 422, error: "MISSING_VAT_PO" };', bad: true },
    { n: 3, t: "}" },
  ];
  return (
    <div className="relative mt-6 overflow-hidden rounded-2xl border border-white/10 bg-black/50 font-mono text-[12px]">
      <span className="absolute right-3 top-2.5 rounded-full border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-widest text-faint">illustrative</span>
      <div className="flex items-center gap-1.5 border-b border-white/[0.07] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-truth/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-lie/80" />
        <span className="ml-3 text-faint">Checkout validation</span>
      </div>
      <div className="py-2">
        {lines.map((l, i) => (
          <motion.div
            key={l.n}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 + i * 0.12 }}
            className={`flex gap-4 px-4 py-1 ${l.bad ? "bg-truth/12 text-rose-200" : "text-mute"}`}
          >
            <span className="w-5 text-right text-faint">{l.n}</span>
            <span>{l.t}</span>
            {l.bad && <span className="ml-auto text-truth">●</span>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ── Card 4: human in the loop ── */
function LoopViz() {
  const steps = [
    { i: FlaskConical, t: "Reproduce the checkout failure", s: "Enterprise and Pro test accounts" },
    { i: ShieldCheck, t: "Approve a containment change", s: "checkout_enterprise_containment" },
    { i: Split, t: "Verify both checkouts again", s: "Compare before and after" },
  ];
  return (
    <div className="mt-6 space-y-2.5">
      {steps.map((s, i) => (
        <motion.div
          key={s.t}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 + i * 0.12 }}
          className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lie/10 text-lie">
            <s.i className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-fg">{s.t}</div>
            <div className="truncate font-mono text-[11px] text-faint">{s.s}</div>
          </div>
          <span className="font-mono text-[11px] text-faint">0{i + 1}</span>
        </motion.div>
      ))}
      <div className="flex items-center gap-2 pt-1 font-mono text-[11px] text-mute">
        <span className="h-1.5 w-1.5 rounded-full bg-amber" /> Nothing runs until a human approves.
      </div>
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-mute">
      <span className="h-px w-6 bg-lie/60" />
      {children}
    </div>
  );
}


const PIPELINE = [
  { n: "01", t: "Read results", d: "Use the sample snapshot or read the configured experiment through the Flagsmith Management API." },
  { n: "02", t: "Check allocation", d: "Compare recorded exposures with the expected split and surface checkout failures by plan." },
  { n: "03", t: "Find the conflict", d: "Connect the failed checkout to the VAT validation and the fields Express leaves out." },
  { n: "04", t: "Approve containment", d: "Review the flag and scope before changing the checkout path for Enterprise." },
  { n: "05", t: "Verify the result", d: "Recheck both accounts. The rollout stays blocked while experiment evidence is unresolved." },
];

function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-8 pt-4">
      <motion.div {...reveal}>
        <Eyebrow>How it works</Eyebrow>
        <h2 className="mt-5 max-w-2xl font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1] tracking-tight text-white">
          Statistics point. Code explains. <em className="text-lie">You decide.</em>
        </h2>
      </motion.div>
      <div className="relative mt-12 grid grid-cols-1 gap-3 md:grid-cols-5">
        {PIPELINE.map((p, i) => (
          <motion.div key={p.n} {...reveal} transition={{ ...reveal.transition, delay: i * 0.07 }}>
            <Spotlight className="h-full rounded-2xl p-5">
              <div className="font-display text-4xl leading-none text-white/25">{p.n}</div>
              <div className="mt-4 text-[15px] font-medium text-white">{p.t}</div>
              <p className="mt-2 text-xs leading-relaxed text-mute">{p.d}</p>
            </Spotlight>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const LIMITS = [
  "Static analysis reads syntax, not runtime behaviour. Findings are hypotheses until reproduced, which is why each carries a confidence level and its evidence.",
  "It analyzes one conversion metric. There's no sequential-testing correction or multi-metric adjustment; per-segment SRM uses a Bonferroni threshold.",
  "Containment routes affected checkouts to the standard form. The allocation check still needs valid experiment evidence.",
  "The sample is synthetic. The connected mode reads Flagsmith results and requires matching telemetry for live cohort checks.",
];

function HonestLimits() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <motion.div {...reveal} className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <div>
          <Eyebrow>Honest limits</Eyebrow>
          <h2 className="mt-5 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1] tracking-tight text-white">
            What it <em className="text-amber">can&apos;t</em> tell you.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mute">
            A tool that guards your rollouts should be upfront about its blind spots.
          </p>
        </div>
        <ul className="space-y-3">
          {LIMITS.map((l) => (
            <li key={l} className="flex gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 text-sm leading-relaxed text-mute">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
              {l}
            </li>
          ))}
        </ul>
      </motion.div>
    </section>
  );
}

export function LandingSections() {
  return (
    <>
      <Marquee />

      {/* Bento */}
      <section id="how" className="relative mx-auto max-w-6xl px-6 py-28">
        <motion.div {...reveal} className="max-w-2xl">
          <Eyebrow>How a green result lies</Eyebrow>
          <h2 className="mt-5 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98] tracking-tight text-white">
            Four ways your dashboard
            <br />
            <em className="text-lie">tells you what you want.</em>
          </h2>
        </motion.div>

        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-12">
          <motion.div {...reveal} className="md:col-span-7">
            <Spotlight glow="rgba(255,69,101,0.14)" className="h-full p-8 pb-10">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-widest text-truth">Cohort harm</div>
                  <h3 className="mt-3 font-display text-3xl leading-tight text-white">
                    Two cohorts win. One collapses.
                    <br />
                    <span className="text-mute">The average hides it.</span>
                  </h3>
                </div>
              </div>
              <ParadoxViz />
            </Spotlight>
          </motion.div>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.08 }} className="md:col-span-5">
            <Spotlight glow="rgba(255,69,101,0.14)" className="h-full p-8">
              <div className="font-mono text-[11px] uppercase tracking-widest text-truth">02 · Sample Ratio Mismatch</div>
              <h3 className="mt-3 font-display text-3xl leading-tight text-white">
                Your 50/50 split isn&apos;t.
              </h3>
              <SrmRing />
              <p className="mt-6 text-center font-mono text-xs text-mute">
                <span className="text-truth">not 50 / 50</span> · χ² = 91.16 · p = 1.3e-21
              </p>
            </Spotlight>
          </motion.div>

          <motion.div {...reveal} className="md:col-span-5">
            <Spotlight className="h-full p-8">
              <div className="font-mono text-[11px] uppercase tracking-widest text-lie">03 · Root cause in code</div>
              <h3 className="mt-3 font-display text-3xl leading-tight text-white">
                We read your code, not just your data.
              </h3>
              <CodeViz />
            </Spotlight>
          </motion.div>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.08 }} className="md:col-span-7">
            <Spotlight className="h-full p-8">
              <div className="font-mono text-[11px] uppercase tracking-widest text-lie">04 · Human in the loop</div>
              <h3 className="mt-3 font-display text-3xl leading-tight text-white">
                Surgical fixes. <span className="text-mute">You hold the switch.</span>
              </h3>
              <LoopViz />
            </Spotlight>
          </motion.div>
        </div>
      </section>

      <HowItWorks />

      {/* Stats */}
      <section className="border-y border-white/[0.07] bg-white/[0.015]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-6 md:grid-cols-4">
          {[
            { n: 560, s: "", l: "Express exposures short of a 50/50 plan", c: "text-truth" },
            { n: 316, s: "", l: "Enterprise checkouts failing with 422", c: "text-truth" },
            { n: 91.16, d: 2, s: "", l: "Chi-square against a 50/50 plan", c: "text-white" },
            { n: 2, s: "", l: "Test accounts checked before and after approval", c: "text-lie" },
          ].map((x, i) => (
            <motion.div key={x.l} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }} className="py-12 md:px-6">
              <CountUp
                to={x.n}
                decimals={x.d ?? 0}
                className={`font-display text-[clamp(3rem,6vw,5rem)] leading-none tabular-nums ${x.c}`}
              />
              <div className="mt-3 max-w-[200px] text-sm leading-snug text-mute">{x.l}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <HonestLimits />

      {/* Final CTA */}
      <section className="relative overflow-hidden px-6 py-36 text-center">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse 55% 60% at 50% 100%, rgba(107,255,158,0.16), transparent 70%)" }}
        />
        <motion.div {...reveal} className="relative mx-auto max-w-3xl">
          <h2 className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.92] tracking-tight text-white">
            Stop shipping
            <br />
            <em className="text-lie-grad">false greens.</em>
          </h2>
          <Link
            href="/workbench"
            className="shine-btn group mt-10 inline-flex items-center gap-2.5 rounded-full bg-fg px-8 py-4 text-base font-semibold text-bg transition hover:scale-[1.03]"
          >
            Open the Workbench
            <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>
      </section>

      <footer className="border-t border-white/[0.07] px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Wordmark />
          <div className="font-mono text-[11px] text-faint">Flagsmith Management API, SDK and CLI</div>
        </div>
      </footer>
    </>
  );
}
