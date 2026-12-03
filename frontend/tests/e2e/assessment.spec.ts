import { expect, test } from "@playwright/test";

/**
 * A student passes the SQL platform test and the skill becomes verified.
 * Needs the demo learning content (DEMO_SEED_ENABLED=true); otherwise reported as skipped.
 */
test("a student passes a timed platform test and earns verified evidence", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("E2E Tester");
  await page.getByLabel("Email").fill(`e2e-test-${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.getByRole("link", { name: "Skills", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Skills and tests" }),
  ).toBeVisible();
  const empty = page.getByText("No tests yet");
  const sqlCard = page.getByRole("article", {
    name: "SQL and Databases, Level 1",
  });
  await expect(sqlCard.or(empty)).toBeVisible();
  test.skip(
    await empty.isVisible(),
    "Demo learning content is not loaded (DEMO_SEED_ENABLED=false)",
  );

  await expect(sqlCard.getByText("Not verified yet")).toBeVisible();
  await sqlCard.getByRole("button", { name: "Start test" }).click();
  await expect(sqlCard.getByText("Before you start")).toBeVisible();
  await sqlCard.getByRole("button", { name: "Start now" }).click();

  await expect(page).toHaveURL(/\/tests\/attempts\/[^/]+$/);
  await expect(page.getByRole("timer")).toHaveAccessibleName(
    /Time left: 1[45]:\d\d/,
  );
  await expect(page.getByText("0 of 6 answered")).toBeVisible();

  // The keys come from backend/src/main/resources/demo/learning/sql.yml; the API never returns them.
  const keys = ["b", "c", "b", "b", "a", "a"];
  for (const [index, key] of keys.entries()) {
    await expect(
      page.getByRole("heading", { name: `Question ${index + 1} of 6` }),
    ).toBeVisible();
    await page.keyboard.press(String(key.charCodeAt(0) - 96));
    await expect(page.getByLabel(new RegExp(`Option ${key}:`))).toBeChecked();
    await expect(page.getByText("Saved")).toBeVisible();
    if (index < keys.length - 1) {
      await page.getByRole("button", { name: "Next →" }).click();
    }
  }
  await expect(page.getByText("6 of 6 answered")).toBeVisible();

  // Answers survive a reload: they are saved on the server.
  await page.reload();
  await expect(page.getByText("6 of 6 answered")).toBeVisible();
  await page.getByRole("button", { name: "Question 3, answered" }).click();
  await expect(page.getByLabel(/Option b:/)).toBeChecked();

  await page.getByRole("button", { name: "Submit test" }).click();
  await expect(
    page.getByText("All questions are answered.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Submit now" }).click();

  await expect(page).toHaveURL(/\/result$/);
  await expect(page.getByText("Passed", { exact: true })).toBeVisible();
  await expect(page.getByText("100%")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "SQL and Databases is now verified at level 1",
    }),
  ).toBeVisible();
  await expect(page.getByText("correctOption")).toHaveCount(0);

  await page.getByRole("link", { name: "My skills" }).click();
  const passedCard = page.getByRole("article", {
    name: "SQL and Databases, Level 1",
  });
  await expect(passedCard.getByText("Verified L1")).toBeVisible();
  await expect(passedCard.getByText("Passed", { exact: true })).toBeVisible();
  await expect(
    passedCard.getByRole("button", { name: "Start test" }),
  ).toHaveCount(0);
  await expect(
    page.getByText("SQL and Databases · Level 1 · 100%"),
  ).toBeVisible();
});
