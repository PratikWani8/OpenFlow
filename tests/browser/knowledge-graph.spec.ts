import { expect, test } from "@playwright/test";

test("knowledge dependency graph renders, filters tracks, searches, and selects topics", async ({ page }) => {
  await page.goto("/knowledge-graph");

  await expect(page.getByRole("heading", { name: "Knowledge dependency graph" })).toBeVisible();
  await expect(page.getByRole("img", { name: "DSA knowledge dependency graph" })).toBeVisible();

  // Details panel displays initial topic
  const panel = page.getByRole("complementary", { name: "Selected topic details" });
  await expect(panel).toBeVisible();

  // Switch to Aptitude track
  await page.getByRole("tab", { name: "Aptitude" }).click();
  await expect(page.getByRole("img", { name: "Aptitude knowledge dependency graph" })).toBeVisible();

  // Search for a DSA topic from Aptitude view and jump to it
  const search = page.getByRole("searchbox", { name: "Search topics" });
  await search.fill("Dynamic programming");
  await page.getByRole("button", { name: /Dynamic programming/i }).click();
  await expect(page.getByRole("img", { name: "DSA knowledge dependency graph" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: "Dynamic programming" })).toBeVisible();

  // Toggle accessible list view
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.getByRole("list", { name: "DSA topics list" })).toBeVisible();
  await page.getByRole("button", { name: "Graph view" }).click();
  await expect(page.getByRole("img", { name: "DSA knowledge dependency graph" })).toBeVisible();

  // Zoom and reset controls
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Reset view" }).click();
});

test("study tools links to knowledge dependency graph", async ({ page }) => {
  await page.goto("/study");
  const link = page.getByRole("link", { name: "Knowledge dependency graph" });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/knowledge-graph$/);
});
