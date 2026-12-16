# ShopSphere AI: Architecture

A frontend-only e-commerce application built with **Next.js (App Router)**, **React**, **JavaScript/JSX**, **Tailwind CSS**, **TanStack Query** and **Zustand**. There is no backend and no database: product data comes from the public DummyJSON API, and everything else (cart, orders, reviews, admin changes) lives in the browser.

## 1. Folder structure

```
src/
  app/            Routes (App Router). Thin pages that render a feature component.
  components/     Reusable UI with no business logic
    common/         form-field, quantity-selector, product-image, route-guard, auth-card
    feedback/       skeleton, error-state
    layout/         site-header, site-footer
    navigation/     dropdown, mobile-menu, search-box
    products/       product-card, quick-view
  features/       One folder per business area: its components and its pure logic
    account  admin  ai-assistant  auth  cart  checkout  compare
    orders  products  recommendations  reviews  search  wishlist
  hooks/          Shared hooks (auth, products, hydration, debounce, recommendations, admin data)
  lib/            Constants, formatters, validators, query keys, small pure helpers
  providers/      QueryProvider, StoreHydrator, AppProviders
  services/       Everything that is not UI
    api/            api-client, normalize-product, product-api, category-api, auth-api, admin-overlay
    recommendation/ scoring, signals, engine, provider, service, strategies
    assistant/      category-lexicon, intent-parser, conversation-service, assistant-service
  store/          Zustand stores (one file per concern)
  data/           Local fixtures (demo users, orders, reviews, recommendations, analytics, variants)
tests/
  unit/  components/  a11y/  e2e/ (+ e2e/fixtures)
```

`components/ui/` and `utils/` exist as folders from the PRD's structure but are intentionally empty: shared UI primitives live in `components/common`, and small helpers in `lib`. Feature code sits next to the feature it serves, so changing or removing a feature touches one folder.

**Rules the code follows**
- No API fetching inside presentational components. Components call hooks, hooks call services.
- No scoring or filtering logic inside React components. It lives in pure functions that are unit-tested.
- Business constants (shipping fee, tax rate, scoring weights, currency rate) each live in exactly one file.

## 2. Next.js App Router usage

| Concern | How it is used |
| --- | --- |
| Routes | 27 routes under `src/app`: storefront, account, checkout, orders, and a nested `/admin` area with its own `layout.js`. |
| Dynamic routes | `/products/[id]`, `/categories/[category]`, `/orders/[id]`, `/admin/orders/[id]`, `/admin/products/[id]`. They read `params` asynchronously, as Next.js 16 requires. |
| Server vs client | Pages are thin server components. Everything that reads stores, the URL or the DOM is a client component (`"use client"`) inside `features/`. |
| Data fetching | Client-side with TanStack Query. DummyJSON is a public API, and the admin's local changes must be layered on in the browser, so there is no server data layer. |
| Layouts | Root layout: skip link, providers, header, footer, compare bar, assistant. Admin layout: guard plus sidebar. |
| Resilience | `not-found.js` (friendly 404), `error.js` (retry boundary), `global-error.js` (last resort). |
| Code splitting | Route-level by default. The assistant panel and Quick View are additionally lazy-loaded with `React.lazy`. |
| Images | `next/image` with the DummyJSON CDN allowed in `next.config.mjs`; a shared `ProductImage` shows a placeholder for missing or broken images. |
| Search params | Catalogue state (filters, sort, page, search query) lives in the URL, so links can be shared and back/forward work. Components using `useSearchParams` sit inside `Suspense` boundaries. |

## 3. State management: the two-store rule

| Concern | Owner |
| --- | --- |
| Product lists, product details, categories, search results, caching, refetching, loading and error states | **TanStack Query** |
| Cart, wishlist, auth session, checkout progress, recently viewed, compare list, orders, addresses, reviews, profile edits, admin changes, assistant chat, analytics | **Zustand** |

Stores hold ids or small snapshots, never copies of the product catalogue. The cart keeps a *snapshot* of each line (title, price, thumbnail, stock) so it can still render if the API fails, and compares it with fresh data to detect price changes, stock changes and removed products.

