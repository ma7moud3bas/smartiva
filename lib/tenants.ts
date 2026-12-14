import "server-only";
import prisma from "@/utils/db";
import { lookupTenant } from "@/shared/tenant-host.cjs";

export async function resolveWebTenant(host: string | null | undefined) {
  return lookupTenant(prisma, host);
}
