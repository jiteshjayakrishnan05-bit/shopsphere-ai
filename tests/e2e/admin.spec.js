import { test, expect, signIn, signOut, visit } from "./fixtures/test.js";

const row = (page, text) => page.getByRole("row").filter({ hasText: text });
const label = (page, text) => page.getByLabel(text, { exact: true });

test.describe("13. Administrator access", () => {
  test("guests are sent to sign in, customers are refused, and administrators reach the dashboard", async ({ page }) => {
    await visit(page, "/admin");
    await page.waitForURL(/\/login\?next=%2Fadmin/);

    await signIn(page, "customer");
    await expect(page.getByRole("link", { name: "Admin", exact: true })).toHaveCount(0); // no admin entry for customers
    await visit(page, "/admin");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Administrator" })).toHaveCount(0);
    await visit(page, "/admin/products");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
    await signOut(page);

    await signIn(page, "admin");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard overview" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Admin", exact: true })).toBeVisible();
    await expect(page.getByRole("note")).toContainText("saved locally in this browser, not in a production database");
  });

  test("the overview shows totals, labels simulated figures, and lists top products and alerts", async ({ page }) => {
    await signIn(page, "admin");
    const card = (name) => page.getByText(name, { exact: true }).locator("xpath=..");
    await expect(card("Total orders")).toContainText("6");
    await expect(card("Total customers")).toContainText("1");
    await expect(page.getByText("₹24,766")).toBeVisible();
    await expect(page.getByText("Simulated", { exact: true })).toHaveCount(2); // revenue and conversion
    await expect(page.getByText("14.7%")).toBeVisible();
    await expect(page.getByRole("region", { name: "Top-performing products" }).getByRole("listitem").first()).toContainText("Powder Canister");
    await expect(page.getByRole("region", { name: "Low-stock alerts" })).toContainText("Dune Lite"); // the out-of-stock phone
    await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem")).toHaveCount(8);
  });
});

