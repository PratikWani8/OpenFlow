import { expect, test } from "@playwright/test";

test("a missed quiz syncs to a fresh browser and a due answer stays hidden until saved", async ({ browser }) => {
  let answer: number | undefined;
  let date: string | null = null;
  let fail = false;
  for (const device of [1, 2]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date("2026-12-2" + device + "T12:00:00Z"));
    await page.route("**/fixture-study", route => route.fulfill({ json: { data: [] } }));
    await page.route("**/fixture-evidence", route => route.fulfill({ json: [] }));
    await page.route("**/fixture-reviews", async route => {
      const { answers, where, name, args } = route.request().postDataJSON();
      const exercise_id = "sql-join";
      if (answers) return route.fulfill({ json: { data: answer === undefined ? [] : [{ exercise_id, answer }] } });
      if (where) {
        expect(where.learner_id).toBe("learner-1");
        if (where.exercise_id) expect(where.exercise_id).toBe(exercise_id);
        return route.fulfill({ json: { data: date ? [{ exercise_id, due_date: date }] : [] } });
      }
      expect(name).toBe("record_practice_quiz");
      expect(args).toEqual({ p_learner: "learner-1", p_exercise: exercise_id, p_choice: device === 1 ? 0 : 2, p_correct: device === 2 });
      if (fail) return route.fulfill({ json: { error: { message: "unavailable" } } });
      answer = args.p_choice;
      date = device === 1 ? "2026-12-22" : "2026-12-25";
      await route.fulfill({ json: { data: date } });
    });
    if (device === 2) {
      await page.goto("/study?signed-in");
      const queue = page.getByRole("region", { name: "Account reviews" });
      await expect(queue.getByRole("link", { name: "Keep unmatched applicants" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Guest review queue" })).toHaveCount(0);
    }
    await page.goto("/practice/sql-join?signed-in");
    if (device === 2) {
      await expect(page.getByText(/Due for review/)).toBeVisible();
      await expect(page.getByText(/Answer · LEFT JOIN/)).toHaveCount(0);
    }
    await page.getByRole("radio", { name: device === 1 ? "INNER JOIN" : "LEFT JOIN" }).check();
    const submit = page.getByRole("button", { name: "Check answer" });
    if (device === 2) {
      fail = true;
      await submit.click();
      await expect(page.getByText(/Could not save this answer/)).toBeVisible();
      fail = false;
    }
    await submit.click();
    await expect(page.getByRole("link", { name: device === 1 ? "2026-12-22" : "2026-12-25" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("openflow.study.review-queue.v1"))).toBeNull();
    await context.close();
  }
});
