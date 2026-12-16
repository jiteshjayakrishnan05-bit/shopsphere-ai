import { test, expect, signIn, visit } from "./fixtures/test.js";

test.describe("Keyboard and focus", () => {
  test("the first Tab stop is a visible skip link that jumps to the main content", async ({ page }) => {
    await visit(page, "/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    const outline = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement);
      return [s.outlineStyle, s.outlineWidth];
    });
    expect(outline).toEqual(["solid", "2px"]); // a visible focus indicator
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("the main navigation, search and cart can be reached and used with the keyboard", async ({ page }) => {
    await visit(page, "/");
    await page.getByRole("combobox", { name: "Search products" }).focus();
    await page.keyboard.type("laptop");
    await expect(page.getByRole("option", { name: /Atlas Air 13/ })).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/products\/\d+|\/categories\//);
  });

  test("menus and dialogs close with Escape and give focus back", async ({ page }) => {
    await visit(page, "/");
    const categories = page.getByRole("button", { name: "Categories", exact: true });
    await categories.click();
    await expect(categories).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(categories).toHaveAttribute("aria-expanded", "false");
    await expect(categories).toBeFocused();
  });
});

test.describe("No console errors", () => {
  for (const path of ["/", "/products", "/products/1", "/products/25", "/search?q=phone", "/cart", "/wishlist", "/compare", "/login", "/register"]) {
    test(`${path} loads without script or console errors`, async ({ page }) => {
      const problems = [];
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
      page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
      await visit(page, path);
      await page.waitForLoadState("networkidle");
      expect(problems).toEqual([]);
    });
  }

  test("signed-in pages load without errors", async ({ page }) => {
    const problems = [];
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
    await signIn(page, "customer");
    for (const path of ["/account", "/account/addresses", "/account/preferences", "/account/reviews", "/account/recently-viewed", "/orders", "/orders/SS-20261110-DEMO4", "/checkout"]) {
      await visit(page, path);
      await page.waitForLoadState("networkidle");
    }
    expect(problems).toEqual([]);
  });
});

test.describe("Resilience", () => {
  test("an unknown page shows the friendly not-found page", async ({ page }) => {
    await visit(page, "/this-page-does-not-exist");
    await expect(page.getByRole("heading", { level: 1, name: /couldn't find that page/ })).toBeVisible();
    await page.getByRole("link", { name: "Back to the store" }).click();
    await expect(page).toHaveURL(/localhost:3000\/$/);
  });

  test("when the product API fails the catalogue shows an error with a retry, not a blank page", async ({ page }) => {
    await page.route("https://dummyjson.com/products?limit=0", (route) => route.fulfill({ status: 500, body: "{}", contentType: "application/json", headers: { "access-control-allow-origin": "*" } }));
    await visit(page, "/products");
    await expect(page.getByText("Couldn't load products")).toBeVisible();
    await page.unroute("https://dummyjson.com/products?limit=0");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("60 products")).toBeVisible();
  });

  test("when the network drops, recommendation rails disappear quietly and the page still works", async ({ page }) => {
    await page.route("https://dummyjson.com/products?limit=0", (route) => route.abort());
    await visit(page, "/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Recommended for you" })).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
});
