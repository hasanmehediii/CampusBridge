import { expect, test } from '@playwright/test';

test('the CampusBridge shell reaches the backend through the same origin', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'CampusBridge' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Backend connected');
});
