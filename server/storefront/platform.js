const express = require("express");
const bcrypt = require("bcryptjs");
const platformDb = require("../utills/platform-db");
const { HttpError, route, requireCustomer, storeConfig, text } = require("./http");
const { tenantSlug } = require("./tenant");

const router = express.Router();
router.use((request, response, next) => {
  try {
    if (requireCustomer(request).role !== "platform_owner") throw new HttpError(403, "Platform owner access is required.");
    next();
  } catch (error) {
    next(error);
  }
});

router.get("/tenants", route(async (request, response) => {
  const tenants = await platformDb.tenant.findMany({ orderBy: { name: "asc" } });
  response.json({ items: tenants.map(storeConfig) });
}));

router.post("/tenants", route(async (request, response) => {
  const slug = text(request.body?.slug, 50).toLowerCase();
  const name = text(request.body?.name, 100);
  const themeColor = text(request.body?.themeColor, 7) || "#0B5ED7";
  const email = text(request.body?.email).toLowerCase();
  const password = request.body?.password;
  if (!tenantSlug.test(slug) || !name || !/^#[0-9a-f]{6}$/i.test(themeColor) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== "string" ||
      password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Enter a valid store slug, name, color and administrator credentials.");
  }
  const encrypted = await bcrypt.hash(password, 12);
  const tenant = await platformDb.$transaction(async (tx) => {
    const store = await tx.tenant.create({ data: { slug, name, themeColor } });
    await tx.user.create({ data: { tenantId: store.id, email, password: encrypted, role: "admin" } });
    return store;
  });
  response.status(201).json(storeConfig(tenant));
}));

router.patch("/tenants/:slug", route(async (request, response) => {
  const current = await platformDb.tenant.findUnique({ where: { slug: request.params.slug } });
  if (!current) throw new HttpError(404, "Store not found.");
  const name = text(request.body?.name, 100) || current.name;
  const themeColor = text(request.body?.themeColor, 7) || current.themeColor;
  const isActive = typeof request.body?.isActive === "boolean" ? request.body.isActive : current.isActive;
  if (!/^#[0-9a-f]{6}$/i.test(themeColor)) throw new HttpError(400, "Enter a valid theme color.");
  if (!isActive && current.id === request.tenant.id) throw new HttpError(400, "The current platform store must remain active.");
  response.json(storeConfig(await platformDb.tenant.update({
    where: { id: current.id }, data: { name, themeColor, isActive },
  })));
}));

module.exports = router;
