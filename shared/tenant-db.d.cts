import type { PrismaClient } from "@prisma/client";
export function tenantDb(client: PrismaClient, tenantId: string): PrismaClient;
