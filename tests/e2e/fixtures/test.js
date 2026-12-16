import { test as base, expect } from "@playwright/test";
import { installMockApi } from "./mock-api.js";

/** `test` with the mock API installed on every page. Import this instead of @playwright/test. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await installMockApi(page);
    await use(page);
  },
});
export { expect };

export const ACCOUNTS = {
  customer: { email: "customer@shopsphere.dev", password: "Customer@123" },
  admin: { email: "admin@shopsphere.dev", password: "Admin@1234" },
};

/** Open a page and wait until the app has hydrated, so clicks are never lost to a half-ready page. */
export async function visit(page, path) {
  await page.goto(path);
  await page.waitForSelector('html[data-app-ready="true"]');
}

/** Sign in through the real login form. */
export async function signIn(page, who = "customer") {
  await visit(page, "/login");
  await page.getByLabel("Email").fill(ACCOUNTS[who].email);
  await page.getByLabel("Password").fill(ACCOUNTS[who].password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => url.pathname === (who === "admin" ? "/admin" : "/"));
}

export async function signOut(page) {
  await page.getByRole("button", { name: /Account|Demo/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Account" })).toBeVisible();
}

/** The product card article for a given product title. */
export const cardFor = (page, title) => page.getByRole("article").filter({ has: page.getByRole("heading", { level: 3, name: title }) });

/** Current prices (INR numbers) of the product cards on the page, in display order. */
export const cardPrices = (page) =>
  page.getByRole("article").evaluateAll((cards) =>
    cards.map((card) => {
      const text = [...card.querySelectorAll("span")].map((s) => s.textContent.trim()).find((t) => /^₹[\d,]+$/.test(t));
      return Number(text.replace(/\D/g, ""));
    }),
  );

/** Add a product to the cart from the catalogue page. */
export async function addToCartFromCatalogue(page, title) {
  await visit(page, "/products");
  await cardFor(page, title).getByRole("button", { name: "Add to cart" }).click();
}

/** Contents of a persisted store, as saved in localStorage. */
export const savedState = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null")?.state ?? null, key);
