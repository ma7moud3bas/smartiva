# Smartiva deployment and operations

## Shared database and request routing

```mermaid
flowchart LR
    B[Storefront and Admin]
    F[Flutter]
    N[Next.js web and API gateway]
    A[Express storefront and admin API]
    M[(Shared MySQL)]
    S[Stripe Checkout]
    B --> N
    F --> N
    N --> A
    A --> M
    N --> M
    F --> S
    B --> S
    A --> S
    S --> N
```

Web hostnames map to store slugs. The Flutter storefront uses `X-Tenant-ID`. The API resolves an active tenant before invoking controllers, and mobile tokens and web sessions bind the actor to that tenant. The gateway authenticates browser sessions and forwards the actor over the private Docker network. Customer requests under `/api/storefront/v1/me` derive ownership from the resolved identity. Stripe webhooks authenticate through their signing secret and match an existing checkout record before entering that record's tenant scope.

MySQL holds one shared schema. Store-owned tables carry a tenant ID. Per-store unique indexes allow the same product slug or customer email across tenants. Composite foreign keys protect store relationships. Store admins use their web host. Provisioning and suspension are restricted to a platform owner. Recommendations rank local product metadata with TF-IDF cosine similarity, a category signal and price proximity. Browsing history for that feature stays on the device or browser and includes recent product IDs only.

## First production deployment

1. Choose the base storefront domain and tenant subdomains. Point DNS to the VPS. Provision an HTTPS reverse proxy and forward the original `Host` header to the loopback web service on port 3100. Configure it to overwrite untrusted forwarding headers. Only the web service needs public access. Keep MySQL and Express on the Docker network.
2. Set `TENANT_BASE_DOMAIN` to the bare production domain, `NEXTAUTH_URL` to the canonical HTTPS Smartiva origin, `SMARTIVA_DEV_HTTP=0`, and `SMARTIVA_DEMO=0`. Set independent secrets for `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `NEXTAUTH_SECRET`, `API_INTERNAL_SECRET` and `MOBILE_AUTH_SECRET`. Create the production secrets in the deployment environment or an ignored server-side file. Use a URL-safe database password for the Compose database URL. The MySQL bootstrap variables apply when initializing a new volume.
3. Decide the merchant's production tax and shipping model. Configure `CHECKOUT_TAX_BPS` and `CHECKOUT_SHIPPING_MINOR` only when flat rates match the intended policy. The supplied values are for the demo. A jurisdiction-dependent calculation requires its own production tax integration.
4. Publish the Stripe webhook at `https://<base-domain>/api/payments/webhook`. Subscribe to `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`. Point it to the corresponding Stripe environment. Set `STRIPE_MODE=live`, `STRIPE_SECRET_KEY`, and the live endpoint's `STRIPE_WEBHOOK_SECRET` together when switching to live. Keep this switch separate from local verification. [Stripe webhook configuration](https://docs.stripe.com/webhooks)
5. Run `docker compose up -d --build` on the server and check `docker compose logs migrate` and service health. Provision the initial owner using the command below. Sign in and create other stores, setting their hostname prefix to the slug. Confirm each tenant's catalog and authentication. For a custom hostname, add it in platform administration, its DNS record, its HTTPS certificate, and the reverse proxy host configuration. Forward that hostname unchanged to Next.js. Separate hostnames use separate browser sessions. Configure Flutter to use the production HTTPS URL and rebuild the release application.
6. Back up the MySQL and upload volumes and restore into a separate instance as a rehearsal. Retain the migration history and do not delete a volume as an upgrade procedure. Review locally seeded demo fixtures before moving any database to a public server.

### Provision the first platform owner

Set the two environment variables in your terminal without placing a password on the command line, then run the in-container provisioning script.

```sh
docker compose exec -e SMARTIVA_OWNER_EMAIL -e SMARTIVA_OWNER_PASSWORD api node scripts/provision-owner.js
```

The owner account is provisioned in Smartiva and manages the other tenants there. Choose an email that does not already exist in the primary store.

## Upgrading an earlier single-store database

1. Take a backup and rehearse on a copy. Compare the recorded Prisma migration history and actual schema. The reconciliation migration covers databases with the 13 legacy migrations and none of the later manual schema additions. For a database previously synchronized with `prisma db push`, compare the actual schema against the reconciliation migration before marking any migration applied. Partial or custom schema changes require a reviewed reconciliation.
2. Check for dangling legacy `Image.productID` values before adding the new foreign key. Link or archive orphaned image rows with the store owner's approval. The migration retains one historical wishlist record per account/product pair and backfills existing data to Smartiva. Existing orders without stored account ownership remain in the admin dashboard.
3. Run the migrations, check row counts, and test logins, the catalog, existing admin orders and images before going live. Restore the snapshot if the rehearsal produces an unexpected result.

## Branding rollout

Publish each domain as a tenant slug under `TENANT_BASE_DOMAIN` or set an exact custom hostname as platform owner. The custom domain still needs DNS, HTTPS, and proxy configuration. Verify its name, logo, palette, favicon, search text, and hero on the tenant host. Update store appearance in the store branding editor, and reopen the mobile client to reload it. Dedicated app builds use the API URL, tenant slug, and optional lock documented in [tenant branding](BRANDING.md). Stripe branding uses the merchant account settings in addition to the tenant name supplied with each payment session.

## Local API reference

All customer paths below begin with `/api/storefront/v1`. Catalog requests may be anonymous. Authenticated mobile requests use the active store and a bearer access token. Keep refresh tokens on device in secure storage. The web uses tenant-bound NextAuth credentials sessions.

| Endpoint | Purpose |
| --- | --- |
| `GET /config`, `/categories`, `/products`, `/products/{slug}` | Store branding, category list, filtered product grid and product detail |
| `GET /recommendations?seeds=id1,id2` | Tenant-local in-stock recommendations, with featured results for a first visit |
| `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | Customer registration and mobile session lifecycle |
| `GET/PATCH /me` | Own profile |
| `GET /me/wishlist`, `PUT/DELETE /me/wishlist/{id}` | Own saved products |
| `GET /me/orders`, `/me/orders/{id}` | Own order history and detail |
| `GET /me/notifications`, `PATCH/DELETE /me/notifications/{id}` | Own notification inbox and individual actions |
| `POST /me/notification-actions/read`, `/delete` | Own bulk inbox actions |
| `POST /checkout/quote`, `POST /checkout/sessions` | Calculate server totals, reserve stock and obtain the Stripe URL |
| `GET /checkout/sessions/{id}`, `POST /checkout/sessions/{id}/cancel` | Check or cancel the checkout using its recovery key |

Order payment state and fulfillment state have different lifecycles. The server confirms payment before creating the order, and the store admin sets fulfillment status afterward.
