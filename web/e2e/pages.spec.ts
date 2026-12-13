import { test, expect } from "@playwright/test";
import { SEED, signIn, trackErrors } from "./helpers";

// Spec 017 · one smoke test per page, served by Astro with the same path (REQ-OPS-25).
const PUBLIC = [
  { path: "/", heading: /Your choice/ },
  { path: "/about", heading: /About/ },
  { path: "/education", heading: /Knowledge for/ },
  { path: "/products", heading: /Products/ },
  { path: "/sign-in", heading: /Welcome/ },
];

for (const { path, heading } of PUBLIC) {
  test(`REQ-OPS-25: ${path} renders with no page errors`, async ({ page }) => {
    const errors = trackErrors(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(heading);
    await expect(page.locator("header").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
}

test("REQ-CAT-11: the catalog lists products and opens a product page", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/products");
  const first = page.locator('a[href^="/products/"]').first();
  await expect(first).toBeVisible();
  const href = await first.getAttribute("href");
  await page.goto(href!);
  await expect(page.getByRole("heading", { level: 1 }).first()).not.toBeEmpty();
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("REQ-CAT-11: the catalog sorts by price, lowest first", async ({ page }) => {
  await page.goto("/products");
  await expect(page.locator('a[href^="/products/"]').first()).toBeVisible();
  const response = page.waitForResponse((r) => r.url().includes("/api/products") && r.url().includes("sort=price_asc"));
  await page.locator("select").filter({ has: page.locator('option[value="price_asc"]') }).selectOption("price_asc");
  const res = await response;
  expect(res.status()).toBe(200);
  const body = await res.json();
  const list: { price: number | string }[] = Array.isArray(body) ? body : (body.data ?? body.products ?? []);
  const prices = list.map((p) => Number(p.price));
  expect(prices.length).toBeGreaterThan(1);
  expect(prices).toEqual([...prices].sort((x, y) => x - y));
});

test("REQ-OPS-26: signing in through the UI sets the session and opens /profile", async ({ page, context }) => {
  const errors = trackErrors(page);
  await signIn(page, SEED.customer, "/profile");
  const names = (await context.cookies()).map((c) => c.name);
  expect(names).toEqual(expect.arrayContaining(["token", "refresh"]));
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(SEED.customer.name);
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("REQ-OPS-25: a signed-in CUSTOMER sees /ai-scan", async ({ page }) => {
  await signIn(page, SEED.customer, "/ai-scan");
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(/EcoScan/);
});

test("REQ-OPS-25: a signed-in ADMIN sees /dashboard", async ({ page }) => {
  const errors = trackErrors(page);
  await signIn(page, SEED.admin, "/dashboard");
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText("Products");
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});
