import { expect, test } from "@playwright/test";
import { createPlan, schedule } from "../../app/roadmap/plan";
import { questions, report } from "../../app/readiness/engine";

for (const width of [360, 1280]) {
  test(`preparation shortcuts fit and navigate at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("branded-loader")).toHaveCount(0);
    const guide = page.getByRole("region", { name: "Plan your placement preparation" });
    const start = guide.getByRole("link", { name: /Find your starting point/ });
    const resume = guide.getByRole("link", { name: /Continue your study plan/ });
    const review = guide.getByRole("link", { name: /Practise and review/ });
    await expect(start).toHaveAttribute("href", "/readiness");
    await expect(resume).toHaveAttribute("href", "/roadmap");
    await expect(review).toHaveAttribute("href", "/study");
    for (const link of [start, resume, review]) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await guide.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await start.focus();
    await page.keyboard.press("Tab");
    await expect(resume).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(review).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/study$/);
    await expect(page.getByRole("heading", { name: "Study tools" })).toBeVisible();
  });
}

test("new learner can build a roadmap and resume its next unfinished task from home", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const guide = page.getByRole("region", { name: "Plan your placement preparation" });
  await guide.getByRole("link", { name: /Find your starting point/ }).click();
  await page.getByRole("button", { name: "Start assessment" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Review and submit" }).click();
  await page.getByRole("button", { name: "Confirm submission" }).click();
  await page.getByRole("button", { name: "Create roadmap" }).click();
  await expect(page.getByText("0 of 7 days complete")).toBeVisible();
  await page.getByRole("checkbox", { name: "Complete day 1", exact: true }).check();
  await expect(page.getByText("1 of 7 days complete")).toBeVisible();
  await page.goto("/");
  await guide.getByRole("link", { name: /Continue your study plan/ }).click();
  const plan = page.getByRole("region", { name: "Preparation roadmap" });
  await expect(plan.getByText(/Next up · Day 2/)).toBeVisible();
  const next = plan.getByRole("link", { name: "Start next session" });
  const href = await next.getAttribute("href");
  expect(href).toMatch(/^\/practice\//);
  const dayTwo = plan.locator("li").nth(1).getByRole("link");
  await expect(dayTwo).toHaveAttribute("href", href!);
  expect((await next.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await next.click();
  await expect(page).toHaveURL(new URL(href!, page.url()).href);
  await page.goto("/roadmap");
  await expect(plan.getByText("1 of 7 days complete")).toBeVisible();
});

test("completed plans lead to study tools and do not claim another session", async ({ page }) => {
  const plan = createPlan(report(questions.map(q => q.answer)), 7, 100);
  plan.done = schedule(plan).map(session => session.day);
  await page.goto("/roadmap");
  await page.evaluate(value => localStorage.setItem("openflow.roadmap.v1:guest", value), JSON.stringify(plan));
  await page.reload();
  const roadmap = page.getByRole("region", { name: "Preparation roadmap" });
  await expect(roadmap.getByText("7 of 7 days complete")).toBeVisible();
  await expect(roadmap.getByRole("link", { name: "Start next session" })).toHaveCount(0);
  await roadmap.getByRole("link", { name: "Continue reviewing" }).click();
  await expect(page).toHaveURL(/\/study$/);
});
