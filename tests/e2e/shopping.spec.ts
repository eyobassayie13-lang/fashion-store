import { expect, test } from "@playwright/test";
import { addFirstAvailableToBag, fillCheckout } from "./helpers";

test("home page opens with the outfit mixer and shows the brand promise and real catalogue sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Build your outfit");
  await expect(page.getByText("Contemporary fashion. Thoughtfully selected. Made accessible.").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ready-made outfits" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Off Duty" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accessories", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Highland Edit" })).toBeVisible();
  await expect(page.locator("main article").first()).toBeVisible();
  // Every product image on the page loads (no broken images).
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 60)); } });
  const broken = await page.locator("main img").evaluateAll((imgs) => (imgs as HTMLImageElement[]).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  expect(broken).toEqual([]);
});

test("listing filters change results and show removable chips", async ({ page }) => {
  await page.goto("/men?size=M&availability=in-stock");
  await expect(page.getByRole("list", { name: "Active filters" })).toContainText("Size M");
  const withFilter = await page.locator("main article").count();
  expect(withFilter).toBeGreaterThan(0);
  await page.goto("/men/trousers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/trousers/i);
  const names = await page.locator("main article h3").allTextContents();
  expect(names.length).toBeGreaterThan(0);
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
  await page.goto("/products/entoto-double-faced-wool-coat");
  const sizeFitTable = page.locator("details", { hasText: "Size & fit" });
  await sizeFitTable.locator("summary").click();
  await expect(sizeFitTable.getByRole("table")).toContainText("Chest");
  const html = await page.content();
  expect(html).not.toMatch(/Demo Partner|Leather Atelier|Knit Studio|Tailoring Imports|consignment|wholesale|commission|supplier/i);

  await page.goto("/products/abay-ribbed-roll-neck");
  const sizeFit = page.locator("details", { hasText: "Size & fit" });
  await sizeFit.locator("summary").click();
  await expect(sizeFit.getByText("We have not measured this item yet")).toBeVisible();
});

test("outfit mixer: swap a piece, choose sizes and add the whole outfit", async ({ page, isMobile }) => {
  await page.goto("/");
  const mixer = page.locator("#mixer");
  const tops = mixer.getByRole("group", { name: "Tops", exact: true });
  const label = tops.locator("a[href^='/products/']");
  const before = await label.textContent();
  await tops.getByRole("button", { name: "Next: tops" }).click();
  await expect(label).not.toHaveText(before ?? "");
  const top = (await label.locator("span").first().textContent()) ?? "";

  if (isMobile) await mixer.getByRole("button", { name: "Add all" }).click();
  const picker = isMobile ? page.getByRole("dialog") : mixer;
  await expect(picker.getByRole("link", { name: top, exact: true })).toBeVisible();
  // Nothing is added until every piece has a size.
  await picker.getByRole("button", { name: "Add all" }).click();
  await expect(picker.getByText(/Choose a size for/)).toBeVisible();
  for (const sizes of await picker.getByRole("group", { name: /^Size for/ }).all()) await sizes.locator("label.cursor-pointer").first().click();
  await picker.getByRole("button", { name: "Add all" }).click();

  const bag = page.getByRole("dialog", { name: /Your bag/ });
  await expect(bag.getByRole("status")).toHaveText("3 pieces added to your bag.");
  await expect(bag.getByRole("link", { name: top, exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
});

test("outfit mixer: women's and men's clothes never mix", async ({ page }) => {
  await page.goto("/");
  const mixer = page.locator("#mixer");
  const slugs = async (strip: string) =>
    (await mixer.getByRole("group", { name: strip, exact: true }).locator("li img").evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).src).match(/cutouts\/([a-z-]+)\.webp/)?.[1] ?? "")));
  const read = async () => [...(await slugs("Tops")), ...(await slugs("Bottoms"))];

  await expect(mixer.getByRole("radio", { name: "Women" })).toBeChecked();
  const women = await read();
  await mixer.getByText("Men", { exact: true }).click();
  await expect(mixer.getByRole("radio", { name: "Men", exact: true })).toBeChecked();
  const men = await read();
  expect(women).toContain("adaba-ribbed-midi-skirt");
  expect(men).not.toContain("adaba-ribbed-midi-skirt");
  expect(women.filter((s) => men.includes(s))).toEqual([]);
  // Shuffling stays inside the department.
  await mixer.getByRole("button", { name: "Shuffle the outfit" }).locator("visible=true").click();
  await expect(mixer.getByRole("radio", { name: "Men", exact: true })).toBeChecked();
});

test("quick add from a listing, then change and remove it in the bag", async ({ page }) => {
  await page.goto("/men");
  await page.getByRole("button", { name: /^Choose a size for/ }).first().click();
  const sheet = page.getByRole("dialog", { name: "Choose a size" });
  await sheet.getByRole("group", { name: /^Size for/ }).locator("label.cursor-pointer").first().click();
  await sheet.getByRole("button", { name: "Add to bag" }).click();
  const bag = page.getByRole("dialog", { name: /Your bag/ });
  await expect(bag.getByRole("status")).toContainText("Added");
  await bag.getByRole("button", { name: "Increase quantity" }).click();
  await expect(bag.getByRole("heading")).toHaveText(/\(2\)/);
  await bag.getByRole("button", { name: /^Remove/ }).click();
  await expect(bag.getByText("Nothing in here yet.")).toBeVisible();
  // The shopper is still on the same page.
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/men$/);
});

test("search answers while typing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Search", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Search" });
  await panel.getByRole("searchbox").fill("linen");
  await expect(panel.locator("a[href^='/products/']").first()).toBeVisible();
  await panel.getByRole("searchbox").fill("zzzznothing");
  await expect(panel.getByText(/Nothing found/)).toBeVisible();
  await panel.getByRole("searchbox").fill("linen");
  await panel.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/\/search\?q=linen/);
});

test("add to bag requires a size", async ({ page }) => {
  await page.goto("/products/chebera-camel-overcoat");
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
