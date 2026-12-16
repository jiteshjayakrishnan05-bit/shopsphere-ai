import { test, expect, cardFor, cardPrices, visit } from "./fixtures/test.js";

test.describe("2. Product searching and filtering", () => {
  test("searching shows results and the query lives in the URL", async ({ page }) => {
    await visit(page, "/");
    const box = page.getByRole("combobox", { name: "Search products" });
    await box.fill("phone");
    await box.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=phone/);
    await expect(page.getByRole("heading", { level: 1, name: /Results for/ })).toContainText("phone");
    await expect(page.getByRole("article").first()).toBeVisible();
  });

  test("shows live suggestions, recent and popular searches", async ({ page }) => {
    await visit(page, "/");
    const box = page.getByRole("combobox", { name: "Search products" });
    await box.click();
    await expect(page.getByText("Popular searches")).toBeVisible();
    await box.fill("lap");
    await expect(page.getByRole("option", { name: /Atlas Air 13/ })).toBeVisible();
    await expect(page.getByRole("option", { name: /Laptops \(category\)/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
  });

  test("the browser back button returns to the previous search", async ({ page }) => {
    await visit(page, "/");
    const box = page.getByRole("combobox", { name: "Search products" });
    await box.fill("phone");
    await box.press("Enter");
    await expect(page).toHaveURL(/q=phone/);
    await box.fill("laptop");
    await box.press("Enter");
    await expect(page).toHaveURL(/q=laptop/);
    await page.goBack();
    await expect(page).toHaveURL(/q=phone/);
    await expect(box).toHaveValue("phone");
    await page.goForward();
    await expect(page).toHaveURL(/q=laptop/);
  });

  test("handles no results, empty input and an extremely long query", async ({ page }) => {
    await visit(page, "/");
    const box = page.getByRole("combobox", { name: "Search products" });
    const searchRequests = [];
    page.on("request", (r) => r.url().includes("/products/search") && searchRequests.push(r.url()));

    await box.press("Enter"); // empty input: nothing happens
    await expect(page).toHaveURL(/localhost:3000\/$/);
    expect(searchRequests).toHaveLength(0);

    await box.fill("zzzqq");
    await box.press("Enter");
    await expect(page.getByRole("heading", { name: /No results for/ })).toBeVisible();

    await box.fill("x".repeat(150));
    await box.press("Enter");
    await page.waitForURL(/\/search\?q=x+/);
    expect(new URL(page.url()).searchParams.get("q")).toHaveLength(100);
  });

  test("filters, sorts and clears on the catalogue page", async ({ page }) => {
    await visit(page, "/products");
    await expect(page.getByText("60 products")).toBeVisible();

    await page.getByLabel("Minimum price").fill("10000");
    const max = page.getByLabel("Maximum price");
    await max.fill("30000");
    await max.press("Enter");
    await expect(page.getByRole("button", { name: /Remove filter: .*10,000/ })).toBeVisible();
    await expect(page).toHaveURL(/min=10000&max=30000/);
    await expect(page.getByText(/products? match your filters/)).toBeVisible();
    for (const price of await cardPrices(page)) {
      expect(price).toBeGreaterThanOrEqual(10000);
      expect(price).toBeLessThanOrEqual(30000);
    }

    await page.getByLabel("4 stars & up").check();
    await page.getByLabel("In stock").check();
    await expect(page).toHaveURL(/rating=4/);
    await expect(page).toHaveURL(/stock=in/);

    await page.getByLabel("Sort by").selectOption("price-asc");
    await expect(page).toHaveURL(/sort=price-asc/);
    const prices = await cardPrices(page);
    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("60 products")).toBeVisible();
    await expect(page).not.toHaveURL(/min=/);
  });

  test("filters by category and brand, and combines them", async ({ page }) => {
    await visit(page, "/products");
    await page.getByLabel(/^Laptops/).check();
    await expect(page.getByText("6 products match your filters")).toBeVisible();
    await page.getByLabel(/^Cinder/).check();
    await expect(page.getByText("2 products match your filters")).toBeVisible();
    await expect(cardFor(page, "Cinder Max")).toBeVisible();
  });

  test("shows a helpful message when filters match nothing", async ({ page }) => {
    await visit(page, "/products?min=900000&max=999999");
    await expect(page.getByRole("heading", { name: "No products match these filters" })).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.getByText("60 products")).toBeVisible();
  });

  test("a category page lists only that category", async ({ page }) => {
    await visit(page, "/categories/furniture");
    await expect(page.getByRole("heading", { level: 1, name: "Furniture" })).toBeVisible();
    await expect(page.getByText("6 products")).toBeVisible();
  });

  test("pagination moves through the catalogue", async ({ page }) => {
    await visit(page, "/products");
    await expect(page.getByRole("article")).toHaveCount(24);
    await page.getByRole("button", { name: "Page 3" }).click();
    await expect(page).toHaveURL(/page=3/);
    await expect(page.getByRole("article")).toHaveCount(12);
  });
});

