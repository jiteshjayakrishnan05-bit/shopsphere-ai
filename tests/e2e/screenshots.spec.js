import path from "node:path";
import { test, expect, addToCartFromCatalogue, signIn, signOut, visit } from "./fixtures/test.js";

/**
 * Captures the screenshots for the documentation. Run with `npm run screenshots`.
 * Images are written to docs/screenshots/<device>/<page>.png at mobile, tablet and desktop sizes.
 */
const DEVICES = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
};

for (const [device, viewport] of Object.entries(DEVICES)) {
  test.describe(`screenshots: ${device}`, () => {
    test.use({ viewport });

    test(`capture ${device} pages`, async ({ page }) => {
      test.setTimeout(180_000);
      const shot = async (name) => {
        await page.waitForLoadState("networkidle");
        await page.screenshot({ path: path.join("docs", "screenshots", device, `${name}.png`), fullPage: true });
      };

      await visit(page, "/");
      await expect(page.getByRole("heading", { level: 2, name: "Trending right now" })).toBeVisible();
      await shot("01-home");
      await visit(page, "/products");
      await expect(page.getByRole("article").first()).toBeVisible();
      await shot("02-catalogue");
      await visit(page, "/products/9");
      await expect(page.getByRole("heading", { level: 1, name: "Atlas Air 13" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: "Similar products" })).toBeVisible();
      await shot("03-product-detail");

      await signIn(page, "customer");
      await addToCartFromCatalogue(page, "Aster One");
      await visit(page, "/cart");
      await expect(page.getByRole("link", { name: "Aster One" }).first()).toBeVisible();
      await shot("04-cart");
      await visit(page, "/checkout");
      await expect(page.getByRole("heading", { level: 2, name: "Customer" })).toBeVisible();
      await shot("05-checkout");
      await visit(page, "/orders/SS-20261110-DEMO4");
      await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
      await shot("06-order-tracking");
      await visit(page, "/account/preferences");
      await expect(page.getByText(/Personalisation status|Typical price range/).first()).toBeVisible();
      await shot("07-recommendation-preferences");

      await visit(page, "/");
      await page.getByRole("button", { name: "Open shopping assistant" }).click();
      await page.getByLabel("Message the shopping assistant").fill("Show me smartphones under 30000 rupees");
      await page.getByLabel("Message the shopping assistant").press("Enter");
      await expect(page.getByText(/I found 4 smartphones/)).toBeVisible();
      await shot("08-shopping-assistant");

      await visit(page, "/");
      await signOut(page);
      await signIn(page, "admin");
      await expect(page.getByRole("heading", { level: 1, name: "Dashboard overview" })).toBeVisible();
      await shot("09-admin-overview");
      await visit(page, "/admin/products");
      await expect(page.getByRole("table", { name: "Products" })).toBeVisible();
      await shot("10-admin-products");
      await visit(page, "/admin/orders");
      await expect(page.getByRole("table", { name: "Orders" })).toBeVisible();
      await shot("11-admin-orders");
      await visit(page, "/admin/analytics");
      await expect(page.getByText("Local Analytics")).toBeVisible();
      await shot("12-admin-analytics");
    });
  });
}
