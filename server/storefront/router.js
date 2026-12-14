const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { createReadStream } = require("node:fs");
const { stat } = require("node:fs/promises");
const path = require("node:path");
const db = require("../utills/db");
const auth = require("./auth");
const catalog = require("./catalog");
const account = require("./account");
const checkout = require("./checkout");
const { HttpError, route, publicUser, storeConfig } = require("./http");

const router = express.Router();
const signinLimit = rateLimit({ windowMs: 15 * 60_000, limit: 15, standardHeaders: "draft-7", legacyHeaders: false,
  skipSuccessfulRequests: true, message: { error: "Too many sign-in attempts. Try again later." } });
const signupLimit = rateLimit({ windowMs: 60 * 60_000, limit: 12, standardHeaders: "draft-7", legacyHeaders: false,
  message: { error: "Too many registration attempts. Try again later." } });

router.get("/config", (request, response) => response.json(storeConfig(request.tenant)));
router.get("/categories", route(async (request, response) => {
  response.json({ items: await db.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }) });
}));
router.get("/products", route(catalog.products));
router.get("/products/:slug", route(catalog.product));
router.get("/recommendations", route(catalog.recommendations));

router.post("/auth/register", signupLimit, route(async (request, response) => {
  response.status(201).json(publicUser(await auth.registerUser(request.body)));
}));
router.post("/auth/login", signinLimit, route(auth.login));
router.post("/auth/refresh", route(auth.refresh));
router.post("/auth/logout", route(auth.logout));
router.get("/me", route(account.profile));
router.patch("/me", route(account.editProfile));
router.get("/me/wishlist", route(account.wishlist));
router.put("/me/wishlist/:id", route(account.saveProduct));
router.delete("/me/wishlist/:id", route(account.removeProduct));
router.get("/me/orders", route(account.orders));
router.get("/me/orders/:id", route(account.order));
router.get("/me/notifications", route(account.notifications));
router.patch("/me/notifications/:id", route(account.markNotifications));
router.delete("/me/notifications/:id", route(account.deleteNotifications));
router.post("/me/notification-actions/read", route(account.markNotifications));
router.post("/me/notification-actions/delete", route(account.deleteNotifications));

router.post("/checkout/quote", route(checkout.quote));
router.post("/checkout/sessions", route(checkout.createSession));
router.get("/checkout/sessions/:id", route(checkout.status));
router.post("/checkout/sessions/:id/cancel", route(checkout.cancel));

router.get("/assets/:name", route(async (request, response) => {
  const name = request.params.name;
  if (!/^[a-zA-Z0-9-]+\.(png|jpe?g|webp)$/i.test(name)) throw new HttpError(404, "Image not found.");
  const file = path.join(process.env.UPLOAD_DIR || path.resolve(__dirname, "../../uploads"), request.tenant.id, name);
  try {
    if (!(await stat(file)).isFile()) throw new Error();
  } catch {
    throw new HttpError(404, "Image not found.");
  }
  response.type(path.extname(file)).set("Cache-Control", "private, max-age=3600");
  createReadStream(file).pipe(response);
}));

module.exports = router;