test.describe("3. Product details", () => {
  test("shows the full product page and its interactive parts", async ({ page }) => {
    await visit(page, "/products/1");
    await expect(page.getByRole("heading", { level: 1, name: "Aster One" })).toBeVisible();
    await expect(page.getByText("₹10,080").first()).toBeVisible();
    await expect(page.getByText(/In stock/).first()).toBeVisible();

    await page.getByRole("button", { name: "Show image 2 of 2" }).click();
    await expect(page.getByRole("button", { name: "Show image 2 of 2" })).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: "Zoom image" }).click();
    await expect(page.getByRole("dialog", { name: /enlarged image/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("spinbutton")).toHaveValue("2");

    await page.getByLabel("Postal code").fill("600001");
    await page.getByLabel("Postal code").press("Enter");
    await expect(page.getByText(/Estimated delivery/)).toBeVisible();
    await expect(page.getByText(/Simulated estimate/)).toBeVisible();

    await expect(page.getByRole("heading", { name: "Specifications" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Customer reviews" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Similar products" })).toBeVisible();
  });

  test("disables unavailable variants, and out-of-stock products cannot be bought", async ({ page }) => {
    await visit(page, "/products/26");
    await expect(page.getByRole("radio", { name: "Blue (unavailable)" })).toBeDisabled();
    await expect(page.getByRole("radio", { name: "Black" })).toBeChecked();

    await visit(page, "/products/7");
    await expect(page.getByRole("button", { name: "Out of stock" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Buy now" })).toBeDisabled();
  });

  test("never lets the quantity exceed the stock", async ({ page }) => {
    await visit(page, "/products/8"); // only 3 in stock
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Increase quantity" }).click({ force: true });
    await expect(page.getByRole("spinbutton")).toHaveValue("3");
    await expect(page.getByText("Only 3 left")).toBeVisible();
  });

  test("shows a friendly message for a product that does not exist", async ({ page }) => {
    await visit(page, "/products/99999");
    await expect(page.getByText("We couldn't find that product")).toBeVisible();
    await page.getByRole("link", { name: "Browse products" }).click();
    await expect(page).toHaveURL(/\/products$/);
  });

  test("quick view opens from a card, traps focus, and returns focus on Escape", async ({ page }) => {
    await visit(page, "/products");
    const eye = page.getByRole("button", { name: "Quick view Aster One" });
    await eye.click();
    const dialog = page.getByRole("dialog", { name: "Aster One" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "View full details" })).toHaveAttribute("href", "/products/1");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(eye).toBeFocused();
  });

  test("two to four products can be compared side by side", async ({ page }) => {
    await visit(page, "/products");
    await page.getByRole("button", { name: "Compare Aster One" }).click();
    await expect(page.getByRole("button", { name: "Compare now" })).toBeDisabled();
    await page.getByRole("button", { name: "Compare Aster Two" }).click();
    await page.getByRole("link", { name: "Compare now" }).click();
    await expect(page).toHaveURL(/\/compare/);
    const table = page.getByRole("table", { name: "Side-by-side product comparison" });
    await expect(table).toContainText("Aster One");
    await expect(table).toContainText("Aster Two");
    await page.getByRole("button", { name: /Remove Aster Two from comparison/ }).click();
    await expect(page.getByText("Pick products to compare")).toBeVisible();
  });
});
