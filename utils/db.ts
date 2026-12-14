import { PrismaClient } from "@prisma/client";

const globals = globalThis as typeof globalThis & { smartivaPrisma?: PrismaClient };
const prisma = globals.smartivaPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globals.smartivaPrisma = prisma;

export default prisma;