test.describe("14. Product management", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "admin");
    await visit(page, "/admin/products");
  });

  test("lists, searches and filters products", async ({ page }) => {
    await expect(page.getByText("60 products")).toBeVisible();
    await expect(page.getByRole("table", { name: "Products" }).getByRole("row")).toHaveCount(26); // header + 25
    await page.getByRole("button", { name: "Page 3" }).click();
    await expect(page.getByRole("table", { name: "Products" }).getByRole("row")).toHaveCount(11); // header + 10

    await label(page, "Category").selectOption("furniture");
    await expect(page.getByText("6 products")).toBeVisible();
    await label(page, "Category").selectOption("all");
    await label(page, "Stock").selectOption("out");
    await expect(page.getByText("1 product")).toBeVisible();
    await expect(page.getByRole("link", { name: "Dune Lite" })).toBeVisible();
    await label(page, "Stock").selectOption("low");
    await expect(page.getByRole("link", { name: "Dune Ultra" })).toBeVisible();
    await label(page, "Stock").selectOption("all");
    await label(page, "Search").fill("zzz nothing");
    await expect(page.getByText("No products match these filters.")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("60 products")).toBeVisible();
  });

  test("updates inventory and validates the input", async ({ page }) => {
    await label(page, "Stock for Aster One").fill("-3");
    await page.getByRole("button", { name: "Update stock for Aster One" }).click();
    await expect(page.getByText("Whole number, 0 to 1,00,000")).toBeVisible();
    await label(page, "Stock for Aster One").fill("7");
    await page.getByRole("button", { name: "Update stock for Aster One" }).click();
    await expect(page.getByText("Stock for Aster One is now 7. Changes saved locally in this demo.")).toBeVisible();

    await visit(page, "/products/1");
    await expect(page.getByText("Only 7 left")).toBeVisible();
  });

  test("archiving hides a product from the store and restoring brings it back", async ({ page }) => {
    await page.getByRole("button", { name: "Archive Aster Two" }).click();
    await expect(page.getByText(/Aster Two archived\. Changes saved locally in this demo\./)).toBeVisible();
    await visit(page, "/products/2");
    await expect(page.getByText("We couldn't find that product")).toBeVisible();

    await visit(page, "/admin/products");
    await label(page, "Status").selectOption("archived");
    await expect(row(page, "Aster Two").getByText("Archived")).toBeVisible();
    await page.getByRole("button", { name: "Restore Aster Two" }).click();
    await visit(page, "/products/2");
    await expect(page.getByRole("heading", { level: 1, name: "Aster Two" })).toBeVisible();
  });

  test("a product that orders reference cannot be deleted, only archived", async ({ page }) => {
    await label(page, "Search").fill("Aster One");
    await page.getByRole("button", { name: "Delete Aster One" }).click();
    await expect(page.getByRole("alert")).toContainText("Can't delete: this product is in 2 orders");
    await expect(page.getByRole("button", { name: "Yes, delete" })).toHaveCount(0);
    await page.getByRole("button", { name: "Archive instead" }).click();
    await expect(page.getByText(/Aster One archived/)).toBeVisible();
    await visit(page, "/orders/SS-20261101-DEMO6"); // the order that included it still opens
    await expect(page.getByRole("heading", { level: 1, name: "Order SS-20261101-DEMO6" })).toBeVisible();
  });

  test("a product no order uses can be deleted after confirming", async ({ page }) => {
    await label(page, "Search").fill("Pine Desk");
    await page.getByRole("button", { name: "Delete Pine Desk" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("link", { name: "Pine Desk" })).toBeVisible();
    await page.getByRole("button", { name: "Delete Pine Desk" }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();
    await expect(page.getByText(/Pine Desk deleted\. Changes saved locally in this demo\./)).toBeVisible();
    await visit(page, "/products/48");
    await expect(page.getByText("We couldn't find that product")).toBeVisible();
  });

  test("adds a product that then works in the store", async ({ page }) => {
    await page.getByRole("link", { name: "Add product" }).click();
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText("Enter a title of 3 to 120 characters.")).toBeVisible();
    await expect(page.getByText("Choose a category.")).toBeVisible();

    await page.getByLabel("Title").fill("Birch Side Table");
    await page.getByLabel("Description").fill("A light birch side table for any room.");
    await label(page, "Category").selectOption("furniture");
    await page.getByLabel("Price (₹)").fill("4999");
    await page.getByLabel("Discount (%)").fill("0");
    await label(page, "Stock").fill("12");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText(/Birch Side Table created\. Changes saved locally in this demo\./)).toBeVisible();

    await page.getByRole("link", { name: "View in store" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Birch Side Table" })).toBeVisible();
    await expect(page.getByText("₹4,999").first()).toBeVisible();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();

    await visit(page, "/products");
    await expect(page.getByText("61 products")).toBeVisible();
  });

  test("editing a price changes what customers see", async ({ page }) => {
    await visit(page, "/admin/products/1");
    await expect(page.getByText(/imported products keep their category/)).toBeVisible();
    await page.getByLabel("Price (₹)").fill("0");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText(/Enter a price above/)).toBeVisible();
    await page.getByLabel("Price (₹)").fill("9999");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved locally in this demo.", { exact: true })).toBeVisible();

    await visit(page, "/products/1");
    await expect(page.getByText("₹9,999").first()).toBeVisible();
  });

  test("manages categories: add, rename, delete when empty", async ({ page }) => {
    await visit(page, "/admin/categories");
    await expect(page.getByRole("list", { name: "Categories" }).getByRole("listitem")).toHaveCount(10);
    await expect(page.getByRole("button", { name: /Rename|Delete/ })).toHaveCount(0); // built-in categories are read-only

    await page.getByLabel("New category name").fill("Garden Tools");
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "Garden Tools" })).toContainText("Custom");
    await page.getByRole("button", { name: "Categories", exact: true }).click(); // header menu
    await expect(page.getByRole("link", { name: "Garden Tools" })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Rename Garden Tools" }).click();
    await page.getByLabel("New name for Garden Tools").fill("Outdoor Tools");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "Outdoor Tools" })).toBeVisible();
    await page.getByRole("button", { name: "Delete Outdoor Tools" }).click();
    await expect(page.getByText(/Category removed/)).toBeVisible();
  });
});

