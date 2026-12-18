import { expect, test, type Browser, type Page } from '@playwright/test';

const adminEmail = process.env.CAMPUSBRIDGE_E2E_ADMIN_EMAIL;
const adminPassword = process.env.CAMPUSBRIDGE_E2E_ADMIN_PASSWORD;
const PASSWORD = 'correct-horse-battery';
const PDF = Buffer.from('%PDF-1.4\n% synthetic e2e CV\n%%EOF\n');

test.skip(!adminEmail || !adminPassword, 'Set CAMPUSBRIDGE_E2E_ADMIN_EMAIL and CAMPUSBRIDGE_E2E_ADMIN_PASSWORD');

async function newPage(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}

async function approvedRecruiter(browser: Browser, admin: Page, orgName: string): Promise<Page> {
  const page = await newPage(browser);
  await page.goto('/register');
  await page.getByRole('radio', { name: 'Recruiter' }).click();
  await page.getByLabel('Full name').fill(`${orgName} Recruiter`);
  await page.getByLabel('Email').fill(`hr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByLabel('Organization name').fill(orgName);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/recruiter$/);
  await admin.goto('/admin/organizations');
  await admin.getByRole('button', { name: `Approve ${orgName}` }).click();
  await expect(admin.getByRole('button', { name: `Approve ${orgName}` })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  return page;
}

test('recruiter publishes a company test, invites from the applicant page, and both see the result', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const stamp = Date.now();
  const orgName = `E2E Test Org ${stamp}`;
  const jobTitle = `E2E Test Job ${stamp}`;
  const testTitle = `E2E SQL screen ${stamp}`;
  const studentName = `E2E Candidate ${stamp}`;

  const admin = await newPage(browser);
  await admin.goto('/login');
  await admin.getByLabel('Email').fill(adminEmail ?? '');
  await admin.getByLabel('Password').fill(adminPassword ?? '');
  await admin.getByRole('button', { name: 'Sign in' }).click();
  await expect(admin).toHaveURL(/\/admin\/organizations$/);
  const recruiter = await approvedRecruiter(browser, admin, orgName);

  // A published job for the student to apply to.
  await recruiter.goto('/recruiter/jobs/new');
  await recruiter.getByLabel('Title').fill(jobTitle);
  await recruiter.getByLabel('Description').fill('Fictional e2e vacancy for the company test journey.');
  await recruiter.getByLabel('Location').fill('Dhaka');
  await recruiter.getByRole('button', { name: 'Save draft' }).click();
  await recruiter.getByRole('button', { name: 'Publish' }).click();
  await expect(recruiter.getByText('Published', { exact: true })).toBeVisible();

  // The test builder: settings, two questions, publish.
  await recruiter.getByRole('link', { name: 'Tests' }).click();
  await recruiter.getByRole('link', { name: 'New test' }).click();
  await recruiter.getByLabel('Title').fill(testTitle);
  await recruiter.getByLabel('Skill').selectOption({ label: 'SQL and Databases' });
  await recruiter.getByLabel('Time limit (minutes)').fill('10');
  await recruiter.getByLabel('Pass mark (%)').fill('50');
  await recruiter.getByRole('button', { name: 'Create draft' }).click();
  await expect(recruiter.getByRole('heading', { name: testTitle })).toBeVisible();
  const testId = new URL(recruiter.url()).pathname.split('/').pop() ?? '';

  await recruiter.getByLabel('Question', { exact: true }).fill('Which clause filters grouped rows?');
  await recruiter.getByLabel('Question 1, option 1').fill('WHERE');
  await recruiter.getByLabel('Question 1, option 2').fill('HAVING');
  await recruiter.getByLabel('Option 2 is correct').check();
  await recruiter.getByRole('button', { name: 'Add question' }).click();
  await recruiter.getByLabel('Question', { exact: true }).nth(1).fill('Which key uniquely identifies a row?');
  await recruiter.getByLabel('Question 2, option 1').fill('Primary key');
  await recruiter.getByLabel('Question 2, option 2').fill('Foreign key');
  await recruiter.getByRole('button', { name: 'Save questions' }).click();
  await expect(recruiter.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await expect(recruiter.getByText('2 questions, 2 points')).toBeVisible();
  await recruiter.getByRole('button', { name: 'Publish', exact: true }).click();
  await recruiter.getByRole('button', { name: 'Publish and freeze' }).click();
  await expect(recruiter.getByText('Published', { exact: true })).toBeVisible();
  await expect(recruiter.getByText('HAVING (correct)')).toBeVisible();

  // The student applies.
  const student = await newPage(browser);
  await student.goto('/register');
  await student.getByLabel('Full name').fill(studentName);
  await student.getByLabel('Email').fill(`candidate-${stamp}@example.com`);
  await student.getByLabel('Password').fill(PASSWORD);
  await student.getByRole('button', { name: 'Create account' }).click();
  await expect(student).toHaveURL(/\/profile$/);
  await student.locator('#cv-upload').setInputFiles({ name: 'e2e-cv.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(student.getByRole('link', { name: 'e2e-cv.pdf' })).toBeVisible();
  await student.getByRole('link', { name: 'Jobs' }).click();
  await student.getByLabel('Keywords').fill(jobTitle);
  await student.getByRole('button', { name: 'Search' }).click();
  await student.getByRole('link', { name: jobTitle }).click();
  await student.getByRole('button', { name: 'Submit application' }).click();
  await expect(student.getByRole('heading', { name: 'Your application' })).toBeVisible();

  await recruiter.getByRole('navigation').getByRole('link', { name: 'Jobs', exact: true }).click();
  await recruiter.getByRole('link', { name: jobTitle }).click();
  await recruiter.getByRole('link', { name: studentName }).click();
  const applicantUrl = recruiter.url();
  await recruiter.getByLabel('Published test').selectOption({ label: testTitle });
  const deadline = recruiter.getByLabel('Start deadline');
  const future = await deadline.inputValue();
  await deadline.fill('2020-01-01T12:00');
  await recruiter.getByRole('button', { name: 'Invite to test' }).click();
  await expect(recruiter.getByText('Choose a start deadline within the next 30 days.')).toBeVisible();
  await deadline.fill(future);
  await recruiter.getByRole('button', { name: 'Invite to test' }).click();
  await expect(recruiter.getByRole('status').filter({ hasText: 'Invitation sent.' })).toBeVisible();
  await expect(recruiter.getByRole('link', { name: testTitle })).toBeVisible();
  await expect(recruiter.getByRole('button', { name: 'Invite to test' })).toHaveCount(0);

  await student.getByRole('link', { name: 'View the timeline' }).click();
  await expect(student.getByText('Invited to test', { exact: true }).first()).toBeVisible();
  const application = student.getByRole('list', { name: 'Company test invitations' });
  const card = application.getByRole('article', { name: testTitle });
  await expect(card.getByText(`${orgName} · ${jobTitle}`)).toBeVisible();
  await card.getByRole('button', { name: 'Start test' }).click();
  await expect(card.getByText('You get one attempt. It cannot be retaken.')).toBeVisible();
  await card.getByRole('button', { name: 'Start now' }).click();
  await expect(student).toHaveURL(/\/tests\/attempts\/[^/]+$/);
  // Question 1 right (b, HAVING), question 2 wrong (b, Foreign key): 1 of 2 points, 50%, which passes at 50%.
  await expect(student.getByRole('heading', { name: 'Question 1 of 2' })).toBeVisible();
  await student.keyboard.press('2');
  await expect(student.getByLabel(/Option b:/)).toBeChecked();
  await expect(student.getByText('Saved')).toBeVisible();
  await student.getByRole('button', { name: 'Next →' }).click();
  await expect(student.getByRole('heading', { name: 'Question 2 of 2' })).toBeVisible();
  await student.keyboard.press('2');
  await expect(student.getByLabel(/Option b:/)).toBeChecked();
  await expect(student.getByText('Saved')).toBeVisible();
  await student.getByRole('button', { name: 'Submit test' }).click();
  await student.getByRole('button', { name: 'Submit now' }).click();
  await expect(student).toHaveURL(/\/result$/);
  await expect(student.getByText('Passed', { exact: true })).toBeVisible();
  await expect(student.getByText(/shared only with the company that invited you/)).toBeVisible();

  await student.goto('/applications');
  await expect(card.getByText('Your score: 50%')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Start test' })).toHaveCount(0);
  await expect(student.getByText('Assessed', { exact: true }).first()).toBeVisible();

  // The recruiter sees the graded result.
  await recruiter.reload();
  await expect(recruiter.getByText('Score: 50%', { exact: true })).toBeVisible();
  await recruiter.getByRole('link', { name: testTitle }).click();
  await expect(recruiter.getByText('1 invited · 1 graded · 1 passed')).toBeVisible();
  const row = recruiter.getByRole('row', { name: new RegExp(studentName) });
  await expect(row.getByText('Graded', { exact: true })).toBeVisible();
  await expect(row.getByText('50% (1/2)')).toBeVisible();

  // Another organization cannot open the test or its results.
  const rival = await approvedRecruiter(browser, admin, `E2E Test Rival ${stamp}`);
  await rival.goto(applicantUrl);
  await expect(rival.getByText('This could not be found. It may have been moved or unpublished.')).toBeVisible();
  await expect(rival.getByRole('heading', { name: 'Company tests' })).toHaveCount(0);
  await rival.goto(`/recruiter/tests/${testId}`);
  await expect(rival.getByText('This could not be found. It may have been moved or unpublished.')).toBeVisible();
  const rivalOrg = await (await rival.request.get('/api/v1/auth/me')).json();
  const results = await rival.request.get(
    `/api/v1/organizations/${rivalOrg.organizations[0].organizationId}/assessments/${testId}/results`,
  );
  expect(results.status()).toBe(404);
});
