import { expect, type Page } from "@playwright/test";

export const ADMIN = { phone: process.env.ADMIN_PHONE ?? "0911000000", password: process.env.ADMIN_PASSWORD ?? "change-me-please" };

/** Opens a product, picks the first size that is in stock and adds it to the bag. */
export async function addFirstAvailableToBag(page: Page, path = "/women") {
  await page.goto(path);
  await page.locator("main article a[href^='/products/']").first().click();
  await expect(page.locator("#product-title")).toBeVisible();
  const size = page.locator("fieldset:has(legend:text-matches('^Size', 'i')) label.cursor-pointer").first();
  await size.click();
  await page.locator("#purchase form button[type=submit]:has-text('Add to bag')").first().click();
  await expect(page.getByRole("status").filter({ hasText: /added/i })).toBeVisible();
  return (await page.locator("#product-title").textContent())?.trim() ?? "";
}

export async function fillCheckout(page: Page) {
  await page.getByLabel("Full name").fill("E2E Customer");
  // A fresh number per order: unconfirmed orders are capped per phone.
  await page.getByLabel("Phone number").fill(`09${String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8)}`);
  await page.getByLabel("Sub-city / area").selectOption({ label: "Bole, Addis Ababa" });
  await page.getByLabel("Detailed address").fill("Near the test landmark, house 12");
}
