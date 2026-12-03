import { expect, test, type Browser, type Page } from '@playwright/test';

const adminEmail = process.env.CAMPUSBRIDGE_E2E_ADMIN_EMAIL;
const adminPassword = process.env.CAMPUSBRIDGE_E2E_ADMIN_PASSWORD;
const PASSWORD = 'correct-horse-battery';
const PDF = Buffer.from('%PDF-1.4\n% synthetic e2e CV\n%%EOF\n');

test.skip(!adminEmail || !adminPassword, 'Set CAMPUSBRIDGE_E2E_ADMIN_EMAIL and CAMPUSBRIDGE_E2E_ADMIN_PASSWORD');

async function newPage(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}

/** Registers a recruiter and has the admin approve the organization. */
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

test('recruiter publishes a job, a student applies, the recruiter shortlists, and another organization is denied', async ({ browser }) => {
  test.setTimeout(120_000);
  const stamp = Date.now();
  const jobTitle = `E2E Backend Intern ${stamp}`;

  const admin = await newPage(browser);
  await admin.goto('/login');
  await admin.getByLabel('Email').fill(adminEmail ?? '');
  await admin.getByLabel('Password').fill(adminPassword ?? '');
  await admin.getByRole('button', { name: 'Sign in' }).click();
  await expect(admin).toHaveURL(/\/admin\/organizations$/);

  // Recruiter creates and publishes a job with one required skill.
  const recruiter = await approvedRecruiter(browser, admin, `E2E Org ${stamp}`);
  await recruiter.getByRole('link', { name: 'Jobs' }).click();
  await recruiter.getByRole('link', { name: 'New job' }).click();
  await recruiter.getByLabel('Title').fill(jobTitle);
  await recruiter.getByLabel('Description').fill('Write and test REST endpoints. Fictional e2e vacancy.');
  await recruiter.getByLabel('Location').fill('Dhaka');
  await recruiter.getByRole('button', { name: 'Add skill' }).click();
  await recruiter.getByLabel('Skill 1', { exact: true }).selectOption({ label: 'SQL and Databases' });
  await recruiter.getByLabel('Minimum level').selectOption({ label: 'Intermediate' });
  await recruiter.getByRole('button', { name: 'Save draft' }).click();
  await expect(recruiter.getByRole('heading', { name: jobTitle })).toBeVisible();
  await expect(recruiter.getByText('Draft', { exact: true })).toBeVisible();
  await recruiter.getByRole('button', { name: 'Publish' }).click();
  await expect(recruiter.getByText('Published', { exact: true })).toBeVisible();
  const jobUrl = recruiter.url();

  // Student registers, uploads a CV, finds the job, sees a 0% match and applies anyway.
  const student = await newPage(browser);
  await student.goto('/register');
  await student.getByLabel('Full name').fill(`E2E Student ${stamp}`);
  await student.getByLabel('Email').fill(`student-${stamp}@example.com`);
  await student.getByLabel('Password').fill(PASSWORD);
  await student.getByRole('button', { name: 'Create account' }).click();
  await expect(student).toHaveURL(/\/profile$/);
  await student.locator('#cv-upload').setInputFiles({ name: 'e2e-cv.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(student.getByRole('link', { name: 'e2e-cv.pdf' })).toBeVisible();

  await student.getByRole('link', { name: 'Jobs' }).click();
  await student.getByLabel('Keywords').fill(jobTitle);
  await student.getByRole('button', { name: 'Search' }).click();
  await expect(student.getByText('1 open job')).toBeVisible();
  await student.getByRole('link', { name: jobTitle }).click();
  await expect(student.getByRole('heading', { name: 'Your match' })).toBeVisible();
  await expect(student.getByText('0% match', { exact: true })).toBeVisible();
  await expect(student.getByRole('link', { name: 'SQL and Databases track' })).toBeVisible();
  await student.getByRole('button', { name: 'Submit application' }).click();
  await expect(student.getByRole('heading', { name: 'Your application' })).toBeVisible();
  await expect(student.getByText('Applied', { exact: true })).toBeVisible();
  // A reload still shows one application and no second Apply form.
  await student.reload();
  await expect(student.getByRole('button', { name: 'Submit application' })).toHaveCount(0);

  // Recruiter reviews the applicant and shortlists.
  await recruiter.goto(jobUrl);
  await recruiter.getByRole('link', { name: `E2E Student ${stamp}` }).click();
  await expect(recruiter.getByRole('heading', { name: 'Skill match' })).toBeVisible();
  await expect(recruiter.getByRole('link', { name: 'Download submitted CV' })).toBeVisible();
  const applicationUrl = recruiter.url();
  await recruiter.getByRole('button', { name: 'Shortlist' }).click();
  await expect(recruiter.getByRole('button', { name: 'Make offer' })).toBeVisible();

  // The student sees the new status and its timeline.
  await student.goto('/applications');
  await expect(student.getByText('Shortlisted', { exact: true }).first()).toBeVisible();
  await student.getByText(/^Timeline/).click();
  await expect(student.getByText('The organization changed the status to shortlisted.')).toBeVisible();

  // A recruiter from another approved organization cannot open the application or its CV.
  const rival = await approvedRecruiter(browser, admin, `E2E Rival ${stamp}`);
  await rival.goto(new URL(applicationUrl).pathname);
  await expect(rival.getByText('This could not be found. It may have been moved or unpublished.')).toBeVisible();
  const applicationId = new URL(applicationUrl).pathname.split('/').pop() ?? '';
  const rivalOrg = await (await rival.request.get('/api/v1/auth/me')).json();
  const cv = await rival.request.get(`/api/v1/organizations/${rivalOrg.organizations[0].organizationId}/applications/${applicationId}/cv`);
  expect(cv.status()).toBe(404);
});
