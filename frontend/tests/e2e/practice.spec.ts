import { expect, test, type Page } from '@playwright/test';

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

async function openCodingQuestion(page: Page, alias: string) {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Coder');
  await page.getByLabel('Email').fill(`e2e-${alias}-${Date.now()}@example.com`);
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
}

test('a coding question saves custom cases and can use the configured judge', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(page.url() || 'http://localhost').origin && page.url() !== 'about:blank') {
      external.push(request.url());
    }
  });
  await openCodingQuestion(page, 'coder');
  // Monaco loads from the app's own bundle, never a CDN.
  const editor = page.getByTestId('code-editor');
  await expect(editor.locator('.monaco-editor')).toBeVisible();
  const runCode = page.getByRole('button', { name: 'Run code', exact: true });
  const grade = page.getByRole('button', { name: 'Submit for grading' });
  const offline = await page.getByText('Code execution is unavailable.').isVisible();
  await page.getByLabel('Test cases for Run code').selectOption('CUSTOM');
  await page.getByRole('button', { name: 'Add test case' }).click();
  await page.getByLabel('Input 1', { exact: true }).fill('4\n1 2 -4 7\n');
  await page.getByLabel('Check expected output for case 1').check();
  await page.getByLabel('Expected output 1', { exact: true }).fill('-2');

  // Typing is kept as a browser-only draft across a reload.
  await editor.locator('.monaco-editor').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.insertText('input()\nprint(sum(x for x in map(int, input().split()) if x % 2 == 0))');
  await expect(page.getByText('Draft saved in this browser.')).toBeVisible();
  await page.waitForTimeout(600);
  await page.reload();
  await expect(editor.locator('.view-lines')).toContainText('print(sum(');
  await expect(page.getByLabel('Expected output 1', { exact: true })).toHaveValue('-2');
  if (offline) {
    await expect(runCode).toBeDisabled();
    await expect(grade).toBeDisabled();
  } else {
    await runCode.click();
    await expect(page.getByRole('heading', { name: 'Last run' })).toBeVisible();
    await expect(page.getByText('Passed', { exact: true })).toBeVisible();
    await grade.click();
    await expect(page.getByRole('heading', { name: 'All official tests passed' })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Remove test case 1' }).click();
  await expect(page.getByLabel('Input 1', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear draft' }).click();
  await expect(editor.locator('.view-lines')).not.toContainText('print(sum(');
  expect(external).toEqual([]);
});

test('the coding workspace renders judge responses and infrastructure failures from API fixtures', async ({ page }) => {
  await page.route('**/api/v1/practice/questions/*', async (route) => {
    const response = await route.fetch();
    const question = await response.json();
    await route.fulfill({ response, json: { ...question, judgeAvailable: true } });
  });

  let nextStatus = 200;
  await page.route('**/api/v1/practice/questions/*/code-runs', async (route) => {
    const request = route.request();
    expect(request.method()).toBe('POST');
    expect(request.headers()['x-csrf-token']).toBeTruthy();
    expect(request.postDataJSON()).toMatchObject({ source: expect.stringContaining('print(2)') });
    if (nextStatus === 503) {
      expect(request.postDataJSON()).toMatchObject({ mode: 'GRADE' });
      await route.fulfill({ status: 503, json: { code: 'JUDGE_UNAVAILABLE', message: 'Judge unavailable' } });
      return;
    }
    expect(request.postDataJSON()).toMatchObject({ mode: 'CUSTOM', cases: [{ input: '2', expected: '2' }] });
    await route.fulfill({ json: {
      mode: 'CUSTOM', passed: null,
      cases: [{ input: '2', expected: '2', status: 'ACCEPTED', stdout: '2\n', stderr: '', compileOutput: '' }],
    } });
  });

  await openCodingQuestion(page, 'judge-fixture');
  await page.getByTestId('code-editor').locator('.monaco-editor').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.insertText('print(2)');
  await page.getByLabel('Test cases for Run code').selectOption('CUSTOM');
  await page.getByRole('button', { name: 'Add test case' }).click();
  await page.getByLabel('Input 1', { exact: true }).fill('2');
  await page.getByLabel('Check expected output for case 1').check();
  await page.getByLabel('Expected output 1', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByText('Program output')).toBeVisible();
  await expect(page.getByText('Passed', { exact: true })).toBeVisible();

  nextStatus = 503;
  await page.getByRole('button', { name: 'Submit for grading' }).click();
  const alert = page.getByRole('alert').filter({ hasText: 'The code judge could not finish this run.' });
  await expect(alert).toBeVisible();
  await expect(page.getByText('Some official tests failed')).toHaveCount(0);
});
