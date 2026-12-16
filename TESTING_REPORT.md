# ShopSphere AI: Testing report

All figures below come from a single verification run on the final code (`npm run lint`, `npm test`, `npm run build`, `npx playwright test --list`). Nothing is estimated.

## 1. Summary

| Check | Result |
| --- | --- |
| ESLint (`npm run lint`) | Clean: 0 errors, 0 warnings |
| Unit, component and accessibility tests (`npm test`) | **606 tests in 48 files, all passing** |
| Production build (`npm run build`) | Succeeds; 25 static pages generated |
| Browser tests (Playwright) | **118 tests in 12 files written; loaded and enumerated successfully; NOT YET EXECUTED** (see section 5) |
| Accessibility audit (axe-core) | 34 screens and dialogs, 0 violations (WCAG 2.0/2.1/2.2 A and AA, plus best practices) |
| Colour contrast | Checked from the design tokens: all text pairs at least 4.5:1, field borders at least 3:1 |
| Performance (bundle) | 46 JavaScript chunks, 412 KB gzipped in total across all routes; the assistant panel is its own 8.9 KB chunk |
| Core Web Vitals, Lighthouse | **Not measured** |
| Manual screen-reader testing | **Not done** |

## 2. How to run

```bash
npm test                 # unit, component and accessibility tests
npm run test:a11y        # only the accessibility audits
npm run lint
npm run build
npm run e2e:install      # once: installs the browser
npm run test:e2e         # browser tests (builds and starts the app itself)
npm run screenshots      # captures docs/screenshots
```

## 3. Unit, component and accessibility tests

| Area | Files | Tests |
| --- | --- | --- |
| Unit (`tests/unit`) | 24 | 363 |
| Component (`tests/components`) | 23 | 209 |
| Accessibility (`tests/a11y`) | 1 | 34 |
| **Total** | **48** | **606** |

### Unit tests
| File | Tests | Covers |
| --- | --- | --- |
| `tests/unit/admin-logic.test.js` | 33 | product overlay, archive/delete rules, metrics |
| `tests/unit/api.test.js` | 10 | API client, errors, retry, normaliser |
| `tests/unit/assistant-service.test.js` | 29 | conversation memory and follow-ups |
| `tests/unit/auth-api.test.js` | 8 | login, registration, session |
| `tests/unit/cart-logic.test.js` | 20 | totals, coupons, stock and price validation |
| `tests/unit/cart-store.test.js` | 16 | cart persistence and actions |
| `tests/unit/catalogue-filter.test.js` | 15 | filter, sort and facets |
| `tests/unit/catalogue-params.test.js` | 7 | URL parameter parsing |
| `tests/unit/checkout-logic.test.js` | 11 | checkout validation and pricing |
| `tests/unit/contrast.test.js` | 34 | WCAG contrast from the design tokens |
| `tests/unit/e2e-fixtures.test.js` | 11 | mock API validity for the browser tests |
| `tests/unit/formatters.test.js` | 6 | price and date formatting |
| `tests/unit/intent-parser.test.js` | 43 | category, price, rating, colour, refinements |
| `tests/unit/orders-logic.test.js` | 10 | order creation and lifecycle |
| `tests/unit/other-stores.test.js` | 4 | wishlist, compare, history |
| `tests/unit/pagination.test.js` | 2 | page ranges |
| `tests/unit/product-logic.test.js` | 8 | discounts, stock, delivery |
| `tests/unit/recommendation-analytics.test.js` | 3 | impression, click counting |
| `tests/unit/recommendation-engine.test.js` | 35 | all nine strategies, edge cases |
| `tests/unit/recommendation-scoring.test.js` | 20 | weights, bounds, hand-calculated example |
| `tests/unit/review-logic.test.js` | 15 | summary, distribution, verified purchase |
| `tests/unit/safe-redirect.test.js` | 3 | redirect safety |
| `tests/unit/security-hygiene.test.js` | 14 | unsafe patterns, secrets, dependencies |
| `tests/unit/validators.test.js` | 6 | field validation |

### Component tests
| File | Tests |
| --- | --- |
| `tests/components/account.test.jsx` | 8 |
| `tests/components/admin-integration.test.jsx` | 6 |
| `tests/components/admin-orders-analytics.test.jsx` | 13 |
| `tests/components/admin.test.jsx` | 19 |
| `tests/components/assistant.test.jsx` | 16 |
| `tests/components/cart-view.test.jsx` | 10 |
| `tests/components/catalogue-view.test.jsx` | 15 |
| `tests/components/checkout-flow.test.jsx` | 15 |
| `tests/components/compare-and-quickview.test.jsx` | 6 |
| `tests/components/error-pages.test.jsx` | 3 |
| `tests/components/filter-panel.test.jsx` | 4 |
| `tests/components/login-form.test.jsx` | 5 |
| `tests/components/orders-and-addresses.test.jsx` | 11 |
| `tests/components/product-card.test.jsx` | 6 |
| `tests/components/product-detail.test.jsx` | 9 |
| `tests/components/product-image.test.jsx` | 6 |
| `tests/components/quantity-selector.test.jsx` | 2 |
| `tests/components/recommendations.test.jsx` | 20 |
| `tests/components/register-form.test.jsx` | 3 |
| `tests/components/reviews.test.jsx` | 18 |
| `tests/components/search-box.test.jsx` | 6 |
| `tests/components/store-hydrator.test.jsx` | 4 |
| `tests/components/wishlist-view.test.jsx` | 4 |

