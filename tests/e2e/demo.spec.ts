import { expect, test } from "@playwright/test";
import { addFirstAvailableToBag, fillCheckout } from "./helpers";

test("demo notice, concept labelling and the About this demo page are shown", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "About this demo" }).first()).toBeVisible();
  await page.goto("/products/tana-structured-shoulder-bag");
  await expect(page.locator("#purchase").getByText(/Concept piece/).first()).toBeVisible();
  await expect(page.getByText(/not available to buy/)).toBeVisible();
  // Accessories have dimensions, not a garment size guide; and no stock-urgency messages in demo mode.
  await expect(page.getByRole("button", { name: /Size guide/ })).toHaveCount(0);
  await expect(page.getByText(/Only \d+ left/)).toHaveCount(0);
  await page.goto("/demo");
  await expect(page.getByRole("heading", { level: 1, name: "About this demo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Photography credits" })).toBeVisible();
});

test("the demo store asks search engines not to index it", async ({ page, request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \/\s*$/m);
  await page.goto("/products/entoto-double-faced-wool-coat");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("accessories department lists only accessories", async ({ page }) => {
  await page.goto("/accessories");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Accessories");
  const names = await page.locator("main article h3").allTextContents();
  expect(names.length).toBeGreaterThan(0);
  expect(names.every((n) => /bag|tote|backpack|sneaker|runner|loafer|heel|belt|watch/i.test(n))).toBe(true);
  await page.goto("/women");
  const women = await page.locator("main article h3").allTextContents();
  expect(women.some((n) => /bag|tote|backpack|sneaker|runner|loafer|heel|belt|watch/i.test(n))).toBe(false);
});

test("checkout is a clearly labelled sandbox and the order says so", async ({ page }) => {
  await addFirstAvailableToBag(page);
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sandbox checkout");
  await expect(page.getByText(/no payment is taken/).first()).toBeVisible();
  await fillCheckout(page);
  await page.getByText("Sandbox order", { exact: true }).click();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByRole("heading", { name: "Your order is in." })).toBeVisible();
  await expect(page.getByText(/Sandbox order from the demonstration store/)).toBeVisible();
});
