# Tenant branding and implementation

## Tenant boundaries

The platform uses one MySQL database with a common schema. Requests on the website resolve tenant identity from the hostname. The Flutter app sends the selected slug to its storefront API. The server resolves an active tenant before accessing catalog, checkout, account, or administration data. A tenant can use its platform subdomain or a unique, exact custom hostname registered by the platform owner. Platform-domain names stay reserved for slug routing. Sessions and tokens carry tenant identity. Scoped Prisma queries and composite database relationships protect store-owned records.

`Tenant` has a stable slug, name, primary color, logo, active state, and optional JSON branding profile and custom hostname. The profile stores a preset, accent color, tagline, hero heading, hero description, hero image, search placeholder, and support email. The migration adds these fields to installed databases. Existing stores with no profile get a neutral default using their saved primary color. Demo seeding fills Smartiva and Orbit profiles only when missing.

## Theme contract

`GET /api/storefront/v1/config` returns public store branding such as:

```json
{
  "slug": "orbit",
  "name": "Orbit Electronics",
  "currency": "USD",
  "brand": {
    "preset": "orbit",
    "logo": "/branding/orbit.png",
    "tagline": "Sound, gear and accessories",
    "heroTitle": "Find your frequency.",
    "searchPlaceholder": "Search audio, cameras and more",
    "theme": {
      "primary": "#5B3BB8",
      "page": "#F7F4FF",
      "surface": "#FFFFFF",
      "radius": 20
    }
  }
}
```

The full theme also supplies accent, contrast-safe primary text and call-to-action foreground, hero gradient end, secondary surfaces, text, border, and muted text. Next.js maps the tokens to CSS variables per request. Flutter maps them to its app bar, typography colors, navigation, fields, cards, and checkout surfaces. The preset controls the overall palette and corner treatment, with per-store primary and accent overrides. The editor previews the brand and the two example clients use different palettes and product imagery.

| Preset | Primary | Background | Suggested example |
| --- | --- | --- | --- |
| Studio Blue | `#0B5ED7` | `#F4F7FE` | Smartiva |
| Orbit Violet | `#5B3BB8` | `#F7F4FF` | Orbit Electronics |
| Grove Green | `#137452` | `#F2F8F4` | Alternative preset |

`GET/PATCH /api/branding` is limited to the current store's administrator. It takes store name, primary color, logo, and a `brand` profile. The server derives the store from the authenticated request. `POST /api/platform/tenants` and `PATCH /api/platform/tenants/{slug}` let the platform owner provision or update a named store and set its custom hostname. Publish DNS and TLS for that hostname before sending public traffic to it. Profile validation also runs on these routes.

The site's title and favicon follow the resolved tenant. Checkout names the purchase using the store identity. Stripe's merchant name, logo, and settlement configuration are managed in Stripe for the merchant account.

## Dedicated mobile builds

Run a dedicated bundle with `STORE_SLUG` and `STORE_LOCK` Dart definitions, alongside an explicit `API_URL`. An unlocked build lets customers select a store. On Android, set `STORE_APP_NAME` and, for distribution, an appropriate `STORE_APP_ID` in the build environment. On iOS, add an ignored `mobile/ios/Flutter/Brand.local.xcconfig` with `STORE_APP_NAME = Orbit Electronics` or set that Xcode build setting. The embedded default launcher uses a neutral storefront mark. For a separate app-store listing, supply the intended launcher icons, package identity, signing, and app links in that target. OS-level app labels and icons are installed with the binary and do not change when the user switches stores in one running app.

## Verification

- The two demo storefronts use different home copy, logos, themes, and search text.
- Host resolution uses a platform slug lookup first and a unique custom hostname lookup second. Invalid hostnames and suspended tenants receive the unavailable store state.
- Store administrators edit their own appearance. The platform owner can preview and publish branding for any store.
- Test code covers profile validation, palette fallback, readable foreground selection, and mobile store switching.
- The final screen captures in [screenshots](screenshots/) were created against the local demo stack.

The [deployment runbook](DEPLOYMENT.md) covers migration, hostnames, HTTPS, Stripe, and persistent storage.
