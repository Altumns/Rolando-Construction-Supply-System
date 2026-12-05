const { test, expect } = require('@playwright/test');

test('simple test - load login page', async ({ page }) => {
  await page.goto('http://localhost/RCS/login');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('input[name="username"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  console.log('Login page loaded successfully');
});