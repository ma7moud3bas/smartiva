function tenantSlugForHost(host) {
  const hostname = String(host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
  const base = (process.env.TENANT_BASE_DOMAIN || "lvh.me").trim().toLowerCase();
  const primary = process.env.DEFAULT_TENANT_SLUG || "smartiva";
  if (["localhost", "127.0.0.1", "10.0.2.2", base].includes(hostname)) return primary;
  for (const suffix of [base, "localhost"]) {
    if (hostname.endsWith("." + suffix)) {
      const slug = hostname.slice(0, -(suffix.length + 1));
      return /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(slug) ? slug : null;
    }
  }
  if (process.env.SMARTIVA_DEV_HTTP === "1" && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname)) {
    return primary;
  }
  return null;
}

function normalizeCustomHost(value) {
  if (typeof value !== "string") return null;
  const host = value.trim().toLowerCase();
  if (host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host)) return null;
  return host;
}

async function lookupTenant(client, host) {
  const slug = tenantSlugForHost(host);
  if (slug) {
    const primary = await client.tenant.findUnique({ where: { slug } });
    if (primary) return primary;
  }
  const customHost = normalizeCustomHost(String(host ?? "").replace(/:\d+$/, ""));
  return customHost ? client.tenant.findUnique({ where: { customHost } }) : null;
}

module.exports = { tenantSlugForHost, normalizeCustomHost, lookupTenant };
