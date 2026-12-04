import { expect, test } from '@playwright/test';

const PDF = Buffer.from('%PDF-1.4\n% synthetic e2e CV\n%%EOF\n');

test('a student registers, edits the profile, uploads a CV and signs back in', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'correct-horse-battery';

  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Student');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole('heading', { name: 'Your profile' })).toBeVisible();

  await page.getByLabel('University').fill('Demo University of Technology');
  await page.getByLabel('Semester').fill('6');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await expect(page.getByText('Demo University of Technology', { exact: true })).toBeVisible();

  await page.locator('#cv-upload').setInputFiles({ name: 'e2e-cv.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(page.getByRole('link', { name: 'e2e-cv.pdf' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();

  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByLabel('University')).toHaveValue('Demo University of Technology');
  await expect(page.getByRole('link', { name: 'e2e-cv.pdf' })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  const profileNav = page.getByRole('navigation', { name: 'Your profile' });
  await profileNav.getByRole('link', { name: 'CVs', exact: true }).click();
  await expect(page).toHaveURL(/\/profile#profile-cvs$/);
  await expect(page.getByRole('heading', { name: 'CVs', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true);
});

test('a wrong password shows a generic error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password-123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
