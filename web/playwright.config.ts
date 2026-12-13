import { defineConfig, devices } from "@playwright/test";

// Spec 017. Starts the internal Next API on :3001 and the built Astro server on :3000.
// Needs DATABASE_URL, REDIS_URL, JWT_SECRET and SEED_USER_PASSWORD in the environment,
// with the database migrated and seeded (see docs/guides/run-and-test.md).
// Set BASE_URL to test a stack that is already running instead.
const external = Boolean(process.env.BASE_URL);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 30_000,
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: external
    ? undefined
    : [
        {
          // Production build: `next dev` compiles routes on first hit, which makes timings flaky.
          command: "npm run build && npx next start -p 3001",
          cwd: "..",
          // /api/health answers 503 while a dependency is down, so wait on a plain API route.
          url: "http://127.0.0.1:3001/api/categories",
          reuseExistingServer: !process.env.CI,
          timeout: 300_000,
        },
        {
          command: "npm run build && npm run start",
          url: "http://127.0.0.1:3000/",
          env: { PORT: "3000", API_INTERNAL_URL: "http://127.0.0.1:3001" },
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
        },
      ],
});
