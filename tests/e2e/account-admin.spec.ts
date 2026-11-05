import { expect, test } from "@playwright/test";
import { ADMIN, addFirstAvailableToBag, fillCheckout } from "./helpers";

test("customer can register, see orders, and is kept out of admin", async ({ page }) => {
  const phone = `09${String(Date.now()).slice(-8)}`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Test Shopper");
  await page.getByLabel("Phone number").fill(phone);
  await page.getByLabel("Password", { exact: true }).fill("a-good-password");
  await page.getByLabel("Confirm password").fill("a-good-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: /Hello, Test/ })).toBeVisible();

  await addFirstAvailableToBag(page);
  await page.goto("/checkout");
  await fillCheckout(page);
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByRole("heading", { name: "Your order is in." })).toBeVisible();

  await page.goto("/account/orders");
  await expect(page.getByText(/ORD-/).first()).toBeVisible();

  const admin = await page.goto("/admin");
  expect(admin?.status()).toBe(404);
});

test("admin can sign in, see the dashboard and confirm an order", async ({ page }) => {
  await page.goto("/login?next=/admin");
  await page.getByLabel("Phone number or email").fill(ADMIN.phone);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Gross sales")).toBeVisible();

  await page.goto("/admin/orders?status=PENDING_PAYMENT&payment=COD");
  await page.locator("table a[href^='/admin/orders/']").first().click();
  await page.getByRole("button", { name: "Confirm order" }).click();
  await expect(page.getByText("Order updated.")).toBeVisible();
  await expect(page.getByText("Confirmed").first()).toBeVisible();

  await page.goto("/admin/products");
  await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();
  await page.locator("table a[href^='/admin/products/']").first().click();
  await expect(page.getByText("Internal sourcing: never shown to customers")).toBeVisible();
});

test("signed-out visitors are sent to sign in from admin", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=(%2F|\/)admin$/);
});
