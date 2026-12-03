import { expect, test } from '@playwright/test';

const adminEmail = process.env.CAMPUSBRIDGE_E2E_ADMIN_EMAIL;
const adminPassword = process.env.CAMPUSBRIDGE_E2E_ADMIN_PASSWORD;

test.skip(!adminEmail || !adminPassword, 'Set CAMPUSBRIDGE_E2E_ADMIN_EMAIL and CAMPUSBRIDGE_E2E_ADMIN_PASSWORD');

test('an admin approves a new recruiter organization and the recruiter sees it', async ({ browser }) => {
  const orgName = `E2E Org ${Date.now()}`;
  const recruiterEmail = `hr-${Date.now()}@example.com`;

  const recruiter = await (await browser.newContext()).newPage();
  await recruiter.goto('/register');
  await recruiter.getByRole('radio', { name: 'Recruiter' }).click();
  await recruiter.getByLabel('Full name').fill('E2E Recruiter');
  await recruiter.getByLabel('Email').fill(recruiterEmail);
  await recruiter.getByLabel('Password').fill('correct-horse-battery');
  await recruiter.getByLabel('Organization name').fill(orgName);
  await recruiter.getByRole('button', { name: 'Create account' }).click();
  await expect(recruiter).toHaveURL(/\/recruiter$/);
  await expect(recruiter.getByText('Pending', { exact: true })).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await admin.goto('/login');
  await admin.getByLabel('Email').fill(adminEmail ?? '');
  await admin.getByLabel('Password').fill(adminPassword ?? '');
  await admin.getByRole('button', { name: 'Sign in' }).click();
  await expect(admin).toHaveURL(/\/admin\/organizations$/);
  await admin.getByRole('button', { name: `Approve ${orgName}` }).click();
  await expect(admin.getByRole('button', { name: `Approve ${orgName}` })).toHaveCount(0);

  await recruiter.reload();
  await expect(recruiter.getByText('Approved', { exact: true })).toBeVisible();

  await recruiter.goto('/admin/organizations');
  await expect(recruiter.getByRole('heading', { name: 'No access' })).toBeVisible();
});