### Persisted stores (`src/store/`)
All are created by `createPersistedStore`, which wraps Zustand's `persist` with `skipHydration: true`.

| Store | Storage key | Holds |
| --- | --- | --- |
| auth | `shopsphere-auth` | Token-like session object |
| users | `shopsphere-users` | Locally registered accounts (password hashes only) |
| profiles | `shopsphere-profiles` | Profile edits and photo per user |
| cart | `shopsphere-cart` | Lines, saved-for-later, coupon (versioned, with a migration) |
| wishlist | `shopsphere-wishlist` | Product ids |
| checkout | `shopsphere-checkout` | Current step and entered details |
| orders | `shopsphere-orders` | Orders (seeded from `orders.json`) |
| addresses | `shopsphere-addresses` | Saved addresses per user |
| recently viewed | `shopsphere-recently-viewed` | Browsing history, most recent first |
| search history | `shopsphere-search-history` | Recent searches |
| compare | `shopsphere-compare` | 2 to 4 product ids |
| reviews | `shopsphere-reviews` | Reviews and helpfulness votes (seeded from `reviews.json`) |
| admin products | `shopsphere-admin-products` | Edits, created, archived and deleted products, custom categories |
| recommendation analytics | `shopsphere-rec-analytics` | Impressions, clicks, add-to-carts per strategy |
| assistant | `shopsphere-assistant` (**sessionStorage**) | Chat messages and conversation context for the tab session |

### Hydration without mismatches
Server-rendered HTML cannot know what is in `localStorage`. Each persisted store therefore starts from its default state, and `StoreHydrator` rehydrates them all after mount and then sets `data-app-ready` on `<html>`. `useHydrated()` tells components when it is safe to show stored values (cart count, session, history). It also keeps tabs in sync through the `storage` event, which is how two open tabs stay consistent. Components never write to a store before it has hydrated, because persistence would then overwrite saved data with defaults.

## 4. TanStack Query

- One `QueryClient` per session (`providers/query-provider.js`): `staleTime` 5 minutes, `gcTime` 30 minutes (so cached data is available as a fallback), no refetch on window focus.
- Retry policy `shouldRetry`: up to two retries for network, timeout and server errors; never for 4xx or cancelled requests.
- All keys come from `lib/query-keys.js`. The catalogue is fetched once (`limit=0`) and shared by the grid, search, the assistant and recommendations. DummyJSON cannot filter by price, rating or brand, so filtering, sorting and pagination run in the browser with pure functions in `features/products/catalogue-filter.js`.
- After an administrator changes something, `useRefreshStorefront` invalidates the product, category and recommendation queries.

## 5. API service architecture

```
component -> hook (TanStack Query) -> product-api -> api-client (fetch, timeout, cancel, errors)
                                           |
                                           +-> normalize-product (DummyJSON -> app model, USD -> INR)
                                           +-> admin-overlay    (local admin changes layered on top)
```

See `API_DOCUMENTATION.md` for endpoints, the data model and error handling.

### The admin overlay
DummyJSON writes are simulated, so an administrator's changes are stored locally (`admin-products` store) and applied inside the API service, after normalisation. Edits, deletions, archived products and created products therefore reach the catalogue, search, product pages, carts, wishlists and recommendations without any component knowing. Rules enforced in the data layer: a product referenced by any order can never be deleted (only archived), and imported products keep their category.

## 6. Recommendation architecture

```
UI components (RecommendationRail, rails on home / product / cart / wishlist)
        |
useRecommendations() hook      waits for hydration; query key includes the signals
        |
recommendation-service         never throws; removes out-of-stock and duplicates
        |
recommendation-provider        contract + the rule-based provider (swappable)
        |
recommendation-engine          nine strategies
        |
recommendation-scoring         weighted formula, normalised components, centralised weights
        |
DummyJSON catalogue + data/recommendations.json (mock associations)
```

