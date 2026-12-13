import { expect, type Page } from "@playwright/test";

export const SEED = {
  admin: { email: "admin@ecoplace.com", name: "Main Admin" },
  customer: { email: "john@customer.com", name: "John Smith" },
};

export function seedPassword(): string {
  const p = process.env.SEED_USER_PASSWORD;
  if (!p) throw new Error("SEED_USER_PASSWORD must be set (the database must be seeded)");
  return p;
}

/** Collects uncaught page errors and console errors; assert on it at the end of a test. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // An HTTP error status the app handles (e.g. 401 from /api/auth/me for a visitor)
    // is logged by the browser as "Failed to load resource"; that is not a page error.
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) {
      errors.push(`console: ${m.text()}`);
    }
  });
  return errors;
}

/** Signs in through the real form and waits for the redirect target. */
export async function signIn(page: Page, who: { email: string }, next = "/profile") {
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  await page.locator('input[type="email"]').fill(who.email);
  await page.locator('input[type="password"]').first().fill(seedPassword());
  await page.locator('button[type="submit"]').click();
  // bcrypt makes login take a moment.
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[/]/g, "\\/")}$`), { timeout: 15_000 });
}
