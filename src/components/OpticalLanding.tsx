"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MousePointer2 } from "lucide-react";
import { motion } from "motion/react";
import { Wordmark } from "@/components/ui/Logo";
import { LandingSections } from "@/components/LandingSections";

/** One face of the hero. Rendered twice with identical layout: the lie, and the truth. */
function HeroFace({ truth }: { truth: boolean }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center px-6 pb-44 pt-28 text-center ${
        truth ? "bg-[#12040a]" : "bg-bg"
      }`}
    >
      {/* atmosphere */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: truth
            ? "radial-gradient(ellipse 60% 50% at 50% 42%, rgba(255,69,101,0.30), transparent 70%)"
            : "radial-gradient(ellipse 60% 50% at 50% 42%, rgba(107,255,158,0.20), transparent 70%)",
        }}
      />
      <div className={`pointer-events-none absolute inset-0 ${truth ? "bg-hatch" : "bg-grid"}`} />

      <div
        className={`relative inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] ${
          truth
            ? "border-truth/40 bg-truth/10 text-truth"
            : "border-lie/30 bg-lie/10 text-lie"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${truth ? "bg-truth" : "bg-lie"}`} />
        {truth ? "Sample results · allocation mismatch" : "Sample experiment · checkout_flow_v2"}
      </div>

      <div
        aria-hidden={truth}
        className={`relative mt-6 select-none font-display leading-[0.82] tracking-[-0.04em] tabular-nums ${
          truth ? "text-truth-grad" : "text-lie-grad"
        }`}
        style={{ fontSize: "clamp(6rem, 21vw, 19rem)" }}
      >
        {truth ? "−100%" : "96.1%"}
      </div>

      {truth ? (
        <p aria-hidden className="relative mt-4 max-w-3xl font-display text-[clamp(2rem,4.6vw,4rem)] leading-[1.02] tracking-tight text-white">
          Enterprise <em className="text-truth">can&apos;t check out.</em>
        </p>
      ) : (
        <h1 className="relative mt-4 max-w-3xl font-display text-[clamp(2rem,4.6vw,4rem)] leading-[1.02] tracking-tight text-white">
          Your winner is <em className="text-lie">lying.</em>
        </h1>
      )}

      <p
        aria-hidden={truth}
        className={`relative mt-5 max-w-xl text-[15px] leading-relaxed ${
          truth ? "text-rose-100/80" : "text-mute"
        }`}
      >
        {truth
          ? "Enterprise Express checkouts fail VAT validation in the sample. Recorded exposures also miss the planned allocation."
          : "A sample checkout experiment estimates +10.6% lift overall. See what happened to Enterprise before deciding whether to ship."}
      </p>
    </div>
  );
}

export function OpticalLanding() {
  const heroRef = useRef<HTMLElement | null>(null);
  const [coarse, setCoarse] = useState(false);

  // Drive the lens with CSS variables + rAF (no React re-renders at 60fps).
  // It drifts on its own until the pointer arrives, then eases toward the cursor.
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0,
      raf = 0,
      hovering = false,
      started = false;
    const t0 = performance.now();

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      hovering = true;
    };
    const onLeave = () => {
      hovering = false;
    };

    const loop = (now: number) => {
      const r = el.getBoundingClientRect();
      if (!hovering && reduced) {
        tx = r.width * 0.5;
        ty = r.height * 0.4;
      } else if (!hovering) {
        const t = (now - t0) / 1000;
        tx = r.width * (0.5 + 0.2 * Math.sin(t * 0.62));
        ty = r.height * (0.4 + 0.1 * Math.sin(t * 1.05 + 1.2));
      }
      if (!started) {
        cx = tx;
        cy = ty;
        started = true;
      }
      cx += (tx - cx) * 0.11;
      cy += (ty - cy) * 0.11;
      el.style.setProperty("--lx", `${cx.toFixed(1)}px`);
      el.style.setProperty("--ly", `${cy.toFixed(1)}px`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="bg-bg text-fg">
      {/* Floating glass nav */}
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
        className="fixed inset-x-0 top-4 z-50 flex justify-center px-4"
      >
        <nav className="glass flex w-full max-w-3xl items-center justify-between rounded-full py-2 pl-5 pr-2">
          <Link href="/" aria-label="FalseGreen home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-1 text-[13px]">
            <a href="#how" className="hidden rounded-full px-3.5 py-2 text-mute transition hover:text-fg sm:block">
              How it lies
            </a>
            <span className="hidden px-2 font-mono text-[11px] text-faint md:block">Toggle Wars 2026</span>
            <Link
              href="/workbench"
              className="shine-btn rounded-full bg-fg px-4 py-2 font-medium text-bg transition hover:bg-white"
            >
              Workbench
            </Link>
          </div>
        </nav>
      </motion.header>

      {/* X-Ray hero */}
      <section
        ref={heroRef}
        className="relative h-[100svh] min-h-[700px] cursor-crosshair touch-pan-y overflow-hidden"
        style={{ ["--lr" as string]: "clamp(150px, 15vw, 250px)", ["--lx" as string]: "50%", ["--ly" as string]: "40%" }}
      >
        <HeroFace truth={false} />

        {/* The truth, revealed through the lens */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: "circle(var(--lr) at var(--lx) var(--ly))" }}
        >
          <HeroFace truth />
        </div>

        {/* Lens rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border border-truth/70"
          style={{
            width: "calc(var(--lr) * 2)",
            height: "calc(var(--lr) * 2)",
            left: "calc(var(--lx) - var(--lr))",
            top: "calc(var(--ly) - var(--lr))",
            boxShadow: "0 0 0 1px rgba(255,69,101,0.15), 0 0 80px rgba(255,69,101,0.35), inset 0 0 50px rgba(255,69,101,0.18)",
          }}
        >
          <div className="absolute inset-3 rounded-full border border-dashed border-truth/30" />
          <span className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-truth" />
          <span className="absolute bottom-0 left-1/2 h-3 w-px -translate-x-1/2 bg-truth" />
          <span className="absolute left-0 top-1/2 h-px w-3 -translate-y-1/2 bg-truth" />
          <span className="absolute right-0 top-1/2 h-px w-3 -translate-y-1/2 bg-truth" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 rounded-full bg-truth px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-white"
          style={{ left: "var(--lx)", top: "calc(var(--ly) + var(--lr) + 12px)" }}
        >
          X-Ray · on
        </div>

        {/* CTA dock */}
        <div className="absolute inset-x-0 bottom-10 z-30 flex flex-col items-center gap-5 px-6">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
            className="flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              href="/workbench"
              className="shine-btn group inline-flex items-center gap-2.5 rounded-full bg-lie px-7 py-3.5 text-[15px] font-semibold text-[#04150b] shadow-[0_0_50px_-8px_rgba(107,255,158,0.7)] transition hover:scale-[1.03]"
            >
              Inspect Experiment
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
            <a
              href="#how"
              className="glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-medium text-fg transition hover:bg-white/10"
            >
              See how it lies
            </a>
          </motion.div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-faint">
            <MousePointer2 className="h-3 w-3" />
            {coarse ? "Touch and drag — the lens follows" : "Move your cursor — the lens follows"}
          </div>
        </div>
      </section>

      <LandingSections />
    </div>
  );
}
