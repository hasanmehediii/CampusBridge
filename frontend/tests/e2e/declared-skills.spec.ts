import { expect, test } from '@playwright/test';

// Uses whatever the skill catalog holds. With an empty catalog it checks the empty state instead.
test('a student declares a skill level and it persists separately from the verified level', async ({ page }) => {
  const email = `skills-${Date.now()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Skill Tester');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('skill-test-pass-123');
  await page.getByRole('button', { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.getByRole('button', { name: 'Edit self-declared skills' }).click();
  const catalog = await page.request.get('/api/v1/skills');
  const skills = (await catalog.json()) as { name: string }[];
  if (skills.length === 0) {
    await expect(page.getByText('Skill catalog is empty')).toBeVisible();
    return;
  }

  const name = skills[0].name;
  await page.getByLabel(`${name} level`).selectOption({ label: 'Intermediate' });
  await page.getByRole('button', { name: 'Save skills' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();

  await page.reload();
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row.getByRole('cell').nth(1)).toHaveText('None');
  await expect(row.getByRole('cell').nth(2)).toHaveText('Intermediate');
});
