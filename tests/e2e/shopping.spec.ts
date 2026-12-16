import { expect, test } from "@playwright/test";
import { addFirstAvailableToBag, fillCheckout } from "./helpers";

test("home page shows the brand promise and real catalogue sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contemporary fashion. Thoughtfully selected. Made accessible.");
  await expect(page.getByRole("heading", { name: "New arrivals" })).toBeVisible();
  await expect(page.locator("main article").first()).toBeVisible();
});

test("listing filters change results and show removable chips", async ({ page }) => {
  await page.goto("/men?size=M&availability=in-stock");
  await expect(page.getByRole("list", { name: "Active filters" })).toContainText("Size M");
  const withFilter = await page.locator("main article").count();
  expect(withFilter).toBeGreaterThan(0);
  await page.goto("/men/trousers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/trousers/i);
  const names = await page.locator("main article h3").allTextContents();
  expect(names.every((n) => /trouser|chino/i.test(n))).toBe(true);
  await page.goto("/shop?sort=price-asc");
  const prices = (await page.locator("main article a[aria-label]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? "")))
    .map((l) => Number(l.match(/([\d,]+) birr/)?.[1].replace(/,/g, "")));
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

test("search finds products by name", async ({ page }) => {
  await page.goto("/search?q=linen");
  await expect(page.locator("main article").first()).toBeVisible();
  await page.goto("/search?q=zzzznothing");
  await expect(page.getByText(/Nothing found/)).toBeVisible();
});

test("product page shows measurements or an honest message, and never the supplier", async ({ page }) => {
  await page.goto("/products/womens-relaxed-linen-shirt");
  const sizeFitTable = page.locator("details", { hasText: "Size & fit" });
  await sizeFitTable.locator("summary").click();
  await expect(sizeFitTable.getByRole("table")).toContainText("Chest");
  const html = await page.content();
  expect(html).not.toMatch(/Sample Atelier|Sample Imports|Sample Knit|consignment|wholesale|supplier/i);

  await page.goto("/products/womens-ribbed-knit-top");
  const sizeFit = page.locator("details", { hasText: "Size & fit" });
  await sizeFit.locator("summary").click();
  await expect(sizeFit.getByText("We have not measured this item yet")).toBeVisible();
});

test("add to bag requires a size", async ({ page }) => {
  await page.goto("/products/mens-oxford-button-down-shirt");
  await page.locator("#purchase form button:has-text('Add to bag')").first().click();
  await expect(page.getByText("Please select a size.")).toBeVisible();
});

test("guest checkout with pay on delivery", async ({ page }) => {
  const name = await addFirstAvailableToBag(page);
  await page.goto("/cart");
  await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();
  await fillCheckout(page);
  await expect(page.getByText(/Delivery to Bole/)).toBeVisible();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByRole("heading", { name: "Your order is in." })).toBeVisible();
  await expect(page.getByText(/Order ORD-/)).toBeVisible();
  // Bag is empty afterwards.
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: "Your bag is empty" })).toBeVisible();
});

test("online payment is confirmed only after the provider says so", async ({ page }) => {
  await addFirstAvailableToBag(page, "/men");
  await page.goto("/checkout");
  await fillCheckout(page);
  await page.getByText("Test payment (development)").click();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByRole("heading", { name: "Test payment" })).toBeVisible();
  await page.getByRole("button", { name: "Simulate successful payment" }).click();
  await expect(page.getByText("Your payment has been verified.", { exact: false })).toBeVisible();
});

test("failed online payment can be retried", async ({ page }) => {
  await addFirstAvailableToBag(page, "/men");
  await page.goto("/checkout");
  await fillCheckout(page);
  await page.getByText("Test payment (development)").click();
  await page.getByRole("button", { name: "Place order" }).click();
  await page.getByRole("button", { name: "Simulate failed payment" }).click();
  await expect(page.getByText(/did not go through/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay now" })).toBeVisible();
});

test("an order link without the right token is not viewable", async ({ page }) => {
  const res = await page.goto("/orders/ORD-AAAAAA?t=wrong-token-wrong-token");
  expect(res?.status()).toBe(404);
});
