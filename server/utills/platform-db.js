const { PrismaClient } = require("@prisma/client");

const globalDatabase = globalThis;
const platformDb = globalDatabase.smartivaPrisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalDatabase.smartivaPrisma = platformDb;

module.exports = platformDb;
