const { Prisma } = require("@prisma/client");

const tenantModels = new Map(Prisma.dmmf.datamodel.models
  .filter((model) => model.fields.some((field) => field.name === "tenantId"))
  .map((model) => [model.name, new Set(model.fields
    .filter((field) => field.kind === "object").map((field) => field.name))]));

const whereOperations = new Set([
  "findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany",
  "count", "aggregate", "groupBy", "update", "updateMany", "updateManyAndReturn",
  "delete", "deleteMany", "upsert",
]);
const createOperations = new Set(["create", "createMany", "createManyAndReturn"]);
const relatedTenantFields = {
  bulk_upload_batch: [["userId", "userTenantId"]],
  bulk_upload_item: [["productId", "productTenantId"]],
  Customer_order: [["userId", "userTenantId"]],
  CheckoutAttempt: [["userId", "userTenantId"], ["orderId", "orderTenantId"]],
};

function tenantDb(client, tenantId) {
  if (!tenantId) throw new Error("Tenant context is required");

  function scopedData(model, data, create) {
    const result = { ...data };
    for (const key of tenantModels.get(model)) {
      if (Object.hasOwn(result, key)) throw new Error("Tenant writes require explicit foreign keys");
    }
    delete result.tenantId;
    for (const [key, tenantKey] of relatedTenantFields[model] ?? []) {
      delete result[tenantKey];
      if (Object.hasOwn(result, key)) {
        if (result[key] !== null && typeof result[key] !== "string") {
          throw new Error("Foreign-key changes require a scalar ID");
        }
        result[tenantKey] = result[key] === null ? null : tenantId;
      }
    }
    if (create) result.tenantId = tenantId;
    return result;
  }

  return client.$extends({
    name: "tenant-scope",
    query: {
      $allOperations({ model, operation, args, query }) {
        if (!tenantModels.has(model)) throw new Error("Operation requires the platform database");
        if (whereOperations.has(operation)) args.where = { ...args.where, tenantId };
        else if (!createOperations.has(operation)) throw new Error("Unsupported tenant operation");
        if (createOperations.has(operation)) {
          args.data = Array.isArray(args.data)
            ? args.data.map((data) => scopedData(model, data, true))
            : scopedData(model, args.data, true);
        }
        if (operation.startsWith("update")) args.data = scopedData(model, args.data, false);
        if (operation === "upsert") {
          args.create = scopedData(model, args.create, true);
          args.update = scopedData(model, args.update, false);
        }
        return query(args);
      },
    },
  });
}

module.exports = { tenantDb };
