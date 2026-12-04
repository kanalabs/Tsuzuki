import { defineConfig, devices } from "@playwright/test";

process.loadEnvFile?.(".env.local");
// The app URL must match BETTER_AUTH_URL, or Better Auth rejects the login origin.
const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const port = Number(new URL(baseURL).port || 80);

// Run against a fresh database: `pnpm db:reset && pnpm e2e`. Uses dev payments (no Stripe keys).
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL, ...devices["iPhone 15"], browserName: "chromium", channel: "chrome", locale: "ja-JP" },
  webServer: { command: `pnpm dev --port ${port}`, port, reuseExistingServer: true, timeout: 120_000 },
});
