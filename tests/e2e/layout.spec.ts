import { expect, test } from "@playwright/test";

test("no horizontal overflow on key pages", async ({ page }) => {
  for (const path of ["/", "/women", "/products/langano-wrap-dress", "/accessories", "/demo", "/cart", "/login", "/pages/returns"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(1);
  }
});

test("mobile: menu drawer, filter sheet and sticky add-to-bag", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: /menu/i }).click();
  await expect(page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Women", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/women");
  await page.getByRole("button", { name: /^Filter/ }).click();
  await expect(page.getByRole("button", { name: "Show results" })).toBeVisible();
  await page.getByRole("button", { name: "Close filters" }).click();

  await page.goto("/products/langano-wrap-dress");
  await expect(page.locator("div.fixed.bottom-0 button:has-text('Add to bag')")).toBeVisible();
});

test("desktop: main navigation, category links and filters", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "desktop only");
  await page.goto("/women");
  await page.getByRole("navigation", { name: "Categories" }).getByRole("link", { name: "Coats" }).click();
  await expect(page).toHaveURL(/\/women\/coats$/);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Men", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Men");
  await page.getByRole("button", { name: /^Filter/ }).click();
  const filters = page.getByRole("form", { name: "Filter products" });
  await filters.getByText("Knitwear", { exact: true }).click();
  await filters.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL(/category=knitwear/);
  await expect(page.getByRole("list", { name: "Active filters" })).toContainText("Knitwear");
  await page.goto("/women");
  await page.screenshot({ path: "test-results/screens/desktop-women.png", fullPage: false });
  await page.goto("/");
  await page.screenshot({ path: "test-results/screens/desktop-home.png", fullPage: false });
});

test("capture key screens for review", async ({ page }, info) => {
  for (const [name, path] of [["home", "/"], ["listing", "/women"], ["product", "/products/entoto-double-faced-wool-coat"], ["accessories", "/accessories"], ["cart", "/cart"]] as const) {
    await page.goto(path);
    // Scroll through so lazy-loaded images below the fold load before the full-page capture.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `test-results/screens/${info.project.name}-${name}.png`, fullPage: true });
  }
});
