# Requirements checklist

Each row maps a PRD requirement to where it is implemented and how it is verified. Status values are **Done**, **Done, with a documented deviation**, **Partial** or **Not done**. Nothing here is marked complete unless it is implemented and covered by a test or a described manual check.

"Browser journey" means a Playwright test in `tests/e2e`. Those tests are written and load correctly, but they have **not been executed by the author** (no browser was available in the authoring environment). See `TESTING_REPORT.md`.

## Technology and architecture (PRD sections 2, 3)

| Requirement | Status | Notes |
| --- | --- | --- |
| Next.js App Router, React, JavaScript and JSX | Done | No TypeScript (a test enforces it) |
| Tailwind CSS as the primary styling system | Done | Design tokens in `globals.css` |
| shadcn/ui | **Not done** | Not installed. The project uses the same conventions (`cn` helper, a shared components folder) but hand-written accessible components. shadcn components depend on Radix; the hand-written ones are covered by axe audits instead. Adopting shadcn for individual components would be a contained change |
| TanStack Query for server state; Zustand for client state | Done | Responsibilities documented in `ARCHITECTURE.md` section 3 |
| DummyJSON as the primary data source | Done | `/users`, `/auth` and `/carts` are deliberately unused (see `API_DOCUMENTATION.md`) |
| Lucide icons; Vitest; React Testing Library; Playwright | Done | Playwright suite not yet executed by the author |
| Feature-based folders, centralised API client and query config, hooks, validators | Done | |
| No fetching in presentational components; no scoring in components | Done | |
| Hydration-safe persisted stores | Done | `skipHydration` plus `StoreHydrator`; tested, including under React StrictMode |

## Customer modules (PRD section 5)

| Requirement | Status | Evidence |
| --- | --- | --- |
| 5.1 Home: all ten sections, first-time vs returning behaviour | Done | Browser journey "Recommendation interaction"; component tests |
| 5.2 Catalogue: grid, filters (price, rating, stock, sale, category, brand), chips, count, clear, sort (5 options), pagination, wishlist, Quick View, compare | Done | `catalogue-view` and `filter-panel` component tests; unit tests of the filter logic |
| 5.3 Search: debounce, suggestions, category suggestions, recent, clear history, popular, URL sync, back/forward, no empty requests, long queries | Done | `search-box` and `catalogue-view` tests; browser journey "Product searching and filtering" |
| 5.4 Product page: gallery, thumbnails, zoom, price, discount, stock, quantity, variants, Add to cart, Buy now, wishlist, specifications, simulated delivery estimate, related, similar, frequently bought together, personalised, reviews | Done | `product-detail` tests. Variants come from a documented demo fixture |
| 5.5 Cart: totals, coupons, save for later, recommendations, and all eight failure scenarios | Done | `cart-view`, `cart-logic` and `cart-store` tests. Two-tab consistency through the `storage` event is covered by the `store-hydrator` tests |
| 5.6 Six-step checkout, mock payment (card, UPI, cash on delivery), persistence, session expiry, retry after failure | Done | `checkout-flow` tests, including a StrictMode regression test. Test mode only, no real payment data |
| 5.7 Dashboard: profile edit and photo | Done | `account` tests |
| 5.7 Dashboard: addresses (add, edit, delete, default) | Done | |
| 5.7 Dashboard: orders (history, status, date, total, detail) | Done | |
| 5.7 Dashboard: wishlist, full recently viewed history, reviews (view, edit, remove) | Done | `/wishlist`, `/account/recently-viewed`, `/account/reviews` |
| 5.7 Dashboard: recommendation preferences with live explanations and reset | Done | Explanations computed from real state, tested |
| 5.8 Orders: six-stage lifecycle, timeline with timestamps, expected delivery, simulated progression | Done | Administrators advance orders |
| 5.9 Wishlist: add, remove, move to cart, price and stock, unavailable items kept | Done | |
| 5.10 Reviews: 1-5 stars, validated text, listing, four sorts, helpful voting, verified purchase **derived from orders**, rating distribution | Done | `reviews` tests |

## Recommendations and assistant (PRD sections 6, 7)

