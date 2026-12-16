import { test, expect, addToCartFromCatalogue, signIn, visit } from "./fixtures/test.js";

// Exact level-2 step headings: "Delivery" must not also match "Delivery address" or "Delivery method".
const step = (page, name) => page.getByRole("heading", { level: 2, name, exact: true });

async function fillAddress(page) {
  await page.getByRole("textbox", { name: "Address", exact: true }).fill("12 Anna Salai");
  await page.getByLabel("City").fill("Chennai");
  await page.getByLabel("State").fill("Tamil Nadu");
  await page.getByLabel("Postal code").fill("600002");
}

/** Sign in, put Aster One in the cart and walk checkout up to the given step. */
async function reachStep(page, last) {
  await signIn(page, "customer");
  await addToCartFromCatalogue(page, "Aster One");
  await visit(page, "/cart");
  await page.getByRole("link", { name: "Proceed to checkout" }).click();
  await expect(step(page, "Customer")).toBeVisible();
  if (last === "customer") return;
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(step(page, "Address")).toBeVisible();
  if (last === "address") return;
  await fillAddress(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(step(page, "Delivery")).toBeVisible();
  await page.getByRole("radio", { name: /Express delivery/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(step(page, "Summary")).toBeVisible();
  if (last === "summary") return;
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(step(page, "Payment")).toBeVisible();
}

test.describe("7. Complete simulated checkout", () => {
  test("walks all six steps with a simulated UPI payment", async ({ page }) => {
    await reachStep(page, "payment");
    await expect(page.getByText(/Test mode\./)).toBeVisible();
    await page.getByRole("radio", { name: "Mock UPI" }).check();
    await page.getByLabel("Test UPI handle").fill("success@test");
    await page.getByRole("button", { name: /Pay .* \(test\)/ }).click();
    await expect(page.getByTestId("order-id")).toBeVisible({ timeout: 15_000 });
    await expect(step(page, "Confirmation")).toBeVisible();
  });

  test("validates the customer and address steps", async ({ page }) => {
    await reachStep(page, "customer");
    await page.getByLabel("Full name").fill("");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter your full name.")).toBeVisible();
    await page.getByLabel("Full name").fill("Demo Customer");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(step(page, "Address")).toBeVisible();
    await page.getByRole("textbox", { name: "Address", exact: true }).fill("12 Anna Salai");
    await page.getByLabel("City").fill("Chennai");
    await page.getByLabel("State").fill("Tamil Nadu");
    await page.getByLabel("Postal code").fill("123");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter a valid 6-digit postal code.")).toBeVisible();
  });

  test("a failed test payment shows the reason and lets the shopper retry without starting over", async ({ page }) => {
    await reachStep(page, "payment");
    await page.getByRole("radio", { name: /ending 0002/ }).check();
    await page.getByRole("button", { name: /Pay .* \(test\)/ }).click();
    await expect(page.getByText(/Payment failed: The test card was declined/)).toBeVisible();
    await expect(step(page, "Payment")).toBeVisible();
    await page.getByRole("radio", { name: /ending 4242/ }).check();
    await page.getByRole("button", { name: "Retry payment" }).click();
    await expect(page.getByTestId("order-id")).toBeVisible({ timeout: 15_000 });
  });

  test("rejects a real-looking UPI handle and offers cash on delivery", async ({ page }) => {
    await reachStep(page, "payment");
    await page.getByRole("radio", { name: "Mock UPI" }).check();
    await page.getByLabel("Test UPI handle").fill("9876543210@okbank");
    await page.getByRole("button", { name: /Pay .* \(test\)/ }).click();
    await expect(page.getByText(/Use a test handle ending in @test/)).toBeVisible();
    await page.getByRole("radio", { name: "Cash on delivery" }).check();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.getByTestId("order-id")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Pay on delivery/).first()).toBeVisible();
  });

  test("a refresh in the middle of checkout resumes at the same step with the details kept", async ({ page }) => {
    await reachStep(page, "summary");
    await page.reload();
    await page.waitForSelector('html[data-app-ready="true"]');
    await expect(step(page, "Summary")).toBeVisible();
    await expect(page.getByText(/12 Anna Salai/)).toBeVisible();
  });

  test("blocks checkout when the cart item is no longer available", async ({ page }) => {
    await signIn(page, "customer");
    await addToCartFromCatalogue(page, "Aster One");
    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem("shopsphere-admin-products") ?? '{"state":{},"version":1}');
      raw.state = { edits: {}, created: [], deletedIds: [1], archivedIds: [], customCategories: [], nextId: 100001 };
      localStorage.setItem("shopsphere-admin-products", JSON.stringify(raw));
    });
    await visit(page, "/checkout");
    await expect(page.getByText("Some items in your cart need attention")).toBeVisible();
    await page.getByRole("link", { name: "Review your cart" }).click();
    await expect(page.getByText(/no longer available/)).toBeVisible();
  });
});

