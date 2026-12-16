import { test, expect, addToCartFromCatalogue, savedState, signIn, visit } from "./fixtures/test.js";

const h2 = (page, name) => page.getByRole("heading", { level: 2, name, exact: true });

/** Open a product page and wait until it has loaded, so the visit is recorded before the next navigation. */
async function view(page, id, title) {
  await visit(page, `/products/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

test.describe("10. Recommendation interaction", () => {
  test("a first-time visitor sees trending and popular products, and no recently viewed", async ({ page }) => {
    await visit(page, "/");
    await expect(h2(page, "Trending right now")).toBeVisible();
    await expect(h2(page, "Popular right now")).toBeVisible();
    await expect(page.getByText(/little more activity/)).toBeVisible();
    await expect(h2(page, "Recently viewed")).toHaveCount(0);
  });

  test("browsing changes the home page: recently viewed, personalised and because-you-viewed rails", async ({ page }) => {
    await view(page, 9, "Atlas Air 13");
    await view(page, 10, "Atlas Pro 14");
    await visit(page, "/");
    await expect(h2(page, "Recently viewed")).toBeVisible();
    const recent = page.locator('section[aria-labelledby="recently-viewed-heading"]').getByRole("heading", { level: 3 });
    await expect(recent.first()).toHaveText("Atlas Pro 14"); // most recent first
    await expect(h2(page, "Recommended for you")).toBeVisible();
    await expect(h2(page, "Because you viewed Atlas Pro 14")).toBeVisible();
    await expect(page.getByText(/Because you viewed|Matches your interest|Within your usual price range|Shares tags|Highly rated/).first()).toBeVisible();
  });

  test("the rails follow what the shopper looks at", async ({ page }) => {
    await view(page, 31, "Glow Lipstick Red");
    await view(page, 32, "Glow Mascara");
    await visit(page, "/");
    const rail = page.locator('section[data-strategy="personalized"]');
    await expect(rail).toBeVisible();
    await expect(rail.getByText("Beauty").first()).toBeVisible();
  });

  test("product pages show similar products and frequently-bought-together items", async ({ page }) => {
    await view(page, 9, "Atlas Air 13");
    await expect(h2(page, "Similar products")).toBeVisible();
    await expect(h2(page, "Frequently bought together")).toBeVisible();
    await expect(page.getByText("Often bought with Atlas Air 13").first()).toBeVisible();
  });

  test("the cart and wishlist suggest complementary items", async ({ page }) => {
    await addToCartFromCatalogue(page, "Atlas Air 13");
    await visit(page, "/cart");
    await expect(h2(page, "Complete your order")).toBeVisible();
    await visit(page, "/products");
    await page.getByRole("button", { name: "Add Atlas Air 13 to wishlist" }).click();
    await visit(page, "/wishlist");
    await expect(h2(page, "Based on your wishlist")).toBeVisible();
  });

  test("a rail records impressions once and clicks when a product is opened", async ({ page }) => {
    await view(page, 9, "Atlas Air 13");
    await view(page, 10, "Atlas Pro 14");
    await visit(page, "/");
    const rail = page.locator('section[data-strategy="personalized"]');
    await rail.scrollIntoViewIfNeeded();
    const stat = async (field) => (await savedState(page, "shopsphere-rec-analytics"))?.stats?.personalized?.[field] ?? 0;
    await expect.poll(() => stat("impressions")).toBe(1); // counted once, not per render

    await rail.getByRole("link").first().click();
    await page.waitForURL(/\/products\/\d+/);
    expect(await stat("clicks")).toBe(1);
  });

  test("the preferences page explains the signals and resets them on request", async ({ page }) => {
    await signIn(page, "customer");
    await view(page, 9, "Atlas Air 13");
    await view(page, 10, "Atlas Pro 14");
    await visit(page, "/account/preferences");
    await expect(page.getByText(/Your typical shopping range is/)).toBeVisible();
    await expect(page.getByRole("list", { name: "Preferred categories" })).toContainText("Laptops");
    await expect(page.getByText(/Because you recently viewed Atlas Pro 14 and Atlas Air 13/)).toBeVisible();

    await page.getByRole("button", { name: "Reset personalisation" }).click();
    await page.getByRole("button", { name: "Yes, reset" }).click();
    await expect(page.getByText(/Personalisation reset/)).toBeVisible();
    await expect(page.getByText("No recently viewed products yet.")).toBeVisible();
  });

  test("adding to the cart from a rail is counted as a recommendation add-to-cart", async ({ page }) => {
    await addToCartFromCatalogue(page, "Atlas Air 13");
    await visit(page, "/cart");
    const rail = page.locator('section[data-strategy="cart"]'); // laptop add-ons: accessories without options
    await rail.scrollIntoViewIfNeeded();
    await rail.getByRole("article").first().getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
    await expect.poll(async () => (await savedState(page, "shopsphere-rec-analytics"))?.stats?.cart?.addToCarts ?? 0).toBe(1);
  });
});
