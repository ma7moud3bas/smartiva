const { changeBrand, mediaPath, hexColor, presets } = require("../../shared/branding.cjs");
const { HttpError, text } = require("./http");

function brandChanges(input, current) {
  const body = input || {};
  let profile;
  try {
    profile = body.brand === undefined ? current?.brandProfile : changeBrand(body.brand, current?.brandProfile);
  } catch (error) {
    throw new HttpError(400, error.message);
  }
  const name = body.name === undefined ? current?.name : text(body.name, 100);
  const themeColor = body.themeColor === undefined
    ? current?.themeColor || presets[profile?.preset || "studio"].primary
    : body.themeColor;
  const logo = body.logo === undefined ? current?.logo : mediaPath(body.logo);
  if (!name || typeof themeColor !== "string" || !hexColor.test(themeColor)) {
    throw new HttpError(400, "Enter a store name and a six-digit primary color.");
  }
  if (body.logo && !logo) throw new HttpError(400, "Use an HTTPS or storefront logo path.");
  return {
    name, themeColor,
    ...(logo !== undefined ? { logo } : {}),
    ...(profile ? { brandProfile: profile } : {}),
  };
}

module.exports = { brandChanges };
