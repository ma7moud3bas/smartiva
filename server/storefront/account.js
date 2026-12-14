const db = require("../utills/db");
const { HttpError, requireCustomer, publicUser, text } = require("./http");
const { integer, productView, productFields } = require("./catalog");

const types = new Set(["ORDER_UPDATE", "PAYMENT_STATUS", "PROMOTION", "SYSTEM_ALERT"]);

function orderView(order, withItems = false) {
  const { id, dateTime, status, total, paidTotalMinor, currency } = order;
  return {
    id, dateTime, status, totalMinor: paidTotalMinor ?? total * 100, currency,
    ...(withItems ? {
      shipping: { address: order.adress, city: order.city, country: order.country },
      items: order.products.map((item) => ({
        id: item.id, quantity: item.quantity,
        title: item.titleSnapshot ?? item.product.title,
        unitPriceMinor: item.unitPriceMinor ?? item.product.price * 100,
      })),
    } : {}),
  };
}

async function profile(request, response) {
  response.json(publicUser(requireCustomer(request)));
}

async function editProfile(request, response) {
  const user = requireCustomer(request);
  const name = text(request.body?.name, 100);
  const phone = text(request.body?.phone, 30);
  if (name.length < 2 || (phone && phone.replace(/\D/g, "").length < 8)) {
    throw new HttpError(400, "Enter a name and a valid phone number.");
  }
  response.json(publicUser(await db.user.update({ where: { id: user.id }, data: { name, phone } })));
}

async function wishlist(request, response) {
  const user = requireCustomer(request);
  const rows = await db.wishlist.findMany({
    where: { userId: user.id }, include: { product: { select: productFields } }, orderBy: { id: "desc" },
  });
  response.json({ items: rows.map(({ product }) => productView(product)) });
}

async function saveProduct(request, response) {
  const user = requireCustomer(request);
  const productId = request.params.id;
  if (!await db.product.findUnique({ where: { id: productId } })) throw new HttpError(404, "Product not found.");
  await db.wishlist.upsert({
    where: { tenantId_userId_productId: { tenantId: request.tenant.id, userId: user.id, productId } },
    create: { productId, userId: user.id }, update: {},
  });
  response.status(204).end();
}

async function removeProduct(request, response) {
  await db.wishlist.deleteMany({ where: { userId: requireCustomer(request).id, productId: request.params.id } });
  response.status(204).end();
}

async function orders(request, response) {
  const user = requireCustomer(request);
  const rows = await db.customer_order.findMany({ where: { userId: user.id }, orderBy: { dateTime: "desc" }, take: 100 });
  response.json({ items: rows.map((item) => orderView(item)) });
}

async function order(request, response) {
  const item = await db.customer_order.findFirst({
    where: { id: request.params.id, userId: requireCustomer(request).id },
    include: { products: { include: { product: true } } },
  });
  if (!item) throw new HttpError(404, "Order not found.");
  response.json(orderView(item, true));
}

async function notifications(request, response) {
  const user = requireCustomer(request);
  const page = integer(request.query.page, 1, 1, 1000);
  const limit = integer(request.query.limit, 20, 1, 100);
  const search = text(request.query.search, 100);
  const where = {
    userId: user.id,
    ...(types.has(request.query.type) ? { type: request.query.type } : {}),
    ...(request.query.isRead === "true" ? { isRead: true } : request.query.isRead === "false" ? { isRead: false } : {}),
    ...(search ? { OR: [{ title: { contains: search } }, { message: { contains: search } }] } : {}),
  };
  const [notifications, total, unreadCount] = await Promise.all([
    db.notification.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: limit, skip: (page - 1) * limit }),
    db.notification.count({ where }),
    db.notification.count({ where: { userId: user.id, isRead: false } }),
  ]);
  response.json({ notifications, items: notifications, total, unreadCount, page, limit, hasMore: page * limit < total });
}

function notificationIds(request) {
  if (request.params.id) return [request.params.id];
  const ids = request.body?.notificationIds || request.body?.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 100 ||
      ids.some((id) => typeof id !== "string" || id.length > 191)) {
    throw new HttpError(400, "Choose between 1 and 100 notifications.");
  }
  return ids;
}

async function markNotifications(request, response) {
  const where = { id: { in: notificationIds(request) }, userId: requireCustomer(request).id };
  const result = await db.notification.updateMany({ where, data: { isRead: request.body?.isRead !== false } });
  response.json({ count: result.count });
}

async function deleteNotifications(request, response) {
  const where = { id: { in: notificationIds(request) }, userId: requireCustomer(request).id };
  await db.notification.deleteMany({ where });
  response.status(204).end();
}

module.exports = { profile, editProfile, wishlist, saveProduct, removeProduct, orders, order,
  notifications, markNotifications, deleteNotifications };
