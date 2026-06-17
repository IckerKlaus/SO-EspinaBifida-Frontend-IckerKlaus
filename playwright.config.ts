import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const baseURL = (process.env.PLAYWRIGHT_BASE_URL || "https://espinabifida.sbs").trim();
const isProdBaseUrl =
  baseURL === "https://espinabifida.sbs" || baseURL === "https://www.espinabifida.sbs";

const qaseMode = process.env.QASE_MODE?.trim().toLowerCase();
const qaseToken = process.env.PLAYRIGHT_API_KEY?.trim();
const qaseProject = process.env.PLAYRIGHT_PROJECT_CODE?.trim();

const reporter: NonNullable<ReturnType<typeof defineConfig>["reporter"]> = [["list"]];
if (qaseMode === "testops" && qaseToken && qaseProject) {
  reporter.push([
    "playwright-qase-reporter",
    {
      mode: "testops",
      testops: {
        api: { token: qaseToken },
        project: qaseProject,
        run: {
          complete: true,
          title: `Playwright E2E (${baseURL})`,
        },
      },
    },
  ]);
}

export default defineConfig({
  testDir: "tests",
  reporter,
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  expect: {
    timeout: 10_000,
  },
  timeout: 60_000,
  retries: isProdBaseUrl ? 1 : 0,
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});

