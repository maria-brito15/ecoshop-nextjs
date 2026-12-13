import { test, expect } from "@playwright/test";

test("REQ-OPS-25: the Astro app serves the home path", async ({ request }) => {
  const res = await request.get("/");
  expect(res.status()).toBe(200);
});
