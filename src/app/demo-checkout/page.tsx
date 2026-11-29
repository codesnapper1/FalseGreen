import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AcmeCheckoutApp } from "@/components/demo/AcmeCheckoutApp";
import { Wordmark } from "@/components/ui/Logo";

export default function DemoCheckoutPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 15% 0%, rgba(255,69,101,0.18), transparent 70%), radial-gradient(ellipse 50% 40% at 90% 100%, rgba(107,255,158,0.15), transparent 70%)",
        }}
      />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />

      <header className="relative z-10 flex justify-center px-4 pt-4">
        <nav className="glass flex w-full max-w-3xl items-center justify-between rounded-full py-2 pl-5 pr-2 text-xs">
          <Link href="/" aria-label="FalseGreen home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-faint sm:block">/demo-checkout · target app</span>
            <Link
              href="/workbench"
              className="inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-[13px] font-medium text-bg transition hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Workbench
            </Link>
          </div>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-2xl px-4 py-14">
        <div className="mb-8 text-center">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-mute">The app under audit</div>
          <h1 className="mt-3 font-display text-5xl leading-none text-white">
            Where the <em className="text-truth">422</em> happens.
          </h1>
        </div>
        <AcmeCheckoutApp />
      </main>
    </div>
  );
}