| Requirement | Status | Evidence |
| --- | --- | --- |
| Weighted score with the specified weights, all components 0-1, weights sum to 1, centralised | Done | `recommendation-scoring` tests, including a hand-calculated example |
| All nine strategies with distinguishable logic | Done | `recommendation-engine` tests |
| Per-rail and per-card explanations | Done | |
| Provider architecture that a future ML/LLM provider can replace | Done | Contract documented (`setRecommendationProvider`); a failing custom provider is handled without breaking the page (tested) |
| Local analytics: visibility-based impressions, clicks, add-to-cart, per strategy | Done | |
| Edge cases: new user, one viewed product, empty wishlist/cart, no matches, out-of-stock, deleted products, too few signals | Done | |
| Assistant: floating button, panel, mobile full-screen, history, inline product cards, starter prompts, loading, clear, retry, fallbacks | Done | `assistant` tests |
| Intent parsing: category, synonyms, price ceiling, minimum rating, currency, colour, similar requests | Done | 43 parser tests |
| Refinement: cheaper, better ratings, colour, "more like the second one", category switch keeps price | Done | Full chain tested |
| Unrecognised input: clarification plus 3 prompts, never unrelated products | Done | |
| Reuses the shared product filter and recommendation service | Done | The assistant has no filtering code of its own |
| Honest "rule-based, not an LLM" statement | Done | |
| Colour refinement where data supports it | Done, limited | Only the demo sunglasses options or a colour named in product text; the assistant says so when it cannot apply a colour |

## Administration, access, data (PRD sections 8, 9, 10)

| Requirement | Status | Evidence |
| --- | --- | --- |
| Overview: totals, simulated revenue and conversion, top products, low stock, recommendation summary, recent activity | Done | `admin` tests |
| Product management: list, search, category and stock filters, detail, add, edit, delete, inventory, categories | Done | Imported products keep their category; products used in orders cannot be deleted |
| Order management: list, search, status, customer and date filters, detail, status updates | Done | |
| Recommendation analytics with chart and a visible Local Analytics label | Done | |
| Every admin write says it is saved locally | Done | |
| Registration, login, logout, session persistence, two roles, route guards, role-based navigation | Done | Client-side guards only; documented as not server security |
| Access table: guest wishlist "session-limited" | Done, with a documented deviation | The wishlist persists for everyone |
| Fixtures: orders, reviews, recommendations, analytics, demo users | Done | |
| Fixture `user-preferences.json` | **Not done, by design** | Preferences are derived live from real activity, so explanations are never hardcoded |
| API client: errors, cancellation, parameters, normalisation, retry, loading | Done | `api` unit tests |

## Quality (PRD sections 11 to 14, 17, 18)

| Requirement | Status | Evidence |
| --- | --- | --- |
| Route-level code splitting, lazy loading, image optimisation, debounced search, caching, pagination, skeletons | Done | Assistant panel and Quick View are separate chunks |
| Image fallbacks | Done | Shared `ProductImage` |
| Core Web Vitals (LCP, CLS, INP) measured | **Not done** | Not measured. Use Lighthouse in Chrome DevTools on the deployed site; see `TESTING_REPORT.md` |
| WCAG 2.2 AA: semantics, keyboard, focus, labels, dialogs, announcements, contrast | Done | 34 axe-core audits with zero violations; contrast checked from the tokens. Manual screen-reader testing was **not** done |
| Security: no secrets, input validation, no raw HTML, role-aware guards, no real payment data | Done | Automated hygiene tests |
| Responsive design at five breakpoint ranges | Done | Mobile browser tests (written, not yet run) and layout rules; verify visually with the screenshots |
| Loading, empty, error and network-failure states in every module | Done | |
| Unit, component and browser tests, including the 15 PRD journeys | Done / written | 602 unit, component and accessibility tests pass. 118 browser tests are written, not yet executed |
| Documented testing gaps | Done | `TESTING_REPORT.md` |
| Production build verified | Done | `npm run build` succeeds |
| Edge cases in PRD section 18 | Done, not individually traced | The main cases (empty states, out-of-stock, deleted products, expired sessions, malformed data, broken images, long queries, two tabs, refresh mid-checkout) each have a test. The full 26-item list was not traced one by one, so treat this row as "covered, not proven line by line" |

## Delivery (PRD section 16)

| Requirement | Status | Notes |
| --- | --- | --- |
| README, ARCHITECTURE, API_DOCUMENTATION, TESTING_REPORT | Done | |
| Demo walkthrough, presentation outline, final technical report | Done | `docs/` |
| Screenshots at mobile, tablet, desktop | **To generate** | Run `npm run screenshots`; images are not committed because they require a browser |
| Conventional commits and feature branches | Done | In your repository |
| Deployment URL | **Not done** | No deployment has been made, so no URL is claimed. Instructions are in the README |
