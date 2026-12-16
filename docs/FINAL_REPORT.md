# ShopSphere AI: Final technical report

## 1. Summary
ShopSphere AI is a frontend-only e-commerce application that demonstrates personalised shopping. It combines a complete shopping journey (browse, search, compare, cart, six-step checkout, order tracking), an explainable recommendation engine, a rule-based shopping assistant, reviews, and an administrator dashboard. It uses only free tools: Next.js, React, Tailwind CSS, TanStack Query, Zustand and the public DummyJSON API.

## 2. Goals and how they were met
| Goal | Outcome |
| --- | --- |
| A realistic storefront on free APIs only | Done. DummyJSON provides products; everything else is local, and clearly labelled |
| Recommendations that respond to behaviour and explain themselves | Done. Nine strategies, a documented weighted score, reasons on every card, a transparency page |
| A conversational assistant without a paid model | Done, as a rule-based parser with memory. It states what it is |
| Administrator tools | Done, with the rule that ordered products are archived rather than deleted |
| Production-grade quality | Largely done. 606 automated tests, accessibility audits, security checks and ESLint pass. Browser tests are written but not yet run by the author |

## 3. Key technical decisions
- **Two-store rule:** TanStack Query owns data fetched from the API; Zustand owns everything the user creates. This kept caching, loading and error handling out of the stores, and persistence out of the queries.
- **Hydration-safe persistence:** every persisted store starts from defaults and is rehydrated after mount, which removed server and client mismatches entirely. It also gives cross-tab synchronisation for free.
- **A service layer for everything that is not UI:** the API client, the recommendation engine and the assistant are plain JavaScript modules with their own tests. The UI only calls them. This made them easy to test and is what allows the recommendation provider to be replaced later.
- **The admin overlay:** DummyJSON cannot be written to, so administrator changes are layered over its data inside the API service. Every screen sees them without knowing they exist.
- **Reuse over duplication:** the assistant has no filtering code of its own. It calls the same filter as the catalogue and the same recommendation service as the rails.
- **Honest labelling:** simulated payments, tracking, revenue and analytics are labelled wherever they appear.

## 4. Problems found and fixed through testing
| Problem | How it was found | Fix |
| --- | --- | --- |
| The payment button froze on "Processing" in development | Manual testing in `npm run dev` | The cause was a mounted flag that React StrictMode invalidated. Removed, with a regression test that runs under StrictMode |
| The account page crashed for a moment on first render | Manual testing | A null-user guard, plus a rule that every effect and ref is tested under StrictMode |
| Products created by the administrator were missing from the catalogue | A failing test during the administrator phase | The full-catalogue query now includes them, with a regression test |
| The browser's own validation popup hid the inline stock error | A failing test | The form disables native validation so the clear inline message is the one shown |
| Image-only links had no accessible name (cart, wishlist, compare) | The axe-core audit | The redundant image link is hidden from assistive technology and the tab order, since the title link beside it does the job |
| Several "Loading recommendations" regions shared one name | The axe-core audit | Each rail's loading region names its strategy |
| Heading levels skipped from h1 to h3 on the catalogue and history pages | The axe-core audit | A visually hidden h2 keeps the order, including on phones |
| Form-field borders and placeholders were too faint | The contrast tests | A stronger field-border token and an explicit placeholder colour |
| Cross-tab sync had no test | A review of claims against tests | Added tests that simulate another tab |

## 5. Testing summary
See `TESTING_REPORT.md` for the exact figures. In short: 606 unit, component and accessibility tests pass; ESLint is clean; the production build succeeds; and 118 Playwright tests are written against a deterministic mock of the product API. The Playwright tests have not been executed by the author, because no browser was available in the authoring environment, so they should be run once before submission.

## 6. Limitations
Listed in the README and the checklist. The main ones: data is per-browser; security is demonstrative; the assistant is rule-based; shadcn/ui was not used; Core Web Vitals and screen-reader behaviour were not measured; and no deployment has been made.

## 7. Possible next steps
- Replace the local overlay with a real backend (the API service is the only place that would change).
- Plug an ML model or an LLM into the existing recommendation provider and assistant interfaces.
- Adopt shadcn/ui for selected components if the team standardises on it.
- Add server-side authentication and authorisation.
- Measure Core Web Vitals on a deployed build and run a manual screen-reader pass.

## 8. What was learned
Testing the interface with an accessibility engine and a deterministic mock found real defects that manual clicking had missed. Writing the service layer as plain modules made the most complex parts (scoring, intent parsing, cart validation) the easiest to test. And being explicit about what is simulated made the project more convincing, not less.
