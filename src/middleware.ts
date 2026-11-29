import { NextRequest, NextResponse } from "next/server";

async function sameSecret(left: string, right: string) {
  const bytes = new TextEncoder();
  const [a, b] = await Promise.all([left, right].map(value => crypto.subtle.digest("SHA-256", bytes.encode(value))));
  const actual = new Uint8Array(a);
  const expected = new Uint8Array(b);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual[i] ^ expected[i];
  return difference === 0;
}

export async function middleware(request: NextRequest) {
  if (request.method === "POST") {
    const origin = request.headers.get("origin");
    const expectedHost = request.headers.get("host");
    if ((origin && (URL.canParse(origin) ? new URL(origin).host !== expectedHost : true)) || request.headers.get("sec-fetch-site") === "cross-site") {
      return NextResponse.json({ error: "Open the workbench on its own origin to run a change." }, { status: 403 });
    }
  }
  if (process.env.FALSEGREEN_MODE !== "flagsmith") return NextResponse.next();
  if (request.method === "GET" && request.nextUrl.pathname === "/api/demo-readback") return NextResponse.next();
  const password = process.env.FALSEGREEN_REVIEWER_PASSWORD;
  if (!password) return NextResponse.json({ error: "Configure FALSEGREEN_REVIEWER_PASSWORD to open the connected workbench." }, { status: 503 });
  const authorization = request.headers.get("authorization") || "";
  // The write handlers independently require the operator bearer token.
  const isApproval = request.method === "POST" && ["/api/approve", "/api/rollback"].includes(request.nextUrl.pathname);
  if (isApproval && authorization.startsWith("Bearer ")) return NextResponse.next();
  if (authorization.startsWith("Basic ")) {
    let credentials = "";
    try { credentials = atob(authorization.slice(6)); } catch { /* Invalid credentials. */ }
    if (await sameSecret(credentials, "reviewer:" + password)) return NextResponse.next();
  }
  return NextResponse.json({ error: "Reviewer sign-in required." }, { status: 401, headers: {
    "WWW-Authenticate": 'Basic realm="FalseGreen workbench", charset="UTF-8"', "Cache-Control": "no-store",
  } });
}

export const config = { matcher: ["/workbench/:path*", "/demo-checkout/:path*", "/api/:path*"] };