- **Signals:** recently viewed (older items count 15% less each), search history, categories, tags, brands, price range, ratings, wishlist, cart and purchases (weighted highest). Unknown ids are ignored.
- **Score:** `0.22 category + 0.16 price + 0.16 tags + 0.10 rating + 0.12 recently-viewed + 0.12 wishlist + 0.12 cart`, every component between 0 and 1, weights summing to 1, then 10% blended with brand-affinity and search-match modifiers so the result stays between 0 and 1.
- **Strategies:** Because you viewed, Similar products, Category, Price, Wishlist, Cart, Frequently bought together, Trending, Personalized (popular-products fallback when fewer than two products of activity exist).
- **Swapping the engine:** a future ML or LLM provider implements `getRecommendations(request)` and is registered with `setRecommendationProvider()`. No UI changes are needed.
- **Analytics:** impressions are counted once per rail when it scrolls into view (an `IntersectionObserver`), never per render, plus clicks and add-to-carts.

## 7. Assistant architecture

```
chat UI (assistant-panel, lazy-loaded)  ->  use-assistant-chat
        -> intent-parser        text -> structured intent (category, price, rating, colour, refinements, references)
        -> conversation-service merge the intent with remembered context
        -> assistant-service    run the SHARED catalogue filter, or the Similar Products strategy
```

It is rule-based and says so in the interface. It has no filtering code of its own: it calls `filterProducts` (which gained keyword and colour support for this) and the recommendation service. DummyJSON has no headphones category, so "headphones" is a virtual category: mobile accessories narrowed by title and tag keywords. Colour filtering works only where product data has colours, and the assistant says so when it cannot apply one.

## 8. Checkout and orders

Six steps (customer, address, delivery, summary, payment, confirmation) driven by a persisted checkout store. Progress survives refreshes and expired sessions, and is discarded if a different customer signs in. Payment is **test mode only**: card and UPI use labelled test scenarios, never real numbers, and a failed payment keeps everything so the shopper can retry. An order is created only after a successful simulated payment, its prices are copied so history never changes, stock is reduced locally, and the cart is cleared. The six-stage lifecycle (placed, confirmed, packed, shipped, out for delivery, delivered) is advanced by administrators and is clearly labelled as simulated.

## 9. Error handling

Every module has loading, empty and error states. Specific rules: the API client never leaks raw errors (it throws `ApiError` with a safe message); optional content (recommendation rails, related items) disappears quietly instead of showing an error; the cart keeps unavailable products visible with a Remove action; missing or broken images show a placeholder; the assistant keeps the chat on failure and offers Try again; unexpected render errors land on `error.js`.

## 10. Accessibility

Semantic landmarks and one `h1` per page with ordered headings; labelled form fields with inline errors tied to inputs with `aria-describedby`; a skip link; visible focus rings; dialogs (Quick View, filter drawer, mobile menu, lightbox) trap focus, close on Escape and restore focus; live regions announce cart, form and chat updates; colour contrast and non-text contrast are checked from the design tokens; reduced motion is respected. Automated checks run axe-core over 34 screens and dialogs.

## 11. Security (frontend-only demo)

No secrets in the code (`.env.example` holds only the public API address). No raw HTML rendering anywhere (review and profile text is rendered as text). Passwords are never stored in plain text. Route guards control the UI only. They are **not** server security, and the README says so. Payment screens never ask for real card, bank or UPI PIN data. Redirect targets after sign-in are restricted to same-site paths. Profile photos are limited to PNG, JPEG or WebP under 150 KB.

## 12. Decisions the PRD left open

| Decision | Choice | Reason |
| --- | --- | --- |
| Currency | USD from DummyJSON converted at a fixed demo rate of 84 INR | PRD asks for INR without a paid exchange API; one constant, one formatter |
| Shipping and tax | ₹99 flat, free from ₹999 after discount; 18% simulated tax | Simple, visible, centralised |
| Variants | Demo fixture for sizes and colours; unavailable by a documented rule | DummyJSON has no variant data |
| Wishlist for guests | Persisted for everyone | Simpler and consistent; documented as a deviation from "session-limited" |
| Admin product category | Fixed for imported products | Keeps API-backed category pages truthful |
| Preferences | Derived live from real activity (no static `user-preferences.json`) | Explanations must reflect actual state, never hardcoded values |
| UI components | Hand-written accessible components, not shadcn/ui | See `docs/REQUIREMENTS_CHECKLIST.md` |
