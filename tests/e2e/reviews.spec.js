import { test, expect, signIn, visit } from "./fixtures/test.js";

const reviews = (page) => page.getByRole("list", { name: "Reviews" }).getByRole("listitem");
const stars = (page, n) => page.locator("label", { hasText: new RegExp(`^${n} stars?$`) });
// Exact: "Delete your review" (a button's accessible name) would otherwise match a substring search.
const reviewBox = (page) => page.getByLabel("Your review", { exact: true });

test.describe("Product reviews", () => {
  test("shows the rating summary, distribution and verified-purchase badges derived from orders", async ({ page }) => {
    await visit(page, "/products/1");
    await expect(page.getByRole("heading", { name: "Customer reviews" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Rating distribution" }).getByRole("listitem")).toHaveCount(5);
    await expect(reviews(page).filter({ hasText: "Meera K." })).toContainText("Verified purchase"); // mock purchase record
    await expect(reviews(page).filter({ hasText: "Arun P." })).not.toContainText("Verified purchase");
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible(); // guests cannot post
    await expect(reviewBox(page)).toHaveCount(0);
  });

  test("sorts reviews", async ({ page }) => {
    await visit(page, "/products/1");
    const sort = page.getByLabel("Sort reviews");
    await sort.selectOption("Highest rated");
    await expect(reviews(page).first()).toContainText("5 out of 5 stars");
    await sort.selectOption("Lowest rated");
    await expect(reviews(page).first()).toContainText("2 out of 5 stars");
  });

  test("votes helpful once and can change or withdraw the vote", async ({ page }) => {
    await visit(page, "/products/1");
    const first = reviews(page).first();
    const helpful = first.getByRole("button", { name: /^Helpful, / });
    const before = Number((await helpful.getAttribute("aria-label")).match(/\d+/)[0]);
    await helpful.click();
    await expect(helpful).toHaveAttribute("aria-pressed", "true");
    await expect(helpful).toHaveAccessibleName(`Helpful, ${before + 1}`);
    await helpful.click();
    await expect(helpful).toHaveAccessibleName(`Helpful, ${before}`);
  });

  test("a customer validates, posts, edits and deletes a review, marked verified when they bought the product", async ({ page }) => {
    await signIn(page, "customer");
    await visit(page, "/products/2"); // the demo customer has ordered this product but not reviewed it
    await page.getByRole("button", { name: "Submit review" }).click();
    await expect(page.getByText("Choose a rating from 1 to 5.")).toBeVisible();
    await expect(page.getByText("Write at least 10 characters.")).toBeVisible();

    await stars(page, 4).click();
    await reviewBox(page).fill("Great phone for the price");
    await page.getByRole("button", { name: "Submit review" }).click();
    await expect(page.getByText(/Your review was posted/)).toBeVisible();
    const mine = reviews(page).filter({ hasText: "Your review" });
    await expect(mine).toContainText("Verified purchase");
    await expect(mine).toContainText("Great phone for the price");
    await expect(page.getByText("You have reviewed this product.")).toBeVisible(); // one review per customer

    await page.getByRole("button", { name: "Edit your review" }).click();
    await reviewBox(page).fill("Still great after a month of use");
    await stars(page, 5).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Your review was updated.")).toBeVisible();
    await expect(reviews(page).filter({ hasText: "Your review" })).toContainText("Still great after a month of use");

    await visit(page, "/account/reviews");
    await expect(page.getByRole("list", { name: "Your reviews" })).toContainText("Still great after a month of use");
    await page.getByRole("button", { name: /^Remove your review of/ }).click();
    await page.getByRole("button", { name: "Yes, remove" }).click();
    await expect(page.getByText("No reviews yet")).toBeVisible();
  });

  test("review text is shown as plain text and never runs", async ({ page }) => {
    const dialogs = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      d.dismiss();
    });
    await signIn(page, "customer");
    await visit(page, "/products/12");
    await stars(page, 3).click();
    await reviewBox(page).fill("<img src=x onerror=alert(1)> <b>bold</b>");
    await page.getByRole("button", { name: "Submit review" }).click();
    const mine = reviews(page).filter({ hasText: "Your review" });
    await expect(mine).toContainText("<img src=x onerror=alert(1)> <b>bold</b>");
    await expect(mine.locator("img, b")).toHaveCount(0);
    expect(dialogs).toEqual([]);
    await expect(mine).not.toContainText("Verified purchase"); // no order for this product
  });

  test("an administrator can moderate customer reviews but not post", async ({ page }) => {
    await signIn(page, "admin");
    await visit(page, "/products/1");
    await expect(page.getByText(/moderate reviews and cannot post/)).toBeVisible();
    await page.getByRole("button", { name: /Remove review by Arun P\./ }).click();
    await page.getByRole("button", { name: "Yes, remove" }).click();
    await expect(reviews(page).filter({ hasText: "Arun P." })).toHaveCount(0);
  });
});
