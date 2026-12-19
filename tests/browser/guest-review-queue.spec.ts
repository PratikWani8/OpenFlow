import { expect, test } from "@playwright/test";

test.describe("Study guest review queue", () => {
  test("adds, rates Remembered/Again, persists across reload, and removes", async ({ page }) => {
    await page.goto("/study");

    const section = page.getByRole("region", { name: "Guest review queue" });
    await expect(section).toBeVisible();

    // Add first exercise
    await section.getByRole("button", { name: "Add to queue" }).click();
    await expect(section.getByRole("heading", { name: "Due today (1)" })).toBeVisible();

    // Rate Remembered -> moves to Scheduled (1)
    await section.getByRole("button", { name: "Remembered" }).click();
    await expect(section.getByRole("heading", { name: "Due today (0)" })).toBeVisible();
    await expect(section.getByRole("heading", { name: "Scheduled (1)" })).toBeVisible();

    // Reload preserves scheduled state
    await page.reload();
    await expect(section.getByRole("heading", { name: "Scheduled (1)" })).toBeVisible();

    // Remove exercise
    await section.getByRole("button", { name: /Remove from review queue/ }).click();
    await expect(section.getByRole("heading", { name: "Scheduled (0)" })).toBeVisible();
  });
});

test("missed guest quiz returns unanswered tomorrow and advances on recall", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 12));
  await page.goto("/practice/sql-join");
  await page.getByRole("radio", { name: "INNER JOIN" }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("link", { name: "2026-12-21" })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("radio", { name: "LEFT JOIN" }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("link", { name: "2026-12-21" })).toBeVisible();
  await page.clock.setFixedTime(new Date(2026, 11, 21, 12));
  await page.reload();
  await expect(page.getByText(/Due for review/)).toBeVisible();
  await expect(page.getByText(/Answer · LEFT JOIN/)).toHaveCount(0);
  await page.getByRole("radio", { name: "LEFT JOIN" }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("link", { name: "2026-12-24" })).toBeVisible();
});
