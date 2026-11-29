import { NextResponse } from "next/server";
import { workbenchSession } from "@/lib/workbenchSession";

export async function GET() {
  const session = await workbenchSession();
  return NextResponse.json({ workflow: session.workflow ?? null }, {
    headers: { "Cache-Control": "no-store" },
  });
}
