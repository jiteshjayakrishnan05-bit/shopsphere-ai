import { test, expect, signIn, visit } from "./fixtures/test.js";

/** Runs on the mobile project (Pixel 7). Checks that the layout is redesigned for phones, not just squeezed. */
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe("Mobile layout", () => {
  for (const path of ["/", "/products", "/products/1", "/products/25", "/search?q=phone", "/cart", "/wishlist", "/compare", "/login", "/register"]) {
    test(`${path} does not scroll sideways`, async ({ page }) => {
      await visit(page, path);
      await page.waitForLoadState("networkidle");
      expect(await overflow(page)).toBeLessThanOrEqual(1);
    });
  }

  test("signed-in and admin pages do not scroll sideways", async ({ page }) => {
    await signIn(page, "customer");
    for (const path of ["/account", "/orders", "/orders/SS-20261110-DEMO4", "/account/preferences", "/account/recently-viewed", "/checkout"]) {
      await visit(page, path);
      await page.waitForLoadState("networkidle");
      expect(await overflow(page), path).toBeLessThanOrEqual(1);
    }
    await page.getByRole("button", { name: /Demo/ }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await signIn(page, "admin");
    for (const path of ["/admin", "/admin/products", "/admin/orders", "/admin/analytics", "/admin/categories", "/admin/reviews"]) {
      await visit(page, path);
      await page.waitForLoadState("networkidle");
      expect(await overflow(page), path).toBeLessThanOrEqual(1);
    }
  });

  test("uses a menu drawer instead of the desktop navigation", async ({ page }) => {
    await visit(page, "/");
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog", { name: "ShopSphere AI menu" });
    await expect(menu).toBeVisible();
    await menu.getByRole("link", { name: "Shop" }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(menu).toBeHidden();
  });

  test("filters open in a drawer on phones and close with Escape", async ({ page }) => {
    await visit(page, "/products");
    await expect(page.getByRole("complementary", { name: "Filters" })).toBeHidden(); // no permanent sidebar on a phone
    await page.getByRole("button", { name: /^Filters/ }).click();
    const drawer = page.getByRole("dialog", { name: "Filters" });
    await expect(drawer).toBeVisible();
    await drawer.getByLabel("Maximum price").fill("30000");
    await drawer.getByLabel("Maximum price").press("Enter");
    await expect(page).toHaveURL(/max=30000/);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: /^Filters/ })).toBeFocused();
  });

  test("the product grid uses two columns on a phone", async ({ page }) => {
    await visit(page, "/products");
    const cards = page.getByRole("article");
    await expect(cards.first()).toBeVisible();
    const [a, b, c] = await Promise.all([0, 1, 2].map((i) => cards.nth(i).boundingBox()));
    expect(Math.abs(a.y - b.y)).toBeLessThan(2); // first two share a row
    expect(c.y).toBeGreaterThan(a.y + 50); // third wraps
  });

  test("the search box and cart are usable on a phone", async ({ page }) => {
    await visit(page, "/");
    const box = page.getByRole("combobox", { name: "Search products" });
    await expect(box).toBeVisible();
    await box.fill("phone");
    await box.press("Enter");
    await expect(page).toHaveURL(/q=phone/);
    await visit(page, "/products");
    await page.getByRole("article").first().getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();
  });

  test("the assistant fills the screen on a phone", async ({ page }) => {
    await visit(page, "/");
    await page.getByRole("button", { name: "Open shopping assistant" }).click();
    const panel = page.getByRole("dialog", { name: "Shopping assistant" });
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    const viewport = page.viewportSize();
    expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(viewport.height - 1);
    await page.getByLabel("Message the shopping assistant").fill("Show me smartphones under 30000 rupees");
    await page.getByLabel("Message the shopping assistant").press("Enter");
    await expect(page.getByText(/I found 4 smartphones/)).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });

  test("tap targets for the main actions are comfortably large", async ({ page }) => {
    await visit(page, "/products");
    for (const name of ["Open menu", "Open shopping assistant"]) {
      const box = await page.getByRole("button", { name }).boundingBox();
      expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(40);
    }
  });
});