test.describe("8. Order confirmation", () => {
  test("shows the order id, delivery, payment status and next steps, and empties the cart", async ({ page }) => {
    await reachStep(page, "payment");
    await page.getByRole("radio", { name: "Mock UPI" }).check();
    await page.getByLabel("Test UPI handle").fill("success@test");
    await page.getByRole("button", { name: /Pay .* \(test\)/ }).click();
    const id = page.getByTestId("order-id");
    await expect(id).toHaveText(/^SS-\d{8}-[0-9A-Z]{5}$/, { timeout: 15_000 });
    await expect(page.getByText("Thank you! Your order is placed.")).toBeVisible();
    await expect(page.getByText(/Paid \(simulated test payment\)/)).toBeVisible();
    await expect(page.getByText(/Express delivery, expected by/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Track your order" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue shopping" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Cart", exact: true })).toBeVisible(); // no item count: the cart is empty

    // The sale reduced stock (25 -> 24), saved locally.
    await visit(page, "/products/1");
    await expect(page.getByText("In stock (24 available)")).toBeVisible();
  });
});

test.describe("9. Order tracking", () => {
  test("tracks a new order and the demo orders through the six-stage timeline", async ({ page }) => {
    await reachStep(page, "payment");
    await page.getByRole("radio", { name: "Mock UPI" }).check();
    await page.getByLabel("Test UPI handle").fill("success@test");
    await page.getByRole("button", { name: /Pay .* \(test\)/ }).click();
    const orderId = (await page.getByTestId("order-id").textContent({ timeout: 15_000 })).trim();

    await page.getByRole("link", { name: "Track your order" }).click();
    await expect(page.getByRole("heading", { level: 1, name: `Order ${orderId}` })).toBeVisible();
    const timeline = page.getByRole("list", { name: "Order progress" });
    await expect(timeline.getByRole("listitem")).toHaveCount(6);
    await expect(timeline.locator('[aria-current="step"]')).toContainText("Order placed");
    await expect(page.getByText(/Simulated tracking/)).toBeVisible();

    await visit(page, "/orders");
    await expect(page.getByRole("list", { name: "Orders" }).getByRole("listitem")).toHaveCount(7); // 6 demo orders + this one

    await visit(page, "/orders/SS-20261110-DEMO4");
    await expect(page.getByRole("list", { name: "Order progress" }).locator('[aria-current="step"]')).toContainText("Shipped");
    await expect(page.getByText(/Pay on delivery/)).toBeVisible();
  });

  test("a customer cannot see another customer's order, but an administrator can", async ({ page }) => {
    await visit(page, "/register");
    await page.getByLabel("Full name").fill("Other Shopper");
    await page.getByLabel("Email").fill("other.shopper@example.com");
    await page.getByLabel("Mobile number").fill("9876543210");
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    await visit(page, "/orders/SS-20261110-DEMO4"); // the demo customer's order
    await expect(page.getByText("We couldn't find that order")).toBeVisible();
    await visit(page, "/orders");
    await expect(page.getByText("No orders yet")).toBeVisible();

    await page.getByRole("button", { name: /Other/ }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await signIn(page, "admin");
    await visit(page, "/orders/SS-20261110-DEMO4");
    await expect(page.getByRole("heading", { level: 1, name: "Order SS-20261110-DEMO4" })).toBeVisible();
  });

  test("saved addresses can be added, made default and deleted", async ({ page }) => {
    await signIn(page, "customer");
    await visit(page, "/account/addresses");
    await expect(page.getByText("No saved addresses")).toBeVisible();
    await page.getByRole("button", { name: "Add new address" }).click();
    await page.getByRole("textbox", { name: "Address", exact: true }).fill("9 Lake Road");
    await page.getByLabel("City").fill("Kochi");
    await page.getByLabel("State").fill("Kerala");
    await page.getByLabel("Postal code").fill("682001");
    await page.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByText(/9 Lake Road, Kochi/)).toBeVisible();
    await expect(page.getByText("Default", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Delete Home address" }).click();
    await expect(page.getByText("No saved addresses")).toBeVisible();
  });
});
