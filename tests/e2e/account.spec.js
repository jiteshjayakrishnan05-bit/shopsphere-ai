import { test, expect, cardFor, signIn, visit } from "./fixtures/test.js";

// A 1x1 transparent PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

test.describe("Customer account", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "customer");
    await visit(page, "/account");
  });

  test("the dashboard links to every section", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Account sections" });
    for (const name of ["Orders", "Wishlist", "Saved addresses", "Recently viewed", "Your reviews", "Recommendation preferences"]) {
      await expect(nav.getByRole("link", { name })).toBeVisible();
    }
    await nav.getByRole("link", { name: "Wishlist" }).click();
    await expect(page).toHaveURL(/\/wishlist$/);
  });

  test("edits the profile with validation, and keeps it after a reload", async ({ page }) => {
    await page.getByRole("button", { name: "Edit profile" }).click();
    await expect(page.getByLabel("Email")).toHaveAttribute("readonly", "");
    await page.getByLabel("Full name").fill("");
    await page.getByLabel("Mobile number").fill("123");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Enter your full name.")).toBeVisible();
    await expect(page.getByText("Enter a valid 10-digit mobile number.")).toBeVisible();

    await page.getByLabel("Full name").fill("Asha Rao");
    await page.getByLabel("Mobile number").fill("9876511111");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Profile saved in this browser.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Asha/ })).toBeVisible(); // the header uses the new first name

    await page.reload();
    await page.waitForSelector('html[data-app-ready="true"]');
    await expect(page.getByText("Asha Rao", { exact: true })).toBeVisible();
  });

  test("uploads and removes a profile photo, and refuses unsafe files", async ({ page }) => {
    const upload = page.getByLabel("Upload profile photo");
    await upload.setInputFiles({ name: "evil.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg onload=alert(1)></svg>") });
    await expect(page.getByRole("alert")).toContainText("Choose a PNG, JPEG or WebP image.");

    await upload.setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("img", { name: "Your profile photo" })).toBeVisible();
    await page.reload();
    await page.waitForSelector('html[data-app-ready="true"]');
    await expect(page.getByRole("img", { name: "Your profile photo" })).toBeVisible(); // kept after a reload
    await page.getByRole("button", { name: "Remove photo" }).click();
    await expect(page.getByRole("img", { name: "Your profile photo" })).toHaveCount(0);
  });

  test("the recently viewed page lists the full history and can clear it", async ({ page }) => {
    for (const [id, title] of [[1, "Aster One"], [9, "Atlas Air 13"], [31, "Glow Lipstick Red"]]) {
      await visit(page, `/products/${id}`);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
    await visit(page, "/account/recently-viewed");
    await expect(page.getByText("3 products")).toBeVisible();
    const titles = await page.getByRole("heading", { level: 3 }).allTextContents();
    expect(titles).toEqual(["Glow Lipstick Red", "Atlas Air 13", "Aster One"]); // most recent first
    await expect(cardFor(page, "Aster One")).toBeVisible();

    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("3 products")).toBeVisible();
    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Yes, clear it" }).click();
    await expect(page.getByText("Nothing viewed yet")).toBeVisible();
  });
});
