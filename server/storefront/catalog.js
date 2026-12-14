const db = require("../utills/db");
const { HttpError, text } = require("./http");

const productFields = {
  id: true, slug: true, title: true, description: true, manufacturer: true, rating: true,
  price: true, mainImage: true, inStock: true, stockQuantity: true,
  category: { select: { id: true, name: true } },
};
function listUrl(image) {
  if (!image) return "/product_placeholder.jpg";
  if (/^api\/storefront\/v1\/assets\/[a-z0-9.-]+$/i.test(image)) return "/" + image;
  return "/" + encodeURIComponent(image);
}
function productView(product) {
  const { mainImage, price, inStock, ...fields } = product;
  return { ...fields, price, priceMinor: price * 100, imageUrl: listUrl(mainImage),
    available: Boolean(inStock) && (fields.stockQuantity === null || fields.stockQuantity > 0) };
}
const sorts = {
  featured: [{ rating: "desc" }, { id: "asc" }],
  priceAsc: [{ price: "asc" }, { id: "asc" }],
  priceDesc: [{ price: "desc" }, { id: "asc" }],
  titleAsc: [{ title: "asc" }, { id: "asc" }],
  titleDesc: [{ title: "desc" }, { id: "asc" }],
};
function integer(value, fallback, min, max) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : fallback;
}

async function products(request, response) {
  const q = text(request.query.q, 120);
  const category = text(request.query.category, 100);
  const stock = request.query.stock;
  const where = {
    ...(q ? { OR: ["title", "description", "manufacturer"].map((field) => ({ [field]: { contains: q } })) } : {}),
    ...(category ? { category: { name: category } } : {}),
    ...(stock === "available" ? { inStock: { gt: 0 } } : stock === "unavailable" ? { inStock: 0 } : {}),
    rating: { gte: integer(request.query.minRating, 0, 0, 5) },
    price: { lte: integer(request.query.maxPrice, 1000000, 0, 1000000) },
  };
  const page = integer(request.query.page, 1, 1, 1000);
  const limit = integer(request.query.limit, 16, 1, 60);
  const [items, total] = await Promise.all([
    db.product.findMany({ where, select: productFields, skip: (page - 1) * limit, take: limit,
      orderBy: Object.hasOwn(sorts, request.query.sort) ? sorts[request.query.sort] : sorts.featured }),
    db.product.count({ where }),
  ]);
  response.json({ items: items.map(productView), page, limit, total });
}

async function product(request, response) {
  const result = await db.product.findFirst({
    where: { slug: request.params.slug },
    select: { ...productFields, images: { select: { image: true }, orderBy: { imageID: "asc" } } },
  });
  if (!result) throw new HttpError(404, "Product not found.");
  const { images, ...fields } = result;
  const view = productView(fields);
  response.json({ ...view, gallery: [...new Set([view.imageUrl, ...images.map(({ image }) => listUrl(image))])] });
}

function words(value) {
  return value.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
}

async function recommendations(request, response) {
  const seeds = [...new Set(text(request.query.seeds, 1000).split(",").filter(Boolean))].slice(0, 5);
  const catalog = await db.product.findMany({ select: productFields, take: 500, orderBy: { id: "asc" } });
  const available = catalog.filter((item) => productView(item).available && !seeds.includes(item.id));
  const examples = seeds.map((id) => catalog.find((item) => item.id === id)).filter(Boolean);
  const tokens = new Map(catalog.map((item) => [item.id, words(
    `${item.title} ${item.title} ${item.category.name} ${item.manufacturer} ${item.description}`,
  )]));
  const occurrences = new Map();
  for (const document of tokens.values()) {
    for (const term of new Set(document)) occurrences.set(term, 1 + (occurrences.get(term) || 0));
  }
  const vectors = new Map();
  for (const [id, document] of tokens) {
    const vector = new Map();
    for (const term of document) vector.set(term, (vector.get(term) || 0) + 1);
    for (const [term, count] of vector) {
      vector.set(term, (1 + Math.log(count)) * (1 + Math.log((1 + catalog.length) / (1 + occurrences.get(term)))));
    }
    vectors.set(id, { vector, norm: Math.hypot(...vector.values()) || 1 });
  }

  function score(item, seed) {
    const a = vectors.get(item.id);
    const b = vectors.get(seed.id);
    let dot = 0;
    for (const [term, weight] of a.vector) dot += weight * (b.vector.get(term) || 0);
    const similarity = dot / (a.norm * b.norm);
    const priceProximity = Math.min(item.price, seed.price) / (Math.max(item.price, seed.price) || 1);
    return 0.58 * similarity + 0.32 * Number(item.category.id === seed.category.id) + 0.10 * priceProximity;
  }
  const ranked = available.map((item) => ({
    item, rank: examples.length ? Math.max(...examples.map((seed) => score(item, seed))) : item.rating,
  })).sort((a, b) => b.rank - a.rank || b.item.rating - a.item.rating || a.item.title.localeCompare(b.item.title) ||
    a.item.id.localeCompare(b.item.id));
  response.json({ items: ranked.slice(0, 6).map(({ item }) => productView(item)),
    reason: examples.length ? "Similar to recently viewed products" : "Featured in this store" });
}

module.exports = { products, product, productView, productFields, recommendations, integer };
