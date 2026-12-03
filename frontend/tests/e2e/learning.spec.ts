import { expect, test } from '@playwright/test';

/** Needs the demo learning content (DEMO_SEED_ENABLED=true); otherwise reported as skipped. */
test('a student opens a track, completes a lesson and the progress survives a reload', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Learner');
  await page.getByLabel('Email').fill(`e2e-learn-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto('/learn');
  await expect(page.getByRole('heading', { name: 'Learning tracks' })).toBeVisible();
  const sqlTrack = page.getByRole('link', { name: /SQL and Databases/ }).first();
  const empty = page.getByText('No tracks are published yet.');
  await expect(sqlTrack.or(empty)).toBeVisible();
  test.skip(await empty.isVisible(), 'Demo learning content is not loaded (DEMO_SEED_ENABLED=false)');

  await expect(sqlTrack).toContainText('0 of 2 lessons');
  await sqlTrack.click();
  await page.getByRole('link', { name: /SELECT, WHERE and ORDER BY/ }).first().click();

  await expect(page.getByRole('heading', { level: 1, name: 'SELECT, WHERE and ORDER BY' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as complete' }).click();
  await expect(page.getByRole('button', { name: 'Mark as not complete' })).toBeVisible();

  await page.reload();
  await expect(page.getByText('You completed this lesson.')).toBeVisible();

  await page.getByRole('link', { name: 'Next lesson' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'JOIN and GROUP BY' })).toBeVisible();

  await page.goto('/learn');
  await expect(page.getByRole('link', { name: /SQL and Databases/ }).first()).toContainText('1 of 2 lessons');
});
