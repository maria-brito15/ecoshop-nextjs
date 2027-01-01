import { test, expect } from "@playwright/test";
import { SEED, signIn } from "./helpers";

// Spec 017 · REQ-CONT-06 (static pages work without JS) and REQ-CONT-07 (motion animations).
const STATIC = [
  { path: "/", text: "Read the label first" },
  { path: "/about", text: "Academic project" },
  { path: "/education", text: "Understand how your choices impact the planet" },
];

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const { path, text } of STATIC) {
    test(`REQ-CONT-06: ${path} is server-rendered and its content is visible`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText(text).first()).toBeVisible();
      const hidden = await page.$$eval(".animate-on-scroll, [data-reveal]", (els) =>
        els.filter((el) => getComputedStyle(el).opacity !== "1").length,
      );
      expect(hidden).toBe(0);
    });
  }
});

test("REQ-CONT-07: scroll-in elements animate to fully visible", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator(".animate-on-scroll").first();
  await expect(hero).toHaveClass(/visible/);
  await expect.poll(() => hero.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  // Elements below the fold animate once scrolled into view.
  const last = page.locator(".animate-on-scroll").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toHaveClass(/visible/);
});

test("REQ-CONT-07: product cards animate in", async ({ page }) => {
  await page.goto("/products");
  const card = page.locator("[data-reveal]").first();
  await expect.poll(() => card.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
});

test("REQ-CONT-07: the chat panel opens and closes with an animation", async ({ page }) => {
  // The chat is only offered to signed-in users (spec 004).
  await signIn(page, SEED.customer, "/profile");
  await page.goto("/");
  await page.getByRole("button", { name: "Open sustainability chat" }).click();
  const panel = page.getByText("Sustainability Chat");
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "Close chat" }).first().click();
  await expect(panel).toHaveCount(0);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("REQ-CONT-07: content is shown at once, with no animation", async ({ page }) => {
    await page.goto("/");
    const all = page.locator(".animate-on-scroll");
    await expect(all.first()).toHaveClass(/visible/);
    const notVisible = await all.evaluateAll((els) => els.filter((el) => !el.classList.contains("visible")).length);
    expect(notVisible).toBe(0);
  });
});
