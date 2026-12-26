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
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/women");
  await page.getByRole("button", { name: /Filter & sort/ }).click();
  await expect(page.getByRole("button", { name: "Show results" })).toBeVisible();
  await page.getByRole("button", { name: "Close filters" }).click();

  await page.goto("/products/langano-wrap-dress");
  await expect(page.locator("div.fixed.bottom-0 button:has-text('Add to bag')")).toBeVisible();
});

test("desktop: mega menu and filter sidebar", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "desktop only");
  await page.goto("/women");
  await expect(page.getByRole("form", { name: "Filter products" })).toBeVisible();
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
