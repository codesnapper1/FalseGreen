"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, CreditCard, ShieldCheck, Zap } from "lucide-react";
import { checkoutPayload } from "@/lib/checkout";
import type { PlanTier } from "@/lib/types";

interface AcmeCheckoutAppProps {
  persona?: PlanTier;
  onPersonaChange?: (plan: PlanTier) => void;
  quarantineActive?: boolean;
  onCheckoutResult?: (result: {
    httpStatus: number;
    plan: PlanTier;
    variant: string;
    message: string;
  }) => void;
  compact?: boolean;
}

const PLAN_DETAILS: Record<PlanTier, { name: string; price: string; note: string }> = {
  starter: { name: "Starter", price: "$49/mo", note: "Up to 5 seats" },
  pro: { name: "Pro Team", price: "$149/mo", note: "Up to 25 seats" },
  enterprise: { name: "Enterprise EU", price: "$499/mo", note: "EU VAT & PO enforced" },
};

export function AcmeCheckoutApp({
  persona: controlledPersona,
  onPersonaChange,
  quarantineActive: controlledQuarantine,
  onCheckoutResult,
  compact = false,
}: AcmeCheckoutAppProps) {
  const [localPersona, setLocalPersona] = useState<PlanTier>(controlledPersona || "enterprise");
  const persona = controlledPersona ?? localPersona;

  const [variant, setVariant] = useState<"control" | "express_v2">("express_v2");
  const [requiresLegacyVat, setRequiresLegacyVat] = useState(persona === "enterprise");
  const [vatId, setVatId] = useState("DE298114021");
  const [poNumber, setPoNumber] = useState("PO-2026-8841");
  const [submitting, setSubmitting] = useState(false);
  const [readyFor, setReadyFor] = useState<PlanTier | null>(null);
  const [response, setResponse] = useState<{
    ok: boolean;
    status: number;
    message: string;
    error?: string;
    orderId?: string;
  } | null>(null);

  const setPersona = (next: PlanTier) => {
    setLocalPersona(next);
    onPersonaChange?.(next);
    setResponse(null);
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/checkout?plan=${persona}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Could not load checkout flags.");
        return r.json();
      })
      .then((data) => {
        if (!active) return;
        setVariant(data.checkoutVariant);
        setRequiresLegacyVat(Boolean(data.requiresLegacyVat));
        setReadyFor(persona);
      })
      .catch(() => {
        if (active) {
          setReadyFor(null);
          setResponse({ ok: false, status: 503, message: "Checkout flags are unavailable. Reload to try again." });
        }
      });
    return () => {
      active = false;
    };
  }, [persona, controlledQuarantine]);

  const submitCheckout = async () => {
    setSubmitting(true);
    setResponse(null);
    try {
      const payload = { plan: persona, ...checkoutPayload(variant, { vatId, poNumber }) };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setResponse({
        ok: res.ok,
        status: res.status,
        message: json.message,
        error: json.error,
        orderId: json.orderId,
      });
      onCheckoutResult?.({
        httpStatus: res.status,
        plan: persona,
        variant: json.checkoutVariant ?? variant,
        message: json.message,
      });
    } catch {
      setResponse({ ok: false, status: 503, message: "Checkout could not be reached. Try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const info = PLAN_DETAILS[persona];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#f6f5f1] text-stone-900 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
      {/* browser chrome */}
      <div className="flex items-center gap-3 border-b border-stone-200 bg-stone-100 px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex-1 truncate rounded-md bg-white px-3 py-1 text-center font-mono text-[11px] text-stone-500">
          billing.acmecloud.com/upgrade
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-stone-900">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-[11px] font-bold text-white">A</span>
            AcmeCloud Billing
          </div>
          <div className="mt-1 font-mono text-[11px] text-stone-500">
            checkout_flow_v2 • legacy_vat_invoicing (
            <span className={requiresLegacyVat ? "font-semibold text-rose-600" : "text-stone-500"}>
              {requiresLegacyVat ? "ON" : "OFF"}
            </span>
            )
          </div>
        </div>

        <div className="flex items-center gap-0.5 rounded-full bg-stone-100 p-1 text-xs">
          {(["starter", "pro", "enterprise"] as PlanTier[]).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setPersona(tier)}
              className={`rounded-full px-3 py-1.5 font-medium capitalize transition ${
                persona === tier
                  ? "bg-stone-900 text-white shadow"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              {tier === "enterprise" ? "Enterprise" : tier}
            </button>
          ))}
        </div>
      </div>

      <div className={compact ? "p-5" : "p-6 sm:p-8"}>
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex items-baseline justify-between border-b border-stone-100 pb-4">
            <div>
              <div className="text-xs font-medium text-stone-500">{info.note}</div>
              <div className="mt-0.5 text-lg font-semibold text-stone-900">{info.name}</div>
            </div>
            <div className="font-mono text-xl font-semibold tabular-nums text-stone-900">{info.price}</div>
          </div>

          <div className="mt-5">
            {variant === "express_v2" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs">
                  <span className="flex items-center gap-2 font-medium text-stone-700">
                    <CreditCard className="h-4 w-4 text-stone-500" />
                    Card •••• 4242 (Express 1-Click)
                  </span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[11px] text-emerald-700">{variant}</span>
                </div>

                <button
                  type="button"
                  disabled={submitting || readyFor !== persona}
                  onClick={submitCheckout}
                  className="shine-btn flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-700 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:brightness-110 disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" />
                  {submitting ? "Submitting..." : `Instant Upgrade — ${info.price}`}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>Control mode active — EU VAT &amp; PO included.</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">EU VAT ID</label>
                    <input
                      value={vatId}
                      onChange={(e) => setVatId(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 outline-none focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">PO Number</label>
                    <input
                      value={poNumber}
                      onChange={(e) => setPoNumber(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 outline-none focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting || readyFor !== persona}
                  onClick={submitCheckout}
                  className="shine-btn w-full rounded-full bg-stone-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : `Complete Upgrade — ${info.price}`}
                </button>
              </div>
            )}

            {response && (
              <div
                className={`rise mt-4 rounded-xl border px-4 py-3 text-xs ${
                  response.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                    : "border-rose-200 bg-rose-50 text-rose-950"
                }`}
              >
                <div className="flex items-center justify-between font-mono font-semibold">
                  <span className="flex items-center gap-1.5">
                    {response.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-700" />
                    )}
                    HTTP {response.status} {response.error ? `• ${response.error}` : response.ok ? "• OK" : ""}
                  </span>
                  {response.orderId && <span>{response.orderId}</span>}
                </div>
                <p className="mt-1 text-stone-700">{response.message}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
