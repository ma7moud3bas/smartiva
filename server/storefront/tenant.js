const platformDb = require("../utills/platform-db");
const db = require("../utills/db");
const { lookupTenant } = require("../../shared/tenant-host.cjs");
const { HttpError, secureEqual } = require("./http");
const { readAccessToken } = require("./auth");

const tenantSlug = /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/;

async function resolveTenant(request, response, next) {
  const internal = secureEqual(request.get("x-smartiva-proxy"), process.env.API_INTERNAL_SECRET);
  const host = internal ? request.get("x-smartiva-host") : request.get("host");
  const explicit = request.get("x-tenant-id");
  const nativePath = request.originalUrl.startsWith("/api/storefront/v1/");
  if (explicit && (!nativePath || request.get("origin"))) {
    throw new HttpError(400, "Tenant selection uses the storefront host.");
  }
  if (explicit && !tenantSlug.test(explicit)) throw new HttpError(404, "Store not found.");
  const tenant = explicit
    ? await platformDb.tenant.findUnique({ where: { slug: explicit } })
    : await lookupTenant(platformDb, host);
  if (!tenant?.isActive) throw new HttpError(404, "Store not found or unavailable.");
  request.tenant = tenant;
  request.storeHost = host;

  await db.withTenant(tenant.id, async () => {
    const authorization = request.get("authorization");
    if (authorization) {
      if (!nativePath || !authorization.startsWith("Bearer ")) throw new HttpError(401, "Invalid session.");
      const claims = readAccessToken(authorization.slice(7));
      if (claims.tenantId !== tenant.id) throw new HttpError(403, "Sign in to this store.");
      if (typeof claims.sub !== "string" || typeof claims.sid !== "string") throw new HttpError(401, "Invalid session.");
      const session = await db.mobileSession.findFirst({
        where: { id: claims.sid, userId: claims.sub, expiresAt: { gt: new Date() } },
        include: { user: true },
      });
      if (!session) throw new HttpError(401, "Your session has expired. Sign in again.");
      request.actor = session.user;
    } else if (internal && request.get("x-smartiva-user")) {
      if (request.get("x-smartiva-user-tenant") !== tenant.id) throw new HttpError(403, "Sign in to this store.");
      request.actor = await db.user.findUnique({ where: { id: request.get("x-smartiva-user") } });
    }
    next();
  });
}

function admin(request, response, next) {
  if (!request.actor) return next(new HttpError(401, "Sign in to continue."));
  if (!["admin", "platform_owner"].includes(request.actor.role)) {
    return next(new HttpError(403, "Store administrator access is required."));
  }
  next();
}

const publicCatalog = /^\/(?:products|categories|images|slugs|search)(?:\/|$)/;

function legacyPermissions(request, response, next) {
  const path = request.path;
  const method = request.method;
  if (method === "GET" && publicCatalog.test(path) && request.query.mode !== "admin") return next();
  if (path.startsWith("/storefront/") || path.startsWith("/platform/")) return next();
  if (method === "POST" && (path === "/orders" || path === "/order-product")) {
    return next(new HttpError(410, "Submit your order through checkout."));
  }
  const email = path.match(/^\/users\/email\/([^/]+)$/)?.[1];
  if (method === "GET" && email && request.actor?.email === decodeURIComponent(email)) return next();
  return admin(request, response, next);
}

module.exports = { resolveTenant, legacyPermissions, tenantSlug };
