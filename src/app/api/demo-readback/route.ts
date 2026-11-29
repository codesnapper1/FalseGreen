import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { checkoutPayload, processCheckout } from "@/lib/checkout";
import { demoVatDetails } from "@/lib/checkoutExecution";
import { checkoutIdentity, checkoutSdk, evaluateCheckout } from "@/lib/flagsmith/integration";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const secret = process.env.FALSEGREEN_CHECKOUT_PROBE_TOKEN;
  if (process.env.FALSEGREEN_MODE !== "flagsmith" || process.env.FALSEGREEN_ENABLE_ACME_ADAPTER !== "true" || !secret) {
    return NextResponse.json({ error: "Demo adapter unavailable." }, { status: 404, headers });
  }
  const actual = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + secret);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return NextResponse.json({ error: "Demo adapter authorization required." }, { status: 403, headers });
  }
  const { searchParams } = new URL(request.url);
  const plan = searchParams.get("plan");
  if ((plan !== "enterprise" && plan !== "pro") || searchParams.get("identity") !== checkoutIdentity(plan)) {
    return NextResponse.json({ error: "Use a configured synthetic test identity." }, { status: 400, headers });
  }
  try {
    const flags = evaluateCheckout(await checkoutSdk(checkoutIdentity(plan), plan), plan);
    const payload = checkoutPayload(flags.checkoutVariant, demoVatDetails);
    const result = processCheckout(plan, flags, payload);
    return NextResponse.json({
      dryRun: true, assignedVariant: flags.assignedVariant, checkoutVariant: flags.checkoutVariant,
      checkoutStatus: result.status, sentVatDetails: "vatId" in payload && "poNumber" in payload,
      error: result.status === 422 ? result.body.error : undefined,
    }, { headers });
  } catch {
    return NextResponse.json({ error: "Flagsmith evaluation unavailable." }, { status: 503, headers });
  }
}