test.describe("15. Order status management", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "admin");
    await visit(page, "/admin/orders");
  });

  test("lists, searches and filters orders by status, customer and date", async ({ page }) => {
    await expect(page.getByText("6 orders")).toBeVisible();
    await label(page, "Search").fill("demo4");
    await expect(page.getByRole("link", { name: "SS-20261110-DEMO4" })).toBeVisible();
    await expect(page.getByText("1 order")).toBeVisible();
    await label(page, "Search").fill("");
    await label(page, "Status").selectOption("delivered");
    await expect(page.getByText("1 order")).toBeVisible();
    await label(page, "Status").selectOption("all");
    await label(page, "Customer").selectOption("demo-customer");
    await expect(page.getByText("6 orders")).toBeVisible();
    await label(page, "From").fill("2026-11-15");
    await label(page, "To").fill("2026-11-20");
    await expect(page.getByText("3 orders")).toBeVisible();
    await label(page, "To").fill("2026-11-01");
    await expect(page.getByText("The start date is after the end date.")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("6 orders")).toBeVisible();
  });

  test("advances an order through its stages, and the customer sees the change", async ({ page }) => {
    await page.getByRole("button", { name: "Advance SS-20261120-DEMO1 to Confirmed" }).click();
    await expect(page.getByText(/SS-20261120-DEMO1 is now Confirmed\. Changes saved locally in this demo\./)).toBeVisible();
    await label(page, "Status").selectOption("confirmed");
    await expect(page.getByText("2 orders")).toBeVisible(); // the demo order that was already confirmed plus this one

    await visit(page, "/admin/orders");
    await page.getByRole("link", { name: "SS-20261110-DEMO4" }).click();
    await expect(page.getByRole("link", { name: "← All orders (admin)" })).toBeVisible();
    await page.getByRole("button", { name: /Out for delivery/ }).click();
    await page.getByRole("button", { name: /Delivered/ }).click();
    await expect(page.getByRole("button", { name: "Order delivered" })).toBeDisabled();
    await expect(page.getByText(/Paid \(simulated test payment\)/)).toBeVisible(); // cash on delivery is collected on delivery

    await signOut(page);
    await signIn(page, "customer");
    await visit(page, "/orders/SS-20261110-DEMO4");
    await expect(page.getByRole("list", { name: "Order progress" }).locator('[aria-current="step"]')).toContainText("Delivered");
    await expect(page.getByRole("button", { name: /admin/ })).toHaveCount(0); // customers never get admin controls
  });

  test("moderates reviews", async ({ page }) => {
    await visit(page, "/admin/reviews");
    const list = page.getByRole("list", { name: "All reviews" });
    await expect(list.getByRole("listitem")).toHaveCount(14);
    await page.getByRole("button", { name: /^Remove review by/ }).first().click();
    await page.getByRole("button", { name: "Yes, remove" }).click();
    await expect(page.getByText(/Review removed\. Changes saved locally in this demo\./)).toBeVisible();
    await expect(list.getByRole("listitem")).toHaveCount(13);
  });

  test("shows recommendation analytics labelled as local", async ({ page }) => {
    await visit(page, "/admin/analytics");
    await expect(page.getByText("Local Analytics")).toBeVisible();
    await expect(page.getByRole("list", { name: "Click-through rate chart" }).getByRole("listitem")).toHaveCount(9); // demo seed covers all nine strategies
    await page.getByLabel("Include demo seed data").uncheck();
    await expect(page.getByText(/No recommendation activity recorded yet/)).toBeVisible();
  });
});
