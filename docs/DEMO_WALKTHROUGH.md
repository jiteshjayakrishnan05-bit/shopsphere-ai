# Demo walkthrough (about 12 minutes)

Use a fresh browser profile (or clear site data first) so the first-time experience is real. Demo accounts are in the README.

| Minutes | Show | What to point out |
| --- | --- | --- |
| 0:00 | **Home, signed out** | Hero, category chips, trending, and a "Popular right now" rail that says it needs more activity. No empty personalised section |
| 1:00 | **Search** | Type "lap": live suggestions, a category match, recent and popular searches. Press Enter; show the URL; use the back button |
| 2:00 | **Catalogue** | Price range, rating, stock and brand filters; chips; sort; the URL changes; clear filters; Quick View; compare two products |
| 3:30 | **Product page** | Gallery and zoom, variants (an unavailable one is disabled), simulated delivery estimate, reviews with a distribution chart, similar and "frequently bought together" rails, each card explaining why it is shown |
| 5:00 | **Personalisation** | Open two laptops, go home: Recently viewed, "Recommended for you" and "Because you viewed ..." appear. Open Account > Recommendation preferences to show the signals and the price range, then reset |
| 6:30 | **Shopping assistant** | "Show me smartphones under 30000 rupees", then "something cheaper", "better ratings", "more like the first one", "never mind, headphones instead". Open the info panel to show it is rule-based |
| 8:00 | **Cart and checkout** | Coupon WELCOME10, save for later; sign in as the customer; six steps; make a test card fail, then retry; confirmation |
| 9:30 | **Orders** | Track the new order; open a demo order that is already "Shipped" |
| 10:00 | **Administrator** | Sign in as admin: overview with simulated figures labelled. Change a price, then show it on the product page. Try to delete a product used in an order (blocked) and archive it instead. Advance an order, then show the customer's timeline |
| 11:30 | **Quality** | Run `npm test`; mention the accessibility audits, the security checks and the browser journeys |

Honest framing to include: everything is a frontend-only demo, payments are test mode, the assistant is rule-based, and admin changes are saved in the browser only.
