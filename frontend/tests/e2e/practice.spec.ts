import { expect, test } from '@playwright/test';

/** Needs the demo learning content (DEMO_SEED_ENABLED=true); otherwise reported as skipped. */
test('a student answers a practice question and sees the explanation', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Practice');
  await page.getByLabel('Email').fill(`e2e-practice-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Practice questions' })).toBeVisible();
  const empty = page.getByText('No practice questions here yet.');
  const sqlFilter = page.getByRole('button', { name: 'SQL and Databases' });
  await expect(sqlFilter.or(empty)).toBeVisible();
  test.skip(await empty.isVisible(), 'Demo learning content is not loaded (DEMO_SEED_ENABLED=false)');

  await sqlFilter.click();
  await expect(page).toHaveURL(/skill=sql/);
  await page.getByRole('link', { name: /filters groups/ }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Multiple choice question' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check answer' })).toBeDisabled();
  await page.getByLabel(/Option a:/).check();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('Not quite.')).toBeVisible();
  await expect(page.getByText('Correct answer')).toBeVisible();

  await page.getByRole('button', { name: 'Try again' }).click();
  // Keyboard shortcuts: "2" picks the second option and Enter checks it.
  await page.keyboard.press('2');
  await expect(page.getByLabel(/Option b:/)).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Correct.', { exact: true })).toBeVisible();

  // Next/previous stay inside the SQL list the student came from.
  await expect(page.getByText(/Question \d+ of \d+/)).toBeVisible();
  await page.getByRole('link', { name: 'Next question' }).click();
  await expect(page).toHaveURL(/\/practice\/[^?]+\?skill=sql/);
  await expect(page.getByRole('link', { name: 'Previous question' })).toBeVisible();
});

test('a coding question opens the code editor with run and submit turned off', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(page.url() || 'http://localhost').origin && page.url() !== 'about:blank') {
      external.push(request.url());
    }
  });
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Coder');
  await page.getByLabel('Email').fill(`e2e-coder-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto('/practice?skill=programming-fundamentals');
  const empty = page.getByText('No practice questions here yet.');
  const coding = page.getByRole('link', { name: /Sum of even numbers/ });
  await expect(coding.or(empty)).toBeVisible();
  test.skip(await empty.isVisible(), 'Demo learning content is not loaded (DEMO_SEED_ENABLED=false)');
  await coding.click();

  await expect(page.getByRole('heading', { name: 'Your solution (python3)' })).toBeVisible();
  // Monaco loads from the app's own bundle, never a CDN.
  const editor = page.getByTestId('code-editor');
  await expect(editor.locator('.monaco-editor')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run code' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Submit for grading' })).toBeDisabled();
  await expect(page.getByText('Run and submit are turned off because the code judge is disabled')).toBeVisible();

  // Typing is kept as a browser-only draft across a reload.
  await editor.locator('.monaco-editor').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('print(sum_even)');
  await expect(page.getByText('Draft saved in this browser.')).toBeVisible();
  await page.waitForTimeout(600);
  await page.reload();
  await expect(editor.locator('.view-lines')).toContainText('print(sum_even)');
  await page.getByRole('button', { name: 'Clear draft' }).click();
  await expect(editor.locator('.view-lines')).not.toContainText('print(sum_even)');
  expect(external).toEqual([]);
});
