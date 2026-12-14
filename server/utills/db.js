const { AsyncLocalStorage } = require("node:async_hooks");
const { tenantDb } = require("../../shared/tenant-db.cjs");
const platformDb = require("./platform-db");

const scope = new AsyncLocalStorage();

const db = new Proxy({}, {
  get(_, property) {
    if (property === "withTenant") {
      return (tenantId, callback) => scope.run(tenantDb(platformDb, tenantId), callback);
    }
    const client = scope.getStore();
    if (!client) throw new Error("Tenant database accessed outside a tenant request");
    const member = client[property];
    return typeof member === "function" ? member.bind(client) : member;
  },
});

module.exports = db;
