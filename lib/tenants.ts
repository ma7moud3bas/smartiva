import "server-only";
import prisma from "@/utils/db";
import { tenantSlugForHost } from "@/shared/tenant-host.cjs";

export async function resolveWebTenant(host: string | null | undefined) {
  const slug = tenantSlugForHost(host);
  if (!slug) return null;
  return prisma.tenant.findUnique({ where: { slug } });
}
