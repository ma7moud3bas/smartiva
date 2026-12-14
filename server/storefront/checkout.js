const Stripe = require("stripe");
const db = require("../utills/db");
const platformDb = require("../utills/platform-db");
const { HttpError, hash, secureEqual, text } = require("./http");

const SESSION_LIFETIME = 40 * 60 * 1000;
const terminal = new Set(["PAID", "EXPIRED"]);
let stripeInstance;

function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  const mode = process.env.STRIPE_MODE || "test";
  const valid = mode === "live" ? /^(sk|rk)_live_/.test(key || "")
    : mode === "test" && /^(?:sk_test_|rk_test_|rkcs_)/.test(key || "");
  if (!valid || !process.env.STRIPE_WEBHOOK_SECRET) {
    throw new HttpError(503, "Card payments are not configured.");
  }
  stripeInstance ??= new Stripe(key, { maxNetworkRetries: 2, timeout: 15000 });
  return stripeInstance;
}

function readSettings() {
  const taxBps = Number(process.env.CHECKOUT_TAX_BPS ?? 2000);
  const shippingMinor = Number(process.env.CHECKOUT_SHIPPING_MINOR ?? 500);
  if (!Number.isInteger(taxBps) || taxBps < 0 || taxBps > 10000 ||
      !Number.isInteger(shippingMinor) || shippingMinor < 0 || shippingMinor > 1000000) {
    throw new HttpError(503, "Store checkout charges are not configured correctly.");
  }
  return { taxBps, shippingMinor };
}

async function priceCart(client, tenant, body) {
  const quantities = new Map();
  if (!Array.isArray(body?.items) || !body.items.length || body.items.length > 30) {
    throw new HttpError(400, "Add between one and 30 items to your cart.");
  }
  for (const item of body.items) {
    const id = text(item?.productId);
    const quantity = (quantities.get(id) || 0) + Number(item?.quantity);
    if (!id || !Number.isInteger(item?.quantity) || item.quantity < 1 || quantity > 20) {
      throw new HttpError(400, "Each product quantity must be between 1 and 20.");
    }
    quantities.set(id, quantity);
  }
  const products = await client.product.findMany({ where: { id: { in: [...quantities.keys()] } } });
  if (products.length !== quantities.size) throw new HttpError(409, "An item is no longer available in this store.");
  const items = products.sort((a, b) => a.id.localeCompare(b.id)).map((product) => {
    const quantity = quantities.get(product.id);
    if (!product.inStock || (product.stockQuantity !== null && product.stockQuantity < quantity)) {
      throw new HttpError(409, `${product.title} is no longer available in that quantity.`);
    }
    return { productId: product.id, title: product.title, quantity,
      unitPriceMinor: product.price * 100, stockTracked: product.stockQuantity !== null };
  });
  const subtotalMinor = items.reduce((total, item) => total + item.unitPriceMinor * item.quantity, 0);
  const coupon = text(body.coupon, 30).toUpperCase();
  if (coupon && coupon !== tenant.demoCoupon) throw new HttpError(400, "That coupon is not valid for this store.");
  const discountMinor = coupon ? Math.round(subtotalMinor * 0.1) : 0;
  const { taxBps, shippingMinor } = readSettings();
  const taxMinor = Math.round((subtotalMinor - discountMinor) * taxBps / 10000);
  const totalMinor = subtotalMinor - discountMinor + taxMinor + shippingMinor;
  if (totalMinor < 50 || totalMinor > 99999999) throw new HttpError(400, "The order total is outside the card payment limits.");
  return { items, subtotalMinor, discountMinor, taxMinor, shippingMinor, totalMinor, currency: "USD", coupon };
}

function shippingDetails(body, actor) {
  const details = {};
  for (const field of ["name", "lastname", "phone", "email", "address", "city", "country", "postalCode",
    "company", "apartment", "orderNotice"]) details[field] = text(body?.[field]);
  if (actor) details.email = actor.email;
  details.email = details.email.toLowerCase();
  if (["name", "lastname", "address", "city", "country", "postalCode"].some((field) => !details[field]) ||
      details.phone.replace(/\D/g, "").length < 8 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
    throw new HttpError(400, "Complete the contact and shipping details.");
  }
  const { address, ...rest } = details;
  return { ...rest, adress: address };
}

function accessKey(request) {
  const key = request.get("x-checkout-key");
  if (!/^[a-zA-Z0-9_-]{32,128}$/.test(key || "")) throw new HttpError(400, "Checkout recovery key is missing.");
  return key;
}

function requireCheckoutAccess(attempt, request) {
  if (!attempt || !secureEqual(attempt.statusKeyHash, hash(accessKey(request))) ||
      (attempt.userId && attempt.userId !== request.actor?.id)) {
    throw new HttpError(404, "Checkout not found.");
  }
}

