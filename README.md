# ShopSphere AI

**Personalized shopping, powered by intelligence.** A production-style e-commerce front end where recommendations respond to what shoppers actually do, and every suggestion explains why it appears.

> Internship project PROJ-SHOP-260918. Status: **all seven build phases and the final quality phase complete**. See `docs/REQUIREMENTS_CHECKLIST.md` for exactly what is and is not done.

This is a **frontend-only demonstration**. There is no backend and no database. Product data comes from the free DummyJSON API; everything else (cart, orders, reviews, administrator changes) is stored in your browser. Payments are test mode only and the shopping assistant is rule-based, not a live AI model. The interface says so wherever it matters.

## Features

**Shopping**
- Catalogue with price, rating, stock, sale, category and brand filters, five sort orders, pagination, and the whole state kept in the URL (shareable, back and forward work)
- Search with debounced live suggestions, category suggestions, recent and popular searches
- Product pages: gallery with zoom, size and colour options, stock-aware quantity, simulated delivery estimate, specifications, reviews
- Quick View and side-by-side comparison of 2 to 4 products
- Cart with coupons, save for later, and live checks for price changes, stock changes and removed products
- Six-step checkout with simulated card, UPI and cash-on-delivery payments, retry after a failed payment, order confirmation and a six-stage order timeline
- Wishlist, saved addresses, profile editing with a photo, browsing history, reviews with verified-purchase badges derived from real orders

**Intelligence**
- Recommendation engine: nine strategies, a documented weighted score, an explanation on every rail and card, local analytics, and a provider interface that a future ML or LLM service could replace
- Rule-based shopping assistant with conversation memory: "smartphones under 30000", then "something cheaper", "better ratings", "more like the first one", "never mind, headphones instead"

**Administration**
- Dashboard with totals and clearly labelled simulated metrics
- Product, category and order management; reviews moderation; recommendation analytics
- Safety rule: a product that any order references cannot be deleted, only archived

**Quality**
- 606 automated unit, component and accessibility tests, an axe-core audit of 34 screens, colour-contrast and security checks, ESLint, and a 118-test Playwright suite that runs against a built-in mock of the product API

## Tech stack

Next.js (App Router) · React · JavaScript and JSX · Tailwind CSS · TanStack Query · Zustand · Lucide icons · Vitest · React Testing Library · axe-core · Playwright · ESLint

## Getting started

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                    # http://localhost:3000
```

`.env.local` only needs `NEXT_PUBLIC_API_BASE_URL=https://dummyjson.com` (the public API address). There are no secrets.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@shopsphere.dev` | `Customer@123` |
| Administrator | `admin@shopsphere.dev` | `Admin@1234` |

You can also register your own customer account. These are demo credentials for a demonstration app, and the passwords are stored only as hashes.

### Things to try

| What | How |
| --- | --- |
| Coupons | `WELCOME10` (10% off, up to ₹500), `SAVE200` (₹200 off orders of ₹1,500 or more), `FREESHIP` (free shipping). `SUMMER25` is expired on purpose, to show the message |
| Payment scenarios | Test card ending **4242** approves, ending **0002** declines. UPI: any handle ending `@test` approves and `fail@test` declines. Cash on delivery stays pending until delivery. Real card, bank or UPI details are never requested |
| Pricing rules | Prices are converted from USD at a fixed demo rate of 84 INR. Shipping is ₹99, free once the discounted subtotal reaches ₹999. Tax is a simulated 18% |
| Demo orders | The demo customer has six orders, one at each tracking stage |
| Assistant | Open the chat button and try "Show me smartphones under 30000 rupees" |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | All unit, component and accessibility tests (606) |
| `npm run test:a11y` | Only the accessibility audits |
| `npm run lint` | ESLint |
| `npm run test:all` | Lint, tests and a production build |
| `npm run e2e:install` | Install the browser for Playwright (once) |
| `npm run test:e2e` | Browser tests: desktop journeys and mobile layout checks |
| `npm run screenshots` | Capture the documentation screenshots into `docs/screenshots/` |

## Documentation

| Document | Contents |
| --- | --- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Folders, state management, API layer, recommendation and assistant design, decisions |
| [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md) | Endpoints, data model, error handling, what is mocked and its limits |
| [`TESTING_REPORT.md`](TESTING_REPORT.md) | Real test results, defects found by testing, remaining gaps |
| [`docs/REQUIREMENTS_CHECKLIST.md`](docs/REQUIREMENTS_CHECKLIST.md) | Every requirement mapped to code and tests, with honest status |
| [`docs/FINAL_REPORT.md`](docs/FINAL_REPORT.md) | Technical report |
| [`docs/DEMO_WALKTHROUGH.md`](docs/DEMO_WALKTHROUGH.md) | A timed demo script |
| [`docs/PRESENTATION_OUTLINE.md`](docs/PRESENTATION_OUTLINE.md) | Slide outline |
| [`docs/screenshots/README.md`](docs/screenshots/README.md) | How the screenshots are generated |

## Deployment (Vercel)

No deployment has been made yet, so there is no live link. To deploy:

1. Push the repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repository. The Next.js settings are detected automatically.
3. Under **Environment Variables**, add `NEXT_PUBLIC_API_BASE_URL` = `https://dummyjson.com`.
4. Deploy, open the site, and repeat the demo walkthrough on the live address.
5. Add the live address here once it exists.

Product images load from DummyJSON's image host, which `next.config.mjs` already allows.

## Honest limitations

- **Frontend-only.** Orders, reviews, profile edits and administrator changes are saved in the browser (`localStorage`), per browser and per device. Clearing site data resets them.
- **Not real security.** Sign-in, roles and route guards control the interface only. A real deployment needs a server for authentication and authorisation.
- **Simulated.** Payments, delivery estimates, order tracking, trending values, and the revenue and conversion figures on the dashboard are simulated and labelled as such.
- **Rule-based assistant.** It understands a defined set of requests; it is not a language model.
- **Product variants** (sizes and colours) come from a demo fixture, because DummyJSON has none.
- **Not yet verified here:** the Playwright browser tests were written but not run by the author, Core Web Vitals were not measured, and no manual screen-reader test was done. Details are in `TESTING_REPORT.md`.
- **UI library.** The interface uses hand-written accessible components rather than shadcn/ui (see `docs/REQUIREMENTS_CHECKLIST.md`).

## Contributing and commits

Work happens on feature branches merged through pull requests, with conventional commit messages (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). Run `npm run test:all` before opening a pull request.
