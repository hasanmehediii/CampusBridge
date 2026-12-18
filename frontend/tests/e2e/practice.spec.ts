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

  await expect(page.getByRole('heading', { name: 'Your solution' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Language' })).toHaveValue('python3');
}

test('a coding question saves custom cases and can use the configured judge', async ({ page }) => {
  const external: string[] = [];
  const judgeRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/code-runs')) judgeRequests.push(request.url());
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
  const compareCase = page.getByText('Compare output for case 1 manually', { exact: true });
  const pastedOutput = page.getByRole('textbox', { name: 'Paste your output for case 1', exact: true });
  const compareButton = page.getByRole('button', { name: 'Compare output', exact: true });
  const demo = page.getByText('Seeded demo output for case 1', { exact: true });
  const demoCase = page.locator('details').filter({ has: demo });
  await demo.click();
  await expect(demoCase.getByText('Stored example from the Python 3 reference solution')).toBeVisible();
  await expect(demoCase.locator('pre')).toHaveText(/^6\s*$/);
  expect(judgeRequests).toEqual([]);
  if (offline) {
    await compareCase.click();
    await pastedOutput.fill('6 \n\n');
    await compareButton.click();
    await expect(page.getByText('Output matches')).toBeVisible();
    await pastedOutput.fill(' 6');
    await expect(page.getByText('Output matches')).toHaveCount(0);
    await compareButton.click();
    await expect(page.getByText('Output differs')).toBeVisible();
  }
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
  const language = page.getByRole('combobox', { name: 'Language' });
  await language.selectOption('java');
  await expect(editor.locator('.view-lines')).toContainText('public class Main');
  await editor.locator('.monaco-editor').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.insertText('// Java draft');
  await language.selectOption('javascript');
  await expect(editor.locator('.view-lines')).toContainText('readFileSync');
  await language.selectOption('java');
  await expect(editor.locator('.view-lines')).toContainText('// Java draft');
  await page.reload();
  await expect(language).toHaveValue('java');
  await expect(editor.locator('.view-lines')).toContainText('// Java draft');
  await language.selectOption('python3');
  await expect(editor.locator('.view-lines')).toContainText('print(sum(');
  await expect(page.getByLabel('Expected output 1', { exact: true })).toHaveValue('-2');
  if (offline) {
    await expect(runCode).toBeDisabled();
    await expect(grade).toBeDisabled();
    await compareCase.click();
    await pastedOutput.fill('-2\n');
    await compareButton.click();
    await expect(page.getByText('Output matches')).toBeVisible();
    await page.getByLabel('Expected output 1', { exact: true }).fill('-3');
    await expect(page.getByText('Output matches')).toHaveCount(0);
    expect(judgeRequests).toEqual([]);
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
  let availableLanguages = ['python3', 'java'];
  await page.route('**/api/v1/practice/questions/*', async (route) => {
    const response = await route.fetch();
    const question = await response.json();
    await route.fulfill({ response, json: { ...question, judgeAvailable: availableLanguages.includes('python3'), availableLanguages } });
  });

  let nextStatus = 200;
  const sourceText = { python3: 'print(2)', java: 'class Main', javascript: 'console.log(2)' } as const;
  let language: keyof typeof sourceText = 'python3';
  await page.route('**/api/v1/practice/questions/*/code-runs', async (route) => {
    const request = route.request();
    expect(request.method()).toBe('POST');
    expect(request.headers()['x-csrf-token']).toBeTruthy();
    expect(request.postDataJSON()).toMatchObject({ language, source: expect.stringContaining(sourceText[language]) });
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
  await page.getByText('Compare output for case 1 manually', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Paste your output for case 1', exact: true }).fill('2\n');
  await page.getByRole('button', { name: 'Compare output', exact: true }).click();
  await expect(page.getByText('Output matches')).toBeVisible();

  const picker = page.getByRole('combobox', { name: 'Language' });
  await picker.selectOption('javascript');
  await expect(page.getByText(/JavaScript \(Node.js\) is unavailable/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeDisabled();
  await picker.selectOption('java');
  await page.getByTestId('code-editor').locator('.monaco-editor').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.insertText('// Java request fixture');
  nextStatus = 200;
  language = 'java';
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByText('Program output')).toBeVisible();

  availableLanguages = ['javascript'];
  await page.reload();
  await picker.selectOption('javascript');
  await page.getByTestId('code-editor').locator('.monaco-editor').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.insertText('\nconsole.log(2)');
  language = 'javascript';
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByText('Program output')).toBeVisible();
});
