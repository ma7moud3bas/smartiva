import type { PrismaClient, Tenant } from "@prisma/client";
export function tenantSlugForHost(host: string | null | undefined): string | null;

export function normalizeCustomHost(value: unknown): string | null;
export function lookupTenant(client: PrismaClient, host: string | null | undefined): Promise<Tenant | null>;
