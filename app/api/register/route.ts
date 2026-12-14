import type { NextRequest } from "next/server";
import { apiOrigin, internalHeaders } from "@/lib/api-proxy";

export async function POST(request: NextRequest) {
  const headers = internalHeaders(request.headers.get("host"));
  headers.set("content-type", "application/json");
  headers.set("x-forwarded-for", request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "127.0.0.1");
  try {
    const upstream = await fetch(apiOrigin() + "/api/storefront/v1/auth/register", {
      method: "POST", headers, body: await request.text(),
    });
    return Response.json(await upstream.json(), { status: upstream.status });
  } catch {
    return Response.json({ error: "Registration is temporarily unavailable." }, { status: 502 });
  }
}
