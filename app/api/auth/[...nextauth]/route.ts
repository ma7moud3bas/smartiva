import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth-options";
import { resolveWebTenant } from "@/lib/tenants";

async function handler(request: NextRequest, context: { params: Promise<{ nextauth: string[] }> }) {
  const host = request.headers.get("host");
  const tenant = await resolveWebTenant(host);
  const route = NextAuth(authOptions(tenant?.isActive ? tenant.id : undefined, tenant ? host : undefined));
  return route(request, { params: await context.params });
}

export { handler as GET, handler as POST };