function returnOrigin(request) {
  const host = request.storeHost || "localhost:3100";
  if (!/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host)) throw new HttpError(400, "Invalid storefront host.");
  return `${process.env.SMARTIVA_DEV_HTTP === "1" ? "http" : "https"}://${host}`;
}

async function quote(request, response) {
  response.json(await priceCart(db, request.tenant, request.body));
}

async function createSession(request, response) {
  const provider = stripe();
  const key = accessKey(request);
  const idempotencyKey = text(request.body?.idempotencyKey, 100);
  if (!/^[a-zA-Z0-9_-]{16,100}$/.test(idempotencyKey)) throw new HttpError(400, "Invalid checkout request key.");
  const where = { idempotencyKey };
  let attempt = await db.checkoutAttempt.findFirst({ where });
  if (!attempt) {
    try {
      attempt = await db.$transaction(async (tx) => {
        const summary = await priceCart(tx, request.tenant, request.body);
        if (request.body.totalMinor !== summary.totalMinor) {
          throw new HttpError(409, "The total changed. Refresh the cart before you pay.");
        }
        const shipping = shippingDetails(request.body.shipping, request.actor);
        for (const item of summary.items.filter(({ stockTracked }) => stockTracked)) {
          const reserved = await tx.product.updateMany({
            where: { id: item.productId, inStock: { gt: 0 }, stockQuantity: { gte: item.quantity } },
            data: { stockQuantity: { decrement: item.quantity } },
          });
          if (reserved.count !== 1) throw new HttpError(409, "Stock changed. Review your cart.");
        }
        return tx.checkoutAttempt.create({
          data: {
            userId: request.actor?.id ?? null, idempotencyKey, statusKeyHash: hash(key),
            snapshot: { summary, shipping, returnOrigin: returnOrigin(request), mobile: request.body.mobile === true },
            totalMinor: summary.totalMinor, currency: summary.currency,
            expiresAt: new Date(Date.now() + SESSION_LIFETIME),
          },
        });
      });
    } catch (error) {
      if (error.code !== "P2002") throw error;
      attempt = await db.checkoutAttempt.findFirst({ where });
    }
  }
  requireCheckoutAccess(attempt, request);

  if (terminal.has(attempt.status)) return response.json(viewAttempt(attempt));
  const existing = attempt.checkoutSession;
  const { summary, shipping, returnOrigin: origin, mobile } = attempt.snapshot;
  const landing = `${origin}/checkout/result?checkout=${attempt.id}${mobile ? "&from=app" : ""}`;
  let session;
  try {
    session = existing ? await provider.checkout.sessions.retrieve(existing) : await provider.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    line_items: [{
      quantity: 1,
      price_data: {
        currency: attempt.currency.toLowerCase(),
        unit_amount: attempt.totalMinor,
        product_data: {
          name: `${request.tenant.name} order`,
          description: `${summary.items.reduce((sum, item) => sum + item.quantity, 0)} item(s), including shipping and tax`,
        },
      },
    }],
    customer_email: shipping.email,
    client_reference_id: attempt.id,
    metadata: { checkoutId: attempt.id, tenantId: attempt.tenantId },
    success_url: landing,
    cancel_url: landing + "&canceled=1",
    expires_at: Math.floor(attempt.expiresAt.getTime() / 1000),
  }, { idempotencyKey: `smartiva-checkout-${attempt.id}` });
  } catch (error) {
    if (!existing && error.type === "StripeInvalidRequestError") {
      await release(attempt);
    }
    console.error("Stripe Checkout request failed:", error.type, error.code || error.statusCode);
    throw new HttpError(502, "Stripe Checkout could not start. Please try again.");
  }
  if (!existing) {
    await db.checkoutAttempt.updateMany({
      where: { id: attempt.id, status: "CREATING" },
      data: { checkoutSession: session.id, status: "OPEN" },
    });
  }
  const current = await applySession(attempt, session);
  response.json({ ...viewAttempt(current), checkoutUrl: current.status === "OPEN" ? session.url : null });
}

function viewAttempt(attempt) {
  return { id: attempt.id, status: attempt.status, orderId: attempt.orderId,
    totalMinor: attempt.totalMinor, currency: attempt.currency };
}

async function release(attempt) {
  await db.$transaction(async (tx) => {
    const claimed = await tx.checkoutAttempt.updateMany({
      where: { id: attempt.id, status: { in: ["CREATING", "OPEN"] } }, data: { status: "EXPIRED" },
    });
    if (claimed.count !== 1) return;
    for (const item of attempt.snapshot.summary.items.filter(({ stockTracked }) => stockTracked)) {
      await tx.product.updateMany({ where: { id: item.productId, stockQuantity: { not: null } },
        data: { stockQuantity: { increment: item.quantity } } });
    }
  });
}

