const bcrypt = require("bcryptjs");
const db = require("../utills/platform-db");

async function provision() {
  const email = process.env.SMARTIVA_OWNER_EMAIL?.trim().toLowerCase() || "";
  const password = process.env.SMARTIVA_OWNER_PASSWORD || "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error("Set SMARTIVA_OWNER_EMAIL and a password of 12 to 72 bytes.");
  }
  const tenant = await db.tenant.findUniqueOrThrow({ where: { slug: "smartiva" } });
  await db.user.create({
    data: { tenantId: tenant.id, email, role: "platform_owner", password: await bcrypt.hash(password, 12) },
  });
  console.log("Platform owner created.");
}

provision().catch((error) => { console.error(error.code === "P2002" ? "That email is already in use." : error.message); process.exitCode = 1; })
  .finally(() => db.$disconnect());
