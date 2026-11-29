import { beginOperation, checkpoint } from "@/lib/liveState";
import { NextResponse } from "next/server";
import { isPlan, processCheckout } from "@/lib/checkout";
import { resolveCheckout } from "@/lib/checkoutExecution";
import { recordWorkbenchEvent, workbenchSession } from "@/lib/workbenchSession";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !isPlan(body.plan) ||
      (body.vatId !== undefined && typeof body.vatId !== "string") ||
      (body.poNumber !== undefined && typeof body.poNumber !== "string")) {
    return NextResponse.json({ error: "INVALID_CHECKOUT", message: "Choose a valid plan and provide text for the invoice fields." }, { status: 400 });
  }
  const session = await workbenchSession();
  if (!beginOperation(session)) return NextResponse.json({ error: "A check is already running." }, { status: 409 });
  try {
    const flags = await resolveCheckout(body.plan, session);
    const result = processCheckout(body.plan, flags, body);
    recordWorkbenchEvent(session, {
      kind: "checkout",
      title: `Manual ${body.plan} checkout`,
      detail: `${flags.checkoutVariant === "control" ? "Standard" : "Express"} · HTTP ${result.status}${result.status === 422 ? " · VAT ID and purchase order missing" : ""}.`,
      tone: result.status === 200 ? "success" : "warning",
    });
    return NextResponse.json(result.body, { status: result.status });
  } catch {
    return NextResponse.json({ error: "FLAGS_UNAVAILABLE", message: "Could not evaluate checkout flags. Try again." }, { status: 503 });
  } finally {
    checkpoint(session, true);
  }
}

export async function GET(request: Request) {
  const plan = new URL(request.url).searchParams.get("plan") ?? "enterprise";
  if (!isPlan(plan)) return NextResponse.json({ error: "Choose a valid checkout plan." }, { status: 400 });
  try {
    return NextResponse.json(await resolveCheckout(plan, await workbenchSession()));
  } catch {
    return NextResponse.json({ error: "Could not evaluate checkout flags. Try again." }, { status: 503 });
  }
}
