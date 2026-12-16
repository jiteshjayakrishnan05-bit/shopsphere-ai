# Final presentation outline (about 15 slides)

1. **Title.** ShopSphere AI: Personalized Shopping, Powered by Intelligence. Name, mentor, date.
2. **The problem and goal.** A production-style storefront whose recommendations respond to what shoppers actually do, with every suggestion explained.
3. **Scope.** Storefront, personalisation engine, rule-based assistant, administrator dashboard, reviews, simulated checkout. All frontend, free data.
4. **Architecture.** Next.js App Router, feature folders, the services layer. Diagram from `ARCHITECTURE.md`.
5. **State management.** TanStack Query for server data, Zustand for client data, and why they are kept apart. Hydration without mismatches.
6. **The API layer.** DummyJSON, normalisation, the overlay that makes simulated admin writes real to every screen.
7. **Recommendation engine.** The weighted formula, nine strategies, provider contract that an ML model could replace, local analytics.
8. **Explainability.** A rail title, a reason on every card, and the preferences page computed from real state.
9. **Shopping assistant.** Intent parser, conversation memory, reuse of the shared filter. Be clear that it is rule-based, not an LLM.
10. **Commerce flows and resilience.** The eight cart failure scenarios, six-step checkout, retry after a failed payment, order tracking.
11. **Administrator dashboard.** Product, order and category management, the "orders protect products" rule, local analytics.
12. **Quality engineering.** Test counts, axe-core accessibility audits, contrast checks, security hygiene tests, ESLint.
13. **Bugs that testing caught** (see `docs/FINAL_REPORT.md`). Shows the process works.
14. **Honest limitations.** Simulated payments, local-only data, rule-based assistant, no shadcn/ui, browser tests not yet run by the author.
15. **Demo and questions.**

Tip: keep the live demo to the "Personalisation" and "Administrator" segments of `DEMO_WALKTHROUGH.md`. They show the most original work.
