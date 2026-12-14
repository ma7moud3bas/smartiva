# Smartiva

Smartiva is an electronics storefront based on Singitronic. It includes a Next.js storefront and admin dashboard, a Flutter customer app, and an Express API. Independent stores share one MySQL database. Stripe Checkout takes card payments in the configured Stripe environment.

## Start the local demo

Copy `.env.example` to `.env` if there is no local configuration. The file is ignored by Git. Leave `SMARTIVA_DEMO=1` to load 84 sample products across two stores, with separate accounts, sample orders, wishlists, and notifications.

```sh
docker compose up -d --build
docker compose ps
docker compose logs migrate
```

- Smartiva opens at [localhost:3100](http://localhost:3100).
- Orbit Electronics opens at [orbit.localhost:3100](http://orbit.localhost:3100) in Chrome. [orbit.lvh.me:3100](http://orbit.lvh.me:3100) is another local hostname.
- The dashboard is at `/admin` under each store. The platform owner manages stores at `/admin/tenants` on Smartiva.

| Role | Demo sign-in | Store |
| --- | --- | --- |
| Customer | `shopper@smartiva.demo` | Both stores, separate accounts |
| Store administrator | `admin@smartiva.demo` | Both stores, separate accounts |
| Platform owner | `owner@smartiva.demo` | Smartiva |

All three roles use `SmartivaDemo123!` in the demo. The seed can be run again without duplicating records. Docker persists database data and uploaded assets in volumes. The sample product photographs are bundled upstream store images and illustrate the catalog. [Singitronic repository](https://github.com/Kuzma02/Electronics-eCommerce-Shop-With-Admin-Dashboard-NextJS-NodeJS)

## Run Flutter

Use Flutter 3.32.5 or newer within the version range in `mobile/pubspec.yaml`. Start the Docker stack first, then open an iOS simulator or Android emulator.

```sh
cd mobile
flutter pub get
flutter devices
flutter run -d <device-id>
```

Flutter defaults to `http://127.0.0.1:3100` on iOS Simulator and `http://10.0.2.2:3100` on the Android Emulator. To use another address, run `flutter run -d <device-id> --dart-define=API_URL=https://store.example.com`. A physical device can use a development machine's LAN address if the Docker web port is reachable and the phone is on the same network. Use `SMARTIVA_BIND=0.0.0.0` only when LAN access is needed. Release apps should use the VPS HTTPS origin.

The hamburger menu switches demo stores and accepts the slug of another provisioned store. Set `--dart-define=STORE_SLUG=orbit` to choose the initial store in a fresh installation. Each store keeps its own cart and recent product history. Profile provides sign-in, account details, wishlist, order history, and notifications. On the cart or checkout screen, guests can pay or sign in first. After Stripe opens in the system browser, return to the app to see the payment outcome.

## Configure Stripe test payments

Use any Stripe sandbox account with Checkout enabled. An unclaimed temporary sandbox expires on the date set by Stripe. Claim it or provision another sandbox before that date if you need it again. Start the Stripe CLI with the same sandbox account used for the server key.

```sh
stripe login
stripe listen --events checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed \
  --forward-to http://127.0.0.1:3100/api/payments/webhook
```

Set `STRIPE_MODE=test`, the sandbox secret key as `STRIPE_SECRET_KEY`, and the signing secret printed by the CLI as `STRIPE_WEBHOOK_SECRET` in the ignored `.env` file. Restart the API with `docker compose up -d api` after changing these values. Keep the listener running during the local demo. Use Stripe's test values for the [successful and declined card scenarios](https://docs.stripe.com/testing).

The server quotes checkout using whole cents and checks stock before opening hosted Checkout. Card details are entered on Stripe. A signed Stripe event or a server-side lookup of the same paid session finalizes the order transaction. One recorded payment creates one order. The demo uses USD, $5 shipping, 20% illustrative tax, and a `SMART10` coupon in the primary store.

## Presentation walkthrough

1. In Flutter, browse a category, use search and filters, open a product, and show Similar products. Browse several products and return to Home to see recommendations based on recently viewed items.
2. Sign in as the demo shopper, save an item to the wishlist, add it to the cart, and apply `SMART10` on Smartiva. Complete the Stripe test payment and open the order in Profile → Order history.
3. Open the same store's web admin and find the paid order. Update its status and refresh the customer notifications. Switch to Orbit to show different branding and catalog data. The Smartiva order only appears in its own tenant.
4. Sign in as platform owner to show store provisioning, branding, and suspension. Reactivate any store suspended during the demo.

## Project structure

| Path | Responsibility |
| --- | --- |
| `app/` and `components/` | Next.js storefront, account pages, dashboard, and API gateway |
| `server/storefront/` | Tenant resolution, mobile auth, catalog, customer account, recommendations, and Stripe |
| `server/controllers/` | Legacy shop administration endpoints using the request's scoped Prisma client |
| `shared/tenant-db.cjs` | Tenant filter and write enforcement. Composite foreign keys enforce ownership across relations |
| `prisma/` | Canonical schema and migration history |
| `mobile/` | Flutter customer app, in-app inbox, browser-based Checkout and native verification harness |
| `docs/` | Deployment and upgrade details, plus the original upstream notes |

## Deploy to a VPS

Verify the local acceptance checks before enabling live payments. The [deployment runbook](docs/DEPLOYMENT.md) covers Compose, tenant domains, backups, Stripe environment changes, and the Flutter release URL. The platform uses a single merchant Stripe account. Separate store payouts require a Stripe Connect integration.

## Credits

Smartiva extends the MIT-licensed Singitronic project by Aleksandar Kuzmanović and contributors. The [original project documentation](docs/UPSTREAM.md) describes that baseline. The mobile layout follows the Smartiva design screens supplied in the graduation project report.
