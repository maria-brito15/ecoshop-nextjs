import { test, expect, type APIRequestContext } from "@playwright/test";
import { accessToken } from "./session";

// Spec 017 · REQ-AUTZ-09: the Astro server applies config/protected-routes.ts to pages,
// with the same outcomes as the Next middleware.
const noFollow = { maxRedirects: 0 } as const;

async function get(request: APIRequestContext, path: string, cookie?: string) {
  return request.get(path, { ...noFollow, headers: cookie ? { cookie } : {} });
}

for (const path of ["/profile", "/ai-scan", "/dashboard"]) {
  test(`REQ-AUTZ-09: anonymous ${path} redirects to sign-in with next`, async ({ request }) => {
    const res = await get(request, `${path}?tab=x`);
    expect(res.status()).toBe(302);
    expect(res.headers()["location"]).toMatch(
      new RegExp(`/sign-in\\?next=${encodeURIComponent(path).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`),
    );
  });

  test(`REQ-AUTZ-09: ${path} with only a refresh cookie redirects to the refresh endpoint`, async ({ request }) => {
    const res = await get(request, `${path}?tab=x`, "refresh=opaque-value");
    expect(res.status()).toBe(302);
    expect(res.headers()["location"]).toContain(
      `/api/auth/refresh?next=${encodeURIComponent(`${path}?tab=x`)}`,
    );
  });
}

test("REQ-AUTZ-09: a CUSTOMER opening /dashboard is sent to the home page", async ({ request }) => {
  const res = await get(request, "/dashboard", `token=${await accessToken("CUSTOMER")}`);
  expect(res.status()).toBe(302);
  expect(new URL(res.headers()["location"], "http://x").pathname).toBe("/");
});

test("REQ-AUTZ-09: a CUSTOMER may open /profile and /ai-scan", async ({ request }) => {
  const cookie = `token=${await accessToken("CUSTOMER")}`;
  for (const path of ["/profile", "/ai-scan"]) {
    const res = await get(request, path, cookie);
    expect(res.status(), path).toBe(200);
  }
});

test("REQ-AUTZ-09: an ADMIN may open /dashboard", async ({ request }) => {
  const res = await get(request, "/dashboard", `token=${await accessToken("ADMIN")}`);
  expect(res.status()).toBe(200);
});

test("REQ-AUTZ-09: a tampered token counts as no session", async ({ request }) => {
  const token = await accessToken("ADMIN");
  const res = await get(request, "/dashboard", `token=${token.slice(0, -2)}xx`);
  expect(res.status()).toBe(302);
  expect(res.headers()["location"]).toContain("/sign-in?next=%2Fdashboard");
});

test("REQ-AUTZ-09: public pages need no session", async ({ request }) => {
  const res = await get(request, "/");
  expect(res.status()).toBe(200);
});