async function finalize(attempt, session) {
  await db.$transaction(async (tx) => {
    const claimed = await tx.checkoutAttempt.updateMany({
      where: { id: attempt.id, status: { in: ["CREATING", "OPEN"] } },
      data: { status: "PAID", checkoutSession: session.id, paymentIntent: session.payment_intent },
    });
    if (claimed.count !== 1) return;
    const { shipping, summary } = attempt.snapshot;
    const order = await tx.customer_order.create({ data: {
      ...shipping, userId: attempt.userId, status: "pending",
      total: Math.round(attempt.totalMinor / 100), paidTotalMinor: attempt.totalMinor, currency: attempt.currency,
    } });
    await tx.customer_order_product.createMany({ data: summary.items.map((item) => ({
      customerOrderId: order.id, productId: item.productId, titleSnapshot: item.title,
      unitPriceMinor: item.unitPriceMinor, quantity: item.quantity,
    })) });
    if (attempt.userId) {
      await tx.notification.create({ data: {
        userId: attempt.userId, type: "ORDER_UPDATE", title: "Payment confirmed",
        message: `Order ${order.id.slice(0, 8).toUpperCase()} is paid and being prepared.`,
        metadata: { orderId: order.id },
      } });
    }
    await tx.checkoutAttempt.update({ where: { id: attempt.id }, data: { orderId: order.id } });
  });
}

async function applySession(attempt, session, eventType) {
  if (session.metadata?.checkoutId !== attempt.id || session.metadata?.tenantId !== attempt.tenantId ||
      (attempt.checkoutSession && session.id !== attempt.checkoutSession) ||
      session.amount_total !== attempt.totalMinor || session.currency?.toUpperCase() !== attempt.currency ||
      session.livemode !== (process.env.STRIPE_MODE === "live")) {
    throw new HttpError(409, "Stripe payment does not match this checkout.");
  }
  if (session.status === "complete" && session.payment_status === "paid") await finalize(attempt, session);
  if (session.status === "expired" || eventType === "checkout.session.async_payment_failed" && session.payment_status === "unpaid") await release(attempt);
  return db.checkoutAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
}

async function status(request, response) {
  let attempt = await db.checkoutAttempt.findUnique({ where: { id: request.params.id } });
  requireCheckoutAccess(attempt, request);
  let checkoutUrl;
  if (attempt.checkoutSession && !terminal.has(attempt.status)) {
    const session = await stripe().checkout.sessions.retrieve(attempt.checkoutSession);
    attempt = await applySession(attempt, session);
    if (attempt.status === "OPEN") checkoutUrl = session.url;
  }
  response.json({ ...viewAttempt(attempt), checkoutUrl });
}

async function cancel(request, response) {
  const attempt = await db.checkoutAttempt.findUnique({ where: { id: request.params.id } });
  requireCheckoutAccess(attempt, request);
  if (terminal.has(attempt.status)) return response.json(viewAttempt(attempt));
  if (!attempt.checkoutSession) throw new HttpError(409, "Checkout is starting. Try again shortly.");
  const provider = stripe();
  let session = await provider.checkout.sessions.retrieve(attempt.checkoutSession);
  if (session.status === "open") {
    try {
      session = await provider.checkout.sessions.expire(session.id);
    } catch {
      session = await provider.checkout.sessions.retrieve(attempt.checkoutSession);
    }
  }
  response.json(viewAttempt(await applySession(attempt, session)));
}

async function webhook(request, response) {
  const provider = stripe();
  let event;
  try {
    event = provider.webhooks.constructEvent(request.body, request.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw new HttpError(400, "Invalid Stripe signature.");
  }
  if (event.livemode !== (process.env.STRIPE_MODE === "live")) throw new HttpError(400, "Unexpected Stripe mode.");
  if (!["checkout.session.completed", "checkout.session.expired", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed"].includes(event.type)) {
    return response.json({ received: true });
  }
  const session = event.data.object;
  const attempt = await platformDb.checkoutAttempt.findUnique({ where: { id: session.metadata?.checkoutId || "" } });
  if (attempt) await db.withTenant(attempt.tenantId, () => applySession(attempt, session, event.type));
  response.json({ received: true });
}

async function reconcileExpired() {
  const rows = await platformDb.checkoutAttempt.findMany({
    where: { status: { in: ["CREATING", "OPEN"] }, expiresAt: { lt: new Date(Date.now() - 60_000) } },
    take: 30, orderBy: { expiresAt: "asc" },
  });
  for (const attempt of rows) {
    await db.withTenant(attempt.tenantId, async () => {
      if (attempt.checkoutSession) {
        await applySession(attempt, await stripe().checkout.sessions.retrieve(attempt.checkoutSession));
      } else {
        await release(attempt);
      }
    });
  }
}

module.exports = { quote, createSession, status, cancel, webhook, reconcileExpired };
