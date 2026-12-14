const { resolveBrand } = require("../../shared/branding.cjs");
const { createHash, timingSafeEqual } = require("node:crypto");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const route = (handler) => (request, response, next) =>
  Promise.resolve(handler(request, response, next)).catch(next);

function requireCustomer(request) {
  if (!request.actor) throw new HttpError(401, "Sign in to continue.");
  return request.actor;
}

function secureEqual(a, b) {
  return typeof a === "string" && typeof b === "string" &&
    Buffer.byteLength(a) === Buffer.byteLength(b) &&
    timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

const hash = (value) => createHash("sha256").update(value).digest("hex");

function text(value, max = 191) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.name ?? "", phone: user.phone ?? "", role: user.role };
}

function storeConfig(tenant) {
  const { slug, name, themeColor, logo, isActive, customHost } = tenant;
  return { slug, name, themeColor, logo, isActive, customHost, currency: "USD", brand: resolveBrand(tenant) };
}

module.exports = { HttpError, route, requireCustomer, secureEqual, hash, text, publicUser, storeConfig };
