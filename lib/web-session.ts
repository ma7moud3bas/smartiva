import "server-only";
import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { authOptions } from "@/lib/auth-options";
import { resolveWebTenant } from "@/lib/tenants";

export async function webSession() {
  const host = (await headers()).get("host");
  const tenant = await resolveWebTenant(host);
  const session = tenant?.isActive ? await getServerSession(authOptions(tenant.id, host)) : null;
  return { tenant, session: session?.user ? session : null };
}