Component tests render the real components with the real stores and a faked network, and the features most sensitive to timing (checkout, reviews, administrator screens) also run under React StrictMode, which is how `npm run dev` behaves.

### Accessibility audit
`tests/a11y/accessibility.test.jsx` runs axe-core on 34 screens and dialogs: sign-in and registration (with errors showing), product card, Quick View, filters, filter drawer, search suggestions, header and footer, product page, reviews, cart, wishlist, compare, three checkout steps (including a payment failure), orders, order tracking, addresses, profile (with the edit form and an error), browsing history, the catalogue page, an empty search, my reviews, preferences, the assistant, seven administrator screens, and an error state.

Colour contrast cannot be measured without real layout, so it is checked separately from the design tokens in `tests/unit/contrast.test.js`.

## 4. Defects found by testing, and fixed

| Defect | Found by |
| --- | --- |
| Payment button stuck on "Processing" under React StrictMode | Manual testing in `npm run dev`; regression test added |
| Account page crashed briefly when no user was loaded yet | Manual testing |
| Products created by an administrator were missing from the catalogue | A failing test |
| The browser's validation popup hid the inline stock error | A failing test |
| Image-only links (cart, wishlist, compare) had no accessible name | axe-core |
| Several loading regions shared the same name | axe-core |
| Heading levels skipped from h1 to h3 (catalogue on phones, history page) | axe-core |
| Form-field borders and placeholder text too faint | Contrast tests |
| Cross-tab synchronisation had no automated test | A review of claims against tests |
| Dead imports and one `let` that should be `const` | ESLint |

## 5. Browser tests (Playwright): written, not yet executed

**Be clear about this when presenting the project.** The 118 tests below were written and load without errors (`npx playwright test --list` enumerates all of them, which proves the configuration, imports and fixtures are valid). They have **not been run**, because the authoring environment had no browser and could not download one. Their expected behaviour was checked against the real components and the fixtures, and the mock data they depend on is itself tested (`tests/unit/e2e-fixtures.test.js`), but a first real run may still reveal timing or locator problems that need small fixes.

They run against a deterministic mock of the product API (60 products), so they need no internet. They cover the 15 journeys in the PRD (registration and login, search and filtering, product details, add to cart, wishlist, moving a wishlist item to the cart, checkout, order confirmation, order tracking, recommendations, the assistant, assistant refinement, administrator access, product management, order management), plus reviews, the customer account, keyboard use, console errors, resilience, and mobile layout.

| File | Tests |
| --- | --- |
| `tests/e2e/account.spec.js` | 4 |
| `tests/e2e/admin.spec.js` | 14 |
| `tests/e2e/assistant.spec.js` | 9 |
| `tests/e2e/auth.spec.js` | 5 |
| `tests/e2e/cart-wishlist.spec.js` | 10 |
| `tests/e2e/checkout.spec.js` | 10 |
| `tests/e2e/discovery.spec.js` | 15 |
| `tests/e2e/quality.spec.js` | 17 |
| `tests/e2e/recommendations.spec.js` | 8 |
| `tests/e2e/responsive.spec.js` | 17 |
| `tests/e2e/reviews.spec.js` | 6 |
| `tests/e2e/screenshots.spec.js` | 3 |

Projects: desktop (98), mobile (17, layout checks on a Pixel 7 viewport), screenshots (3, generates the documentation images).

### Results of the first real run (to be filled in)

| Project | Passed | Failed | Notes |
| --- | --- | --- | --- |
| desktop | | | |
| mobile | | | |

Record the output of `npm run test:e2e` here once it has been run, and note any fixes.

## 6. Security checks (automated)
No `dangerouslySetInnerHTML`, `innerHTML` assignment, `eval`, `new Function` or `document.write` anywhere in `src`; `.env.local` is ignored by Git and `.env.example` holds only the public API address; no hard-coded keys or tokens; the demo accounts store only password hashes; fixtures contain no card-number-shaped data or real-provider email addresses; the payment code never handles card numbers, CVVs or PINs; and the runtime dependency list is exactly the approved stack, with every dependency actually used.

## 7. Performance
Measured from the production build: 46 JavaScript chunks totalling 412 KB gzipped across every route (a visitor downloads only the chunks for the pages they open). The shopping-assistant panel (8.9 KB gzipped) and Quick View load only when opened. Images use `next/image` with explicit sizes. Search is debounced and cancels superseded requests, the catalogue is cached after one request, and loading states use skeletons of the final size to limit layout shift.

**Not measured:** Core Web Vitals (LCP, CLS, INP) and a Lighthouse score. To measure: deploy, open the site in Chrome, run DevTools > Lighthouse for Mobile and Desktop on the home page, a product page and the catalogue, and record the scores here.

## 8. Known testing gaps
- Playwright tests have not been executed (section 5).
- No manual screen-reader (NVDA, VoiceOver, TalkBack) testing.
- No real-device testing and no cross-browser run (the configured browser is Chromium only).
- Core Web Vitals not measured.
- The 26 edge cases in the PRD were not traced one by one (the main ones each have a test).
- Colour contrast is verified from the design tokens, not by sampling rendered pixels.
- The administrator and review features rely on local storage, so multi-user behaviour cannot be tested.
