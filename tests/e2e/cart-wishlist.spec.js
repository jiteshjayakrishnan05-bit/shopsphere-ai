import { test, expect, addToCartFromCatalogue, cardFor, visit } from "./fixtures/test.js";
import { installMockApi } from "./fixtures/mock-api.js";

test.describe("4. Add to Cart", () => {
  test("adds a product, updates quantity, applies coupons and removes it", async ({ page }) => {
    await addToCartFromCatalogue(page, "Aster One");
    await expect(page.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();

    await page.getByRole("link", { name: "Cart, 1 items" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Your cart" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Aster One" }).first()).toBeVisible();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("spinbutton")).toHaveValue("2");
    await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();

    const code = page.getByLabel("Coupon code");
    await code.fill("BOGUS");
    await code.press("Enter");
    await expect(page.getByText(/isn't a valid coupon code/)).toBeVisible();
    await code.fill("SUMMER25");
    await code.press("Enter");
    await expect(page.getByText(/expired/)).toBeVisible();
    await code.fill("WELCOME10");
    await code.press("Enter");
    await expect(page.getByText(/WELCOME10 applied/)).toBeVisible();
    await expect(page.getByText(/^− ₹/)).toBeVisible();
    await page.getByRole("button", { name: "Remove coupon WELCOME10" }).click();
    await expect(page.getByText(/^− ₹/)).toBeHidden();

    await page.getByRole("button", { name: "Remove Aster One" }).click();
    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start shopping" })).toBeVisible();
  });

  test("keeps the cart after a reload", async ({ page }) => {
    await addToCartFromCatalogue(page, "Boreal X");
    await page.reload();
    await page.waitForSelector('html[data-app-ready="true"]');
    await expect(page.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();
  });

  test("never lets a cart line exceed the stock", async ({ page }) => {
    await visit(page, "/products/8"); // 3 in stock
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Increase quantity" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("link", { name: "Cart, 3 items" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Max in cart" })).toBeDisabled();
  });

  test("saves an item for later and moves it back", async ({ page }) => {
    await addToCartFromCatalogue(page, "Aster One");
    await visit(page, "/cart");
    await page.getByRole("button", { name: "Save Aster One for later" }).click();
    await expect(page.getByText("Saved for later (1)")).toBeVisible();
    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await page.getByRole("button", { name: "Move Aster One to cart" }).click();
    await expect(page.getByText("Saved for later (1)")).toBeHidden();
    await expect(page.getByRole("link", { name: "Aster One" }).first()).toBeVisible();
  });

  test("keeps two browser tabs consistent", async ({ page }) => {
    const second = await page.context().newPage();
    await installMockApi(second);
    await visit(second, "/cart");
    await visit(page, "/products");
    await cardFor(page, "Aster Two").getByRole("button", { name: "Add to cart" }).click();
    await expect(second.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();
  });

  test("blocks checkout until a changed price is accepted", async ({ page }) => {
    await addToCartFromCatalogue(page, "Aster One");
    // Simulate the price having changed since the shopper added the item.
    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem("shopsphere-cart"));
      raw.state.items[0].snapshot.price = 5000;
      localStorage.setItem("shopsphere-cart", JSON.stringify(raw));
    });
    await visit(page, "/cart");
    await expect(page.getByText(/The price changed from/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Proceed to checkout" })).toBeHidden();
    await page.getByRole("button", { name: "Accept new price" }).click();
    await expect(page.getByRole("link", { name: "Proceed to checkout" })).toBeVisible();
  });
});

test.describe("5. Wishlist functionality", () => {
  test("adds and removes a product from its card and from the wishlist page", async ({ page }) => {
    await visit(page, "/products");
    const heart = page.getByRole("button", { name: "Add Aster One to wishlist" });
    await heart.click();
    await expect(page.getByRole("button", { name: "Remove Aster One from wishlist" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: "Wishlist, 1 items" })).toBeVisible();

    await page.getByRole("link", { name: "Wishlist, 1 items" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Your wishlist" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Aster One" }).first()).toBeVisible();
    await expect(page.getByText("In stock").first()).toBeVisible();

    await page.getByRole("button", { name: "Remove Aster One from wishlist" }).click();
    await expect(page.getByText("Your wishlist is empty")).toBeVisible();
  });

  test("adds to the wishlist from the product page", async ({ page }) => {
    await visit(page, "/products/2");
    await page.getByRole("button", { name: "Add to wishlist" }).click();
    await expect(page.getByRole("button", { name: "In wishlist" })).toHaveAttribute("aria-pressed", "true");
    await visit(page, "/wishlist");
    await expect(page.getByRole("link", { name: "Aster Two" }).first()).toBeVisible();
  });

  test("keeps an out-of-stock item but disables moving it to the cart", async ({ page }) => {
    await visit(page, "/products/7");
    await page.getByRole("button", { name: "Add to wishlist" }).click();
    await visit(page, "/wishlist");
    await expect(page.getByRole("button", { name: "Out of stock" })).toBeDisabled();
  });
});

test.describe("6. Move wishlist item to cart", () => {
  test("moves an item into the cart and out of the wishlist", async ({ page }) => {
    await visit(page, "/products");
    await page.getByRole("button", { name: "Add Boreal X to wishlist" }).click();
    await visit(page, "/wishlist");
    await page.getByRole("button", { name: "Move Boreal X to cart" }).click();
    await expect(page.getByText("Your wishlist is empty")).toBeVisible();
    await expect(page.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();
    await visit(page, "/cart");
    await expect(page.getByRole("link", { name: "Boreal X" }).first()).toBeVisible();
  });
});
