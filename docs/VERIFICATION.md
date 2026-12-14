# White-label release verification

The checks below ran against the local Docker deployment. The example catalog had 44 items for Smartiva and 40 for Orbit. Test card and order values were sandbox data.

| Test | Observed result |
| --- | --- |
| Browser home pages | Smartiva and Orbit rendered different logos, headings, media, page colors, and search prompts. |
| Responsive web | The storefront fit a 390-pixel viewport without horizontal scrolling. The redesigned catalog and product detail loaded in Chrome. |
| Platform brand edit | Publishing the Grove Green preset and temporary hero copy for Orbit changed Orbit's visible site. Smartiva retained Studio Blue. |
| Custom hostname | A test hostname resolved to Orbit and displayed the same changed palette and brand. After verification the test setting was removed and Orbit Violet was restored. |
| Store administrator | Orbit's admin saw its own branding editor. The platform tenant management endpoint rejected that account. |
| iOS and Android | The actual Flutter client loaded Smartiva, then switched tabs to Orbit's brand profile with its violet palette, logo, and search configuration. The device integration tests passed on iPhone 16 Pro simulator and Pixel 9 Pro XL emulator. |
| Checkout regression | Browser registration and sign-in still worked. A guest completed a Stripe sandbox payment and saw payment confirmation in the redesigned storefront. |

Public screenshots were captured from the tested browser or simulator. Live payments and public VPS DNS/TLS are deployment steps.

## Reproduce

```sh
node --test server/tests/branding.test.cjs
npx tsc --noEmit
docker compose up -d --build
cd mobile
flutter analyze
flutter test
flutter drive --driver test_driver/integration.dart --target integration_test/branding_test.dart -d <device-id>
```

For the browser check, use the platform owner's demo account and edit Orbit's theme at `/admin/tenants`. Verify the homepage under each tenant host. A custom alias must already load the same HTTP entry point through DNS, local resolution, or the reverse proxy. Restore the theme or hostname after the check.
