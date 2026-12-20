// Run with: npx playwright test -c tests/account/playwright.config.ts
import { defineConfig } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../..");
const fixture = resolve(root, "build/account-test");
const url = "http://127.0.0.1:3201/account";

export default defineConfig({
  workers: 1,
  outputDir: resolve(root, "test-results/account"),
  use: {
    baseURL: url,
    viewport: { width: 360, height: 780 },
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      args: ["--no-zygote", "--no-proxy-server"],
    } : undefined,
  },
  webServer: {
    cwd: root,
    command: "npx --no-install next dev build/account-test --hostname 127.0.0.1 --port 3201",
    url,
    env: { NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_GITHUB_SIGN_IN: "true", NEXT_PUBLIC_GOOGLE_SIGN_IN: "true",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3201", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-only" },
  },
});

// Keep the fake client out of production builds and the guest-mode browser suite.
if (process.env.TEST_WORKER_INDEX === undefined) {
  mkdirSync(resolve(fixture, "app/account"), { recursive: true });
  mkdirSync(resolve(fixture, "lib"), { recursive: true });
  for (const file of ["app/account/page.tsx", "app/layout.tsx", "app/flow-mark.tsx", "app/branded-loader.tsx", "app/branded-loader.module.css", "app/globals.css", "tsconfig.json"]) {
    copyFileSync(resolve(root, file), resolve(fixture, file));
  }
  for (const folder of ["app/study", "app/practice/[id]", "components/study", "app/achievements", "generated", "app/roadmap", "app/readiness", "app/mistakes"]) {
    mkdirSync(resolve(fixture, folder), { recursive: true });
  }
  for (const file of [
    "lib/account-reviews.ts", "lib/learning-insights.ts", "app/achievements/usePracticeBadges.ts",
    "app/practice/[id]/page.tsx", "app/practice/[id]/exercise.tsx",
    "app/study/page.tsx", "app/study/study-tools.tsx", "app/study/study-tools.module.css",
    "components/study/AccountReviews.tsx", "components/study/GuestReviewQueue.tsx",
    "components/study/GuestReviewQueue.module.css", "components/study/LearningInsights.tsx",
    "components/study/LearningInsights.module.css",
    "app/achievements/page.tsx", "app/achievements/account-history.ts", "app/achievements/rules.ts",
    "app/achievements/badges.module.css", "lib/catalog.ts", "lib/progress.ts", "lib/guest-progress.ts",
    "app/roadmap/page.tsx", "app/roadmap/Roadmap.tsx", "app/roadmap/plan.ts", "app/roadmap/roadmap.module.css",
    "app/readiness/engine.ts", "app/readiness/questions.ts", "lib/review-queue.ts", "lib/study-items.ts",
    "app/mistakes/Editor.tsx", "app/mistakes/entries.ts", "app/mistakes/page.tsx", "app/mistakes/notebook.module.css",
    "generated/dsa.json", "generated/aptitude.json", "generated/cs.json",
  ]) {
    copyFileSync(resolve(root, file), resolve(fixture, file));
  }
  copyFileSync(resolve(__dirname, "mock-account.jsx"), resolve(fixture, "lib/account.jsx"));
}
