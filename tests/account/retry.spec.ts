import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    finishRequest: (outcome: string) => void;
    lastMethod: string;
  }
}

for (const [method, button, feedback] of [
  ["email", "Email me a sign-in link", "send the sign-in link"],
  ["google", "Continue with Google", "start Google sign-in"],
  ["github", "Continue with GitHub", "start GitHub sign-in"],
  ["logout", "Sign out of this browser", "sign you out"],
]) {
  test(method + " can be retried after a rejection", async ({ page }) => {
    await page.route("**/auth/v1/settings", route => route.fulfill({
      json: { external: { github: true, google: true } },
    }));
    const errors: Error[] = [];
    page.on("pageerror", error => errors.push(error));
    await page.goto(method === "logout" ? "/account?signed-in" : "/account");
    const action = page.getByRole("button", { name: button });
    const status = page.locator("main").getByRole("status");
    await expect(action).toBeEnabled();
    await expect(status).toHaveText("");
    if (method === "email") await page.getByLabel("Email address").fill("test@example.com");
    for (const outcome of ["reject", "error", "success"]) {
      await action.press("Enter");
      await expect(action).toBeDisabled();
      await expect(status).toHaveText("");
      expect(await page.evaluate(() => window.lastMethod)).toBe(method);
      await page.evaluate(value => window.finishRequest(value), outcome);
      await expect(action).toBeEnabled();
      if (outcome === "reject") {
        await expect(status).toHaveText("We couldn’t " + feedback + ". Please try again.");
        await expect(page.locator("body")).not.toContainText("private diagnostic");
        if (method !== "logout") {
          await expect(page.getByRole("link", { name: "Practice as a guest" })).toHaveAttribute("href", "/dashboard");
        }
        await page.screenshot({ path: test.info().outputPath(method + "-retry.png"), fullPage: true });
      } else if (outcome === "error") {
        await expect(status).toHaveText("Please wait before retrying.");
      } else {
        await expect(status).toHaveText(method === "email"
          ? "Check your inbox and open the sign-in link in this browser." : "");
      }
    }
    expect(errors).toEqual([]);
  });
}

test("show only providers enabled by Supabase and keep email when discovery fails", async ({ page }) => {
  let offline = false;
  await page.route("**/auth/v1/settings", route => offline
    ? route.fulfill({ status: 503 })
    : route.fulfill({ json: { external: { github: false, google: true, other: true } } }));
  await page.goto("/account");
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toHaveCount(0);
  offline = true;
  const response = page.waitForResponse(r => r.url().endsWith("/auth/v1/settings") && r.status() === 503);
  await page.reload();
  await response;
  await expect(page.getByRole("group", { name: "Social sign-in" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Email me a sign-in link" })).toBeEnabled();
  await expect(page.getByRole("link", { name: "Practice as a guest" })).toBeVisible();
});
