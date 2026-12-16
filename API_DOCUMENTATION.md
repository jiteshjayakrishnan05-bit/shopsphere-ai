# ShopSphere AI: API and Data Documentation

## 1. External API: DummyJSON

Base address `https://dummyjson.com` (configurable with `NEXT_PUBLIC_API_BASE_URL`). It is free, public and needs no key. All requests are `GET`, made from the browser.

| Endpoint | Used for | Notes |
| --- | --- | --- |
| `/products?limit=&skip=&sortBy=&order=` | Product lists | `limit=0` returns the whole catalogue (the catalogue pages, assistant and recommendations use this); `limit=8&sortBy=rating&order=desc` feeds "Top-rated products" |
| `/products/{id}` | Product page, cart and wishlist checks, compare | A 404 means the product no longer exists |
| `/products/search?q=` | Search results and live suggestions (`limit=5`) | Empty queries are never sent |
| `/products/category/{slug}` | Category pages | |
| `/products/categories` | Navigation, filters, admin | |

**Not used on purpose:** `/users`, `/auth` and `/carts`. Authentication is a local mock (see below) and the cart is local state, as the PRD directs for the cart. DummyJSON's own write endpoints only simulate writes and persist nothing, so every write in this project is local.

### Normalised product model
`services/api/normalize-product.js` converts a raw DummyJSON product into the model the whole app uses:

```
{ id, title, description, category, brand, price, originalPrice, discountPercentage,
  rating, stock, inStock, tags[], thumbnail, images[], sku, createdAt, raw }
```

- `price` is in **demo INR**: `round(USD price x 84)`. The rate lives in one constant (`USD_TO_INR_RATE` in `lib/constants.js`) and all conversion goes through `toInr()`. It is a fixed demo rate, not a live exchange rate.
- `originalPrice` is derived from `discountPercentage`. `inStock` is `stock > 0`.
- `raw` keeps the original fields for specifications (weight, dimensions, warranty, shipping, returns, reviews).
- A malformed response (missing id or title, no `products` array) raises `ApiError` of kind `parse` instead of reaching the UI.

## 2. API client (`services/api/api-client.js`)

| Feature | Behaviour |
| --- | --- |
| Query parameters | Built with `URLSearchParams`; empty values are skipped |
| Timeout | 10 seconds, reported as a `timeout` error |
| Cancellation | TanStack Query's abort signal is forwarded, so superseded searches are cancelled and reported as `aborted` |
| Errors | `ApiError { message, status, kind }` with kinds `network`, `timeout`, `http`, `parse`, `aborted`. Messages are user-safe, for example "Network error. Check your connection and try again." |
| Retry | `shouldRetry`: two retries for network, timeout and 5xx errors; none for 4xx or cancellations |
| Loading states | Provided by TanStack Query to every consumer |

## 3. Local layer on top of the API

### Admin overlay (`services/api/admin-overlay.js`)
Applied after normalisation inside `product-api`:
- **Edits** to price, discount, stock, title, description and brand replace the API values; derived fields (original price, in-stock) are recalculated.
- **Archived** products disappear from the storefront but stay in the admin list; **deleted** ones disappear everywhere. Both become "not found" on their product page, and "no longer available" in carts.
- **Created** products are served locally, with ids from 100001 up, and never trigger a network request.
- **Custom categories** have no API counterpart, so category pages for them make no request.
- A product referenced by an order can never be deleted. This is enforced in the store, not only in the UI.

### Authentication (local mock)
There is no authentication request. `services/api/auth-api.js` checks credentials against `data/demo-users.json` plus accounts registered in this browser, and returns a **token-like session object** (`{ token, expiresAt, user }`, valid for 2 hours), so a real auth provider could replace it without changing callers. Passwords are stored only as SHA-256 hashes (salted with the email). This is demo-grade and not production security. Self-registration can only create customers.

## 4. Local fixtures (`src/data/`)

| File | Contents | Origin |
| --- | --- | --- |
| `demo-users.json` | One customer and one administrator, with password hashes | Written for this project; credentials are in the README |
| `orders.json` | Six demo orders for the demo customer, one per tracking stage | Written for this project; prices follow the app's own pricing rules |
| `reviews.json` | 14 demo reviews and mock purchase records | Written for this project; not real customers |
| `recommendations.json` | Category momentum and category "bought together" associations | Mock data, documented in the file |
| `analytics.json` | A seeded visitor count and per-strategy recommendation stats | Simulated; the dashboard can hide it |
| `variants.json` | Size and colour options for some categories, and the availability rule | Demo data: DummyJSON has none |

There is no `user-preferences.json`: preferences are derived live from real activity, so explanations always reflect actual state.

## 5. Mocked and simulated functionality

| Area | Simulation |
| --- | --- |
| Payment | Test mode only. Cards are scenarios ("ending 4242 approves", "ending 0002 declines"); UPI accepts `...@test` handles; cash on delivery stays pending until delivery. No real payment data is requested, stored or sent |
| Delivery estimate and order tracking | Computed locally and labelled as simulated; no courier is involved |
| Trending and popularity | Deterministic values derived from the product id plus category momentum, so they are stable, never random |
| Revenue and conversion in the admin dashboard | Computed from demo orders and a seeded visitor count, labelled "Simulated" |
| Assistant | Rule-based intent recognition, not a language model |

## 6. Limitations of simulated writes

- Every write lives in this browser's `localStorage` (or `sessionStorage` for the chat). It is per device and per browser profile, and clearing site data resets it.
- Two different browsers or devices never share orders, reviews or admin changes.
- Local storage is not secure storage: anyone with access to the browser can read or change it. That is acceptable for a demonstration and is why the app stores no real personal or financial data.
- DummyJSON data itself cannot change, so "deleting" or "editing" an imported product is an overlay, and reverting it means clearing the local admin data.
- Because there is no server, route guards and the administrator role only control the interface.

## 7. The browser tests' mock API
The Playwright suite replaces DummyJSON with a deterministic local mock (`tests/e2e/fixtures/catalogue.js`, 60 products in 10 categories) by intercepting requests, so the journeys need no internet. `tests/unit/e2e-fixtures.test.js` proves the mock is valid for the app's own normaliser and that the figures each journey relies on are true.
