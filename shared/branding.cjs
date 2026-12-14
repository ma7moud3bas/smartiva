const presets = Object.freeze({
  studio: {
    label: "Studio Blue", primary: "#0B5ED7", accent: "#176DDE", page: "#F4F7FE",
    surface: "#FFFFFF", soft: "#EAF1FF", ink: "#101B30", muted: "#4B5B75", border: "#D9E3F4",
    radius: 15,
  },
  orbit: {
    label: "Orbit Violet", primary: "#5B3BB8", accent: "#7549D7", page: "#F7F4FF",
    surface: "#FFFFFF", soft: "#EFE8FC", ink: "#231735", muted: "#5E4D73", border: "#E4D9F5",
    radius: 20,
  },
  grove: {
    label: "Grove Green", primary: "#137452", accent: "#1C795D", page: "#F2F8F4",
    surface: "#FFFFFF", soft: "#E3F2E8", ink: "#132A21", muted: "#425D50", border: "#D6E7DD",
    radius: 12,
  },
});
const hexColor = /^#[0-9a-f]{6}$/i;
const colorFields = ["accent"];
const copyFields = {
  tagline: 90,
  heroTitle: 100,
  heroDescription: 240,
  searchPlaceholder: 70,
  supportEmail: 120,
};

function mediaPath(value) {
  if (typeof value !== "string" || value.length > 512) return null;
  if (/^\/(?:branding\/)?[\w .%/-]+\.(?:png|webp|jpe?g)$/i.test(value) &&
      !value.includes("//") && !value.includes("..") && !/%(?:2e|2f|5c)/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Optional media can be omitted. */ }
  return null;
}

function luminance(hex) {
  const channels = hex.slice(1).match(/.{2}/g)
    .map((channel) => parseInt(channel, 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function readableOn(color) {
  return luminance(color) > .179 ? "#000000" : "#FFFFFF";
}

function contrast(a, b) {
  const left = luminance(a), right = luminance(b);
  return (Math.max(left, right) + .05) / (Math.min(left, right) + .05);
}

function resolveBrand(tenant) {
  const saved = tenant?.brandProfile || {};
  const scheme = Object.hasOwn(presets, saved.preset) ? saved.preset : "studio";
  const defaults = presets[scheme];
  const primary = hexColor.test(tenant?.themeColor) ? tenant.themeColor : defaults.primary;
  const accent = hexColor.test(saved.accent) ? saved.accent : defaults.accent;
  const name = tenant?.name || "Store";
  const onPrimary = readableOn(primary);
  const textPrimary = contrast(primary, defaults.page) >= 4.5 ? primary : defaults.ink;
  const heroEnd = contrast(accent, onPrimary) >= 4.5 ? accent : primary;
  const { label, ...base } = defaults;
  return {
    preset: scheme, name,
    logo: mediaPath(tenant?.logo),
    heroImage: mediaPath(saved.heroImage),
    tagline: saved.tagline || "",
    heroTitle: saved.heroTitle || "Find your next favorite.",
    heroDescription: saved.heroDescription || "Browse the collection and shop the products that fit your day.",
    searchPlaceholder: saved.searchPlaceholder || "Search products",
    supportEmail: saved.supportEmail || "",
    theme: { ...base, primary, accent, onPrimary, textPrimary, heroEnd },
  };
}

function changeBrand(body, current = {}) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) throw Error("Invalid branding profile.");
  const next = { ...current };
  if (Object.hasOwn(body, "preset")) {
    if (!Object.hasOwn(presets, body.preset)) throw Error("Choose a supported theme preset.");
    next.preset = body.preset;
  }
  for (const key of colorFields) {
    if (!Object.hasOwn(body, key)) continue;
    if (body[key] === "") delete next[key];
    else if (hexColor.test(body[key])) next[key] = body[key];
    else throw Error("Enter colors as six-digit hex values.");
  }
  for (const [key, limit] of Object.entries(copyFields)) {
    if (!Object.hasOwn(body, key)) continue;
    if (typeof body[key] !== "string" || body[key].trim().length > limit) throw Error(`Keep ${key} under ${limit} characters.`);
    next[key] = body[key].trim();
  }
  if (next.supportEmail && !/^[^\s@:]+@[^\s@]+\.[^\s@]+$/.test(next.supportEmail)) throw Error("Enter a valid support email.");
  if (Object.hasOwn(body, "heroImage")) {
    if (body.heroImage && !mediaPath(body.heroImage)) throw Error("Use an HTTPS or storefront image path.");
    next.heroImage = mediaPath(body.heroImage);
  }
  return next;
}

module.exports = { presets, resolveBrand, changeBrand, mediaPath, hexColor };
