import { test, expect, visit } from "./fixtures/test.js";

const panel = (page) => page.getByRole("dialog", { name: "Shopping assistant" });
const input = (page) => page.getByLabel("Message the shopping assistant");
const lastResults = (page) => panel(page).getByRole("list", { name: "Suggested products" }).last();

async function openAssistant(page) {
  await visit(page, "/");
  await page.getByRole("button", { name: "Open shopping assistant" }).click();
  await expect(panel(page)).toBeVisible();
}
async function say(page, text) {
  await input(page).fill(text);
  await input(page).press("Enter");
}

test.describe("11. AI assistant conversation", () => {
  test("opens, explains that it is rule-based, and answers a starter prompt with numbered products", async ({ page }) => {
    await openAssistant(page);
    await expect(input(page)).toBeFocused();
    await expect(panel(page).getByText("Rule-based, not a live AI model")).toBeVisible();
    await panel(page).getByRole("button", { name: "About this assistant" }).click();
    await expect(page.getByText("This shopping assistant uses rule-based intent recognition and product filtering. It does not currently use a live large language model.")).toBeVisible();

    await panel(page).getByRole("button", { name: "Show me smartphones under 30000 rupees" }).click();
    await expect(page.getByText("I found 4 smartphones under ₹30,000, best rated first.")).toBeVisible();
    await expect(panel(page).getByText("Understood:")).toBeVisible();
    const items = lastResults(page).getByRole("listitem");
    await expect(items).toHaveCount(4);
    await expect(items.first()).toContainText("Boreal X"); // best rated first
    await expect(items.first()).toContainText("₹21,000");
  });

  test("understands headphones, a rating and colour", async ({ page }) => {
    await openAssistant(page);
    await say(page, "Headphones under 5000 with good ratings");
    await expect(page.getByText(/I found 2 headphones under ₹5,000, rated 4★ or more/)).toBeVisible();
    await expect(lastResults(page).getByRole("listitem")).toHaveCount(2);
    await say(page, "Sunglasses in blue");
    await expect(page.getByText(/I found 5 sunglasses in blue/)).toBeVisible();
    await say(page, "Show me laptops below 60k");
    await expect(page.getByText(/I found 2 laptops under ₹60,000/)).toBeVisible();
  });

  test("never returns unrelated products for a message it cannot understand", async ({ page }) => {
    await openAssistant(page);
    await say(page, "what is the meaning of life");
    await expect(page.getByText(/not sure I understood/)).toBeVisible();
    await expect(panel(page).getByRole("list", { name: "Suggested products" })).toHaveCount(0);
    await expect(panel(page).getByRole("group", { name: "Suggested replies" }).getByRole("button")).toHaveCount(3);
  });

  test("a product can be added to the cart from the chat", async ({ page }) => {
    await openAssistant(page);
    await say(page, "Show me smartphones under 30000 rupees");
    await panel(page).getByRole("button", { name: "Add Boreal X to cart" }).click();
    await expect(page.getByRole("link", { name: "Cart, 1 items" })).toBeVisible();
  });

  test("keeps the conversation through a reload, clears on request, and closes with Escape", async ({ page }) => {
    await openAssistant(page);
    await say(page, "Show me smartphones under 30000 rupees");
    await expect(page.getByText(/I found 4 smartphones/)).toBeVisible();

    await page.reload();
    await page.waitForSelector('html[data-app-ready="true"]');
    await page.getByRole("button", { name: "Open shopping assistant" }).click();
    await expect(panel(page).getByText("Show me smartphones under 30000 rupees").first()).toBeVisible();
    await expect(page.getByText(/I found 4 smartphones/)).toBeVisible();

    await panel(page).getByRole("button", { name: "Clear chat" }).click();
    await expect(panel(page).getByRole("group", { name: "Starter prompts" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Open shopping assistant" })).toBeFocused();
  });

  test("opens from the home page entry point", async ({ page }) => {
    await visit(page, "/");
    await page.getByRole("button", { name: "Chat with the assistant" }).click();
    await expect(panel(page)).toBeVisible();
  });
});

test.describe("12. Assistant refinement", () => {
  test("remembers context across follow-ups: cheaper, better ratings, more like one, new category", async ({ page }) => {
    await openAssistant(page);
    await say(page, "Show me smartphones under 30000 rupees");
    await expect(page.getByText("I found 4 smartphones under ₹30,000, best rated first.")).toBeVisible();

    await say(page, "Show me something cheaper");
    await expect(page.getByText("I found 2 smartphones under ₹18,059, best rated first.")).toBeVisible();
    await expect(lastResults(page).getByRole("listitem")).toHaveCount(2);

    await say(page, "Something with better ratings");
    await expect(page.getByText(/I found 2 smartphones under ₹18,059, rated 4★ or more/)).toBeVisible(); // category and price kept

    await say(page, "Show me more like the first one");
    await expect(page.getByText("Here are products similar to Aster Two.")).toBeVisible();

    await say(page, "Never mind, show me headphones instead");
    await expect(page.getByText(/I found 3 headphones under ₹18,059, rated 4★ or more/)).toBeVisible(); // price and rating kept
  });

  test("suggested follow-up buttons work", async ({ page }) => {
    await openAssistant(page);
    await say(page, "smartphones under 30000");
    await expect(page.getByText(/I found 4 smartphones/)).toBeVisible();
    await panel(page).getByRole("button", { name: "Show me something cheaper" }).click();
    await expect(page.getByText(/I found 2 smartphones under ₹18,059/)).toBeVisible();
  });

  test("explains when a colour cannot be applied instead of ignoring it", async ({ page }) => {
    await openAssistant(page);
    await say(page, "smartphones under 30000");
    await say(page, "only in blue");
    await expect(page.getByText(/I can only filter by colour where the product data lists colours/)).toBeVisible();
  });
});
