const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const base = process.env.RCS_STAGE4_BASE_URL;
const username = process.env.RCS_STAGE4_STAFF;
const password = process.env.RCS_STAGE4_PASSWORD;
const productName = process.env.RCS_STAGE4_PRODUCT;
const categoryId = process.env.RCS_STAGE4_CATEGORY;
const screenshotRoot = path.resolve('outputs/stage4/screenshots');
const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x800', width: 1280, height: 800 },
];

test('POS checkout, sales history, receipt, print, and desktop viewports', async ({ page }) => {
  test.skip(!base || !username || !password || !productName || !categoryId, 'Stage 4 browser fixture environment is not set.');
  const browserIssues = [];
  let loggedIn = false;
  page.on('pageerror', error => browserIssues.push(error.message));
  page.on('requestfailed', request => {
    const error = request.failure()?.errorText || '';
    if (error !== 'net::ERR_ABORTED') browserIssues.push(`${request.url()} ${error}`);
  });
  page.on('response', response => { if (response.status() >= 400) browserIssues.push(`${response.status()} ${response.url()}`); });

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    if (!loggedIn) {
      await page.goto(`${base}/login`);
      await page.locator('input[name="username"]').fill(username);
      await page.locator('input[name="password"]').fill(password);
      await page.locator('button[type="submit"]').click();
      await page.waitForURL(/\/staff\/dashboard/);
      loggedIn = true;
    }

    await page.goto(`${base}/staff/pos`);
    await expect(page).toHaveTitle(/POS Register/i);
    await expect(page.locator('img[alt="Rolando Construction Supply"]')).toBeVisible();
    const loadedFonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return ['Lato', 'Schibsted Grotesk', 'Source Code Pro', 'Material Symbols Outlined']
        .map(font => document.fonts.check(`16px "${font}"`));
    });
    expect(loadedFonts).toEqual([true, true, true, true]);
    const search = page.locator('input[name="q"]');
    await search.fill(productName);
    await search.press('Enter');
    const tile = page.locator('button[data-add-product]').filter({ hasText: productName });
    await expect(tile).toHaveCount(1);
    await expect(tile).toContainText('available');
    await page.locator('select[name="category_id"]').selectOption(String(categoryId));
    await expect(tile).toHaveCount(1);
    await page.goto(`${base}/staff/pos`);
    fs.mkdirSync(path.join(screenshotRoot, viewport.name), { recursive: true });
    await page.screenshot({ path: path.join(screenshotRoot, viewport.name, 'pos.png') });

    const cash = page.locator('input[name="cash_received"]');
    await cash.fill('5.00');
    await page.locator('[data-pos-submit]').click();
    await expect(page.locator('[data-cart-empty]')).toBeVisible();

    await tile.click();
    await tile.click();
    await expect(page.locator('[data-cart-quantity]')).toHaveValue('2');
    await page.locator('[data-cart-step="-1"]').click();
    await expect(page.locator('[data-cart-quantity]')).toHaveValue('1');
    await expect(page.locator('[data-pos-subtotal]')).toHaveText('₱2.50');
    await expect(page.locator('[data-pos-vat]')).toHaveText('₱0.30');
    await expect(page.locator('[data-pos-total]')).toHaveText('₱2.80');
    await cash.fill('0.50');
    await page.locator('[data-pos-submit]').click();
    expect(await cash.evaluate(input => input.validity.valid)).toBe(false);

    await cash.fill('5.00');
    await page.locator('[data-pos-submit]').click();
    await page.waitForURL(/\/sales\/receipt\?id=\d+/);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByText('Project Prototype — Not BIR Compliant')).toBeVisible();
    await expect(page.getByText('Cash received', { exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotRoot, viewport.name, 'receipt.png'), fullPage: true });
    if (viewport.name === '1280x800') {
      await page.emulateMedia({ media: 'print' });
      const printVisibility = await page.evaluate(() => getComputedStyle(document.querySelector('.no-print')).visibility);
      expect(printVisibility).toBe('hidden');
      const receiptVisibility = await page.evaluate(() => getComputedStyle(document.querySelector('.receipt-printable')).visibility);
      expect(receiptVisibility).toBe('visible');
      const pdf = await page.pdf({ format: 'A4', printBackground: true });
      fs.writeFileSync(path.join(screenshotRoot, viewport.name, 'receipt-print.pdf'), pdf);
      await page.emulateMedia({ media: 'screen' });
    }

    await page.goto(`${base}/staff/sales?q=POS-`);
    await expect(page.getByRole('heading', { name: 'Sales History' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByText('POS-', { exact: false }).first()).toBeVisible();
    await page.screenshot({ path: path.join(screenshotRoot, viewport.name, 'sales-history.png') });
  }
  expect(browserIssues, 'browser console, failed request, and HTTP errors').toEqual([]);
});
