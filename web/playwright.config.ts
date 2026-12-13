import { defineConfig } from "@playwright/test";

// Runs against a local stack: Astro on :3000 (public) and Next on :3001 (internal API).
// Start the stack first (see docs/guides/run-and-test.md); BASE_URL overrides the target.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000" },
});
