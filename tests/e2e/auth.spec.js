import { test, expect, signIn, visit } from "./fixtures/test.js";

test.describe("1. Registration and login", () => {
  test("a new customer registers, is signed in, signs out and signs back in", async ({ page }) => {
    await visit(page, "/register");
    await page.getByLabel("Full name").fill("Jane Tester");
    await page.getByLabel("Email").fill("jane.tester@example.com");
    await page.getByLabel("Mobile number").fill("9876543210");
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    await expect(page.getByRole("button", { name: /Jane/ })).toBeVisible();

    await page.getByRole("button", { name: /Jane/ }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("button", { name: "Account" })).toBeVisible();

    await visit(page, "/login");
    await page.getByLabel("Email").fill("jane.tester@example.com");
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: /Jane/ })).toBeVisible();
  });

  test("shows validation errors and refuses a duplicate email", async ({ page }) => {
    await visit(page, "/register");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your full name.")).toBeVisible();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await expect(page.getByText("Enter a valid 10-digit mobile number.")).toBeVisible();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();

    await page.getByLabel("Full name").fill("Dup User");
    await page.getByLabel("Email").fill("customer@shopsphere.dev");
    await page.getByLabel("Mobile number").fill("9876543210");
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("An account with this email already exists.")).toBeVisible();
  });

  test("rejects a wrong password without revealing which part was wrong", async ({ page }) => {
    await visit(page, "/login");
    await page.getByLabel("Email").fill("customer@shopsphere.dev");
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toHaveText("Incorrect email or password.");
    await expect(page).toHaveURL(/\/login/);
  });

  test("the demo customer signs in and keeps the session after a reload", async ({ page }) => {
    await signIn(page, "customer");
    await expect(page.getByRole("button", { name: /Demo/ })).toBeVisible();
    await page.reload();
    await page.waitForSelector('html[data-app-ready="true"]');
    await expect(page.getByRole("button", { name: /Demo/ })).toBeVisible();
  });

  test("a guest who opens checkout is sent to sign in, then returned to checkout", async ({ page }) => {
    await visit(page, "/checkout");
    await page.waitForURL(/\/login\?next=%2Fcheckout/);
    await page.getByLabel("Email").fill("customer@shopsphere.dev");
    await page.getByLabel("Password").fill("Customer@123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL((url) => url.pathname === "/checkout");
    await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  });
});
