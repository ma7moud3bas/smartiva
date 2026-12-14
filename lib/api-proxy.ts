import "server-only";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export const apiOrigin = () => process.env.API_INTERNAL_URL || "http://localhost:3001";

export function internalHeaders(host: string | null) {
  const headers = new Headers({ "x-smartiva-proxy": process.env.API_INTERNAL_SECRET || "" });
  if (host) headers.set("x-smartiva-host", host);
  return headers;
}

export async function proxyApi(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const method = request.method;
  const headers = internalHeaders(request.headers.get("host"));
  for (const name of ["content-type", "authorization", "x-tenant-id", "stripe-signature", "x-checkout-key"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("x-forwarded-for", request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "127.0.0.1");
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (token?.id && typeof token.tenantId === "string") {
    headers.set("x-smartiva-user", token.id);
    headers.set("x-smartiva-user-tenant", token.tenantId);
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && !pathname.startsWith("/api/payments/webhook")) {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== request.headers.get("host")) {
          return Response.json({ error: "Origin is not allowed" }, { status: 403 });
        }
      } catch {
        return Response.json({ error: "Invalid origin" }, { status: 403 });
      }
    }
  }
  try {
    const response = await fetch(apiOrigin() + pathname + request.nextUrl.search, {
      method,
      headers,
      body: ["GET", "HEAD"].includes(method) ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });
    const responseHeaders = new Headers();
    for (const name of ["content-type", "cache-control", "location", "retry-after"]) {
      const value = response.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch {
    return Response.json({ error: "The store service is temporarily unavailable." }, { status: 502 });
  }
}
