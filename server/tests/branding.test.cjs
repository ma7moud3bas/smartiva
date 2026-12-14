const test = require("node:test");
const assert = require("node:assert/strict");
const { presets, mediaPath, resolveBrand, changeBrand } = require("../../shared/branding.cjs");

test("different tenants get different branding while legacy colors survive", () => {
  const blue = resolveBrand({ name: "Smartiva", themeColor: "#0B5ED7" });
  const purple = resolveBrand({
    name: "Orbit", themeColor: "#5B3BB8", logo: "/branding/orbit.png",
    brandProfile: { preset: "orbit", heroTitle: "Find your frequency." },
  });
  assert.equal(blue.theme.primary, "#0B5ED7");
  assert.equal(purple.theme.page, presets.orbit.page);
  assert.notEqual(blue.theme.page, purple.theme.page);
  assert.equal(purple.heroTitle, "Find your frequency.");
});

test("foregrounds meet contrast requirements for a light custom primary", () => {
  const brand = resolveBrand({ themeColor: "#FFFFFF", brandProfile: { accent: "#000000", preset: "grove" } });
  assert.equal(brand.theme.onPrimary, "#000000");
  assert.equal(brand.theme.textPrimary, presets.grove.ink);
  assert.equal(brand.theme.heroEnd, "#FFFFFF");
});

test("reject unsafe media and invalid branding while preserving unsupplied fields", () => {
  for (const value of ["javascript:alert(1)", "//bad.example/photo.png", "/branding/../photo.png", "/%2e%2e/photo.png"]) {
    assert.equal(mediaPath(value), null);
  }
  assert.equal(mediaPath("/branding/orbit.png"), "/branding/orbit.png");
  assert.equal(mediaPath("https://example.com/logo.png"), "https://example.com/logo.png");
  assert.throws(() => changeBrand({ preset: "__proto__" }));
  assert.throws(() => changeBrand({ accent: "';color:red" }));
  assert.throws(() => changeBrand({ supportEmail: "invalid" }));
  assert.deepEqual(changeBrand({ heroTitle: "  Hello  " }, { preset: "orbit" }), { preset: "orbit", heroTitle: "Hello" });
});
