# Smartiva

Smartiva is a white-label electronics commerce platform. A Flutter customer app and a Next.js storefront use the same Express API and shared MySQL database. Each tenant publishes its own storefront appearance, catalog, and checkout while keeping its customers, orders, and administrative access separate.

## Graduation project team

- Abdallah Mohammad Saad
- Mahmoud Mohammad Abbas
- El-sayed Abdelfattah Mohammad
- Abdelrahman Essam Abdo
- Mostafa Ahmed Gamal

The team's Smartiva work includes shared-database tenancy, tenant branding and management, the Flutter shopping app, the web storefront redesign, product recommendations, the Stripe checkout flow, and the Docker demo environment.

## Storefronts

| Smartiva · Studio Blue | Orbit Electronics · Orbit Violet |
| --- | --- |
| ![Smartiva web storefront](docs/screenshots/web-smartiva.png) | ![Orbit Electronics web storefront](docs/screenshots/web-orbit.png) |
| <img src="docs/screenshots/mobile-smartiva.png" width="220" alt="Smartiva Flutter storefront"> | <img src="docs/screenshots/mobile-orbit.png" width="220" alt="Orbit Electronics Flutter storefront"> |

See the [narrow web layout](docs/screenshots/web-small.png), [catalog](docs/screenshots/web-catalog.png), [product page](docs/screenshots/web-product.png), and [branding editor](docs/screenshots/web-brand-editor.png).

## Start the local demo

Copy `.env.example` to the Git-ignored `.env`. Set `SMARTIVA_DEMO=1` to seed 84 products, sample orders, and accounts across two stores.

```sh
docker compose up -d --build
docker compose ps
docker compose logs migrate
```

- Open [Smartiva](http://localhost:3100) and [Orbit Electronics](http://orbit.localhost:3100) in Chrome. [Orbit on lvh.me](http://orbit.lvh.me:3100) is another local hostname.
- Visit `/admin` on the corresponding tenant host for the tenant dashboard.
- Visit [platform administration](http://localhost:3100/admin/tenants) as platform owner to provision, brand, suspend, or reactivate stores.

| Role | Demo email | Where to sign in |
| --- | --- | --- |
| Customer | `shopper@smartiva.demo` | Both stores, with separate accounts |
| Store administrator | `admin@smartiva.demo` | The store being managed |
| Platform owner | `owner@smartiva.demo` | Smartiva |

The demo password is `SmartivaDemo123!`. Rerunning the seed preserves existing records and brand changes. Docker volumes retain MySQL data and uploaded assets.

## Demo flow

1. Open Smartiva and Orbit to compare the home, catalog, and color palettes. In Flutter, use **Switch store** to change between them, or **Open another store** to enter a provisioned slug.
2. Browse, search, and filter the catalog. Open a product for similar items, then return to Home to see recommendations based on recent views.
3. Add an item to the cart. Sign in to link the order to your account or continue as a guest. Apply `SMART10` on Smartiva and pay with a Stripe test card.
4. Open the customer order history. Sign in as the store admin to view and update the order, then check the status and notification in the customer app.
5. Open **Store branding** in the tenant admin dashboard. Change a preset or edit some copy, save, and reopen that tenant in Flutter. The other tenant keeps its own branding.

## Customize a store

The web-based editor at `/admin/branding` can change the store name, raster logo, theme preset, primary/accent colors, tagline, hero heading/description/image, search placeholder, and support email. The platform owner can also edit these settings and register a custom hostname from the tenant list. Current presets are **Studio Blue**, **Orbit Violet**, and **Grove Green**.

Use HTTPS or a packaged raster image path for logos and hero images, such as `/branding/orbit.png`. Use PNG, JPEG, or WebP for compatibility with both clients. Branding is served with the tenant configuration and applies on the next load. Switch away and back or restart the mobile app to reload settings during a demo. Browser pages use the tenant host, and Flutter uses the selected slug. See [tenant branding and architecture](docs/BRANDING.md) for the data contract, access rules, and verification.

## Run Flutter

Use Flutter 3.32.5 or a compatible newer release and start Docker first.

```sh
cd mobile
flutter pub get
flutter devices
flutter run -d <device-id>
```

The defaults are `http://127.0.0.1:3100` on iOS Simulator and `http://10.0.2.2:3100` on Android Emulator. Set `--dart-define=API_URL=https://store.example.com` for a deployed host or a device reachable over the LAN. List a particular brand first with `--dart-define=STORE_SLUG=orbit`. Add `--dart-define=STORE_LOCK=true` for a dedicated client, which fixes the tenant and hides the store switcher. The initial tenant setting of an unlocked build applies to a fresh install.

Example dedicated Android client:

```sh
STORE_APP_NAME="Orbit Electronics" flutter build apk --debug \
  --dart-define=API_URL=http://10.0.2.2:3100 \
  --dart-define=STORE_SLUG=orbit --dart-define=STORE_LOCK=true
```

Native launcher names and icons are set at build time. The store profile controls the branding inside the app. [See the native build options](docs/BRANDING.md#dedicated-mobile-builds).

## Stripe sandbox

Configure `STRIPE_MODE=test` and the sandbox `STRIPE_SECRET_KEY` in the ignored deployment environment. Keep Stripe CLI running and set the webhook signing secret it prints as `STRIPE_WEBHOOK_SECRET`.

```sh
stripe login
stripe listen --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed \
  --forward-to http://127.0.0.1:3100/api/payments/webhook
docker compose up -d api
```

Use [Stripe test cards](https://docs.stripe.com/testing). The API calculates totals and reserves available stock, then opens hosted Checkout. A verified matching payment finalizes one order, and Stripe keeps the card details. The demo uses USD, a $5 shipping charge, illustrative 20% tax, and the Smartiva coupon. Stock, price, shipping, and tax are calculated in the API.

## Engineering and operations

- [Branding architecture](docs/BRANDING.md)
- [Browser, device, and checkout verification](docs/VERIFICATION.md)
- [VPS deployment, migration, backups, and live Stripe setup](docs/DEPLOYMENT.md)
- [License](LICENSE)

```sh
node --test server/tests/branding.test.cjs
npx tsc --noEmit
cd mobile && flutter analyze && flutter test
```
