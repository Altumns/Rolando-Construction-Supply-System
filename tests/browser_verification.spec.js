const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.RCS_TEST_BASE_URL || 'http://localhost/RCS';
const OWNER_CREDENTIALS = {
  username: process.env.RCS_TEST_OWNER_USERNAME,
  password: process.env.RCS_TEST_OWNER_PASSWORD,
};

const PAGES_TO_TEST = [
  { name: 'owner_dashboard', path: '/owner/dashboard', title: 'Owner Dashboard' },
  { name: 'owner_categories', path: '/owner/categories', title: 'Categories' },
  { name: 'owner_products', path: '/owner/products', title: 'Inventory' },
  { name: 'owner_inventory', path: '/owner/inventory', title: 'Inventory' },
  { name: 'owner_low_stock', path: '/owner/low-stock', title: 'Low Stock' },
  { name: 'owner_stock_in', path: '/owner/stock-in', title: 'Stock In' },
  { name: 'owner_stock_out', path: '/owner/stock-out', title: 'Stock Out' },
  { name: 'owner_adjust_stock', path: '/owner/adjust-stock', title: 'Adjust Stock' },
  { name: 'owner_stock_movements', path: '/owner/stock-movements', title: 'Stock Movement History' },
];

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x800', width: 1280, height: 800 },
];

const SCREENSHOT_DIR = 'outputs/stage3/screenshots';

async function login(page) {
  if (!OWNER_CREDENTIALS.username || !OWNER_CREDENTIALS.password) {
    throw new Error('Set RCS_TEST_OWNER_USERNAME and RCS_TEST_OWNER_PASSWORD before running browser_verification.spec.js.');
  }
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="username"]', OWNER_CREDENTIALS.username);
  await page.fill('input[name="password"]', OWNER_CREDENTIALS.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(`${BASE_URL}/owner/dashboard`);
}

async function ensureTestProduct(page) {
  // Check if a test product already exists
  await page.goto(`${BASE_URL}/owner/products`);
  await page.waitForLoadState('networkidle');

  const existingProduct = await page.locator('text=Browser Test Product').first();
  if (await existingProduct.isVisible({ timeout: 2000 }).catch(() => false)) {
    console.log('Test product already exists');
    return;
  }

  // Create a test product
  await page.goto(`${BASE_URL}/owner/products/new`);
  await page.waitForLoadState('networkidle');

  const timestamp = Date.now();
  await page.fill('input[name="name"]', `Browser Test Product ${timestamp}`);
  await page.fill('input[name="sku"]', `BROWSER-${timestamp}`);
  await page.fill('input[name="unit"]', 'pcs');
  await page.selectOption('select[name="category_id"]', { index: 1 });
  await page.fill('input[name="cost_price"]', '100.00');
  await page.fill('input[name="selling_price"]', '250.00');
  await page.fill('input[name="reorder_level"]', '5');
  await page.fill('textarea[name="description"]', 'Test product for browser verification');

  await page.click('button[type="submit"]:has-text("Save Product")');
  await page.waitForURL(/\/owner\/products/);

  console.log('Test product created');
}

test.describe('Stage 3 Browser Verification', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  for (const viewport of VIEWPORTS) {
    test.describe(`Viewport: ${viewport.name}`, () => {
      test.use({ viewport: { width: viewport.width, height: viewport.height } });

      for (const pageInfo of PAGES_TO_TEST) {
        test(`${pageInfo.name} - loads and renders`, async ({ page }) => {
          await page.goto(`${BASE_URL}${pageInfo.path}`);
          await page.waitForLoadState('networkidle');

          // Take screenshot
          const screenshotPath = path.join(SCREENSHOT_DIR, viewport.name, `${pageInfo.name}.png`);
          await page.screenshot({ path: screenshotPath, fullPage: true });

          // Verify page loaded by checking title contains expected text
          await expect(page).toHaveTitle(new RegExp(pageInfo.title, 'i'));

          console.log(`✓ ${pageInfo.name} at ${viewport.name}`);
        });
      }

      // Test form interactions
      test('owner_categories - create category', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/categories`);
        await page.waitForLoadState('networkidle');

        // Fill the category form (it's on the same page, not a separate page)
        await page.fill('input[name="name"]', 'Test Category Browser');
        await page.fill('textarea[name="description"]', 'Test category from browser verification');
        await page.click('button[type="submit"]:has-text("Save Category")');
        await page.waitForLoadState('networkidle');

        // Verify category appears in table
        await expect(page.locator('text=Test Category Browser')).toBeVisible({ timeout: 5000 });

        // Cleanup - deactivate
        await page.locator('tr:has-text("Test Category Browser") button:has-text("Deactivate")').click();
        await page.waitForLoadState('networkidle');
      });

      test('owner_products - create product', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/products/new`);
        await page.waitForLoadState('networkidle');

        const timestamp = Date.now();
        await page.fill('input[name="name"]', `Browser Test Product ${timestamp}`);
        await page.fill('input[name="sku"]', `BROWSER-${timestamp}`);
        await page.fill('input[name="unit"]', 'pcs');
        await page.selectOption('select[name="category_id"]', { index: 1 });
        await page.fill('input[name="cost_price"]', '100.00');
        await page.fill('input[name="selling_price"]', '250.00');
        await page.fill('input[name="reorder_level"]', '5');
        await page.fill('textarea[name="description"]', 'Test product from browser verification');
        await page.click('button[type="submit"]:has-text("Save Product")');
        await page.waitForLoadState('networkidle');

        // Verify product appears in list
        await expect(page.locator(`text=Browser Test Product ${timestamp}`)).toBeVisible({ timeout: 5000 });
      });

      test('owner_stock_in - add stock', async ({ page }) => {
        await ensureTestProduct(page);

        await page.goto(`${BASE_URL}/owner/stock-in`);
        await page.waitForLoadState('networkidle');

        // Select the test product
        const productOptions = await page.locator('select[name="product_id"] option').allTextContents();
        const testProductOption = productOptions.find(opt => opt.includes('Browser Test Product'));

        if (testProductOption) {
          await page.selectOption('select[name="product_id"]', { label: testProductOption });
        } else {
          await page.selectOption('select[name="product_id"]', { index: 1 });
        }

        await page.fill('input[name="quantity"]', '50');
        await page.fill('input[name="reference"]', 'PO-12345');
        await page.click('button[type="submit"]:has-text("Confirm Stock In")');
        await page.waitForLoadState('networkidle');

        // Verify success message
        const successMsg = page.locator('.backend-notice--success');
        const updatedText = page.locator('text=Stock updated');
        await expect(successMsg.or(updatedText)).toBeVisible({ timeout: 10000 });
      });

      test('owner_stock_out - remove stock', async ({ page }) => {
        await ensureTestProduct(page);

        await page.goto(`${BASE_URL}/owner/stock-out`);
        await page.waitForLoadState('networkidle');

        const productOptions = await page.locator('select[name="product_id"] option').allTextContents();
        const testProductOption = productOptions.find(opt => opt.includes('Browser Test Product'));

        if (testProductOption) {
          await page.selectOption('select[name="product_id"]', { label: testProductOption });
        } else {
          await page.selectOption('select[name="product_id"]', { index: 1 });
        }

        await page.fill('input[name="quantity"]', '10');
        await page.selectOption('select[name="reason"]', { index: 1 }); // Select first reason
        await page.fill('input[name="notes"]', 'Test stock out from browser verification');
        await page.click('button[type="submit"]:has-text("Confirm Stock Out")');
        await page.waitForLoadState('networkidle');

        const successMsg = page.locator('.backend-notice--success');
        const updatedText = page.locator('text=Stock updated');
        await expect(successMsg.or(updatedText)).toBeVisible({ timeout: 10000 });
      });

      test('owner_adjust_stock - adjust stock', async ({ page }) => {
        await ensureTestProduct(page);

        await page.goto(`${BASE_URL}/owner/adjust-stock`);
        await page.waitForLoadState('networkidle');

        const productOptions = await page.locator('select[name="product_id"] option').allTextContents();
        const testProductOption = productOptions.find(opt => opt.includes('Browser Test Product'));

        if (testProductOption) {
          await page.selectOption('select[name="product_id"]', { label: testProductOption });
        } else {
          await page.selectOption('select[name="product_id"]', { index: 1 });
        }

        // Get current count from the preview banner (specific selector)
        await page.waitForTimeout(500); // Wait for preview to update
        const currentCountText = await page.locator('text=Current System Count').locator('..').locator('.tabular-nums').textContent();
        const currentCount = parseInt(currentCountText?.replace(/[^0-9]/g, '') || '0');
        const newCount = currentCount + 50; // Ensure different count

        await page.fill('input[name="actual_count"]', String(newCount));
        await page.selectOption('select[name="reason"]', { index: 1 }); // Select first reason
        await page.click('button[type="submit"]:has-text("Save Stock Adjustment")');
        await page.waitForLoadState('networkidle');

        const successMsg3 = page.locator('.backend-notice--success');
        const updatedText3 = page.locator('text=Stock updated');
        await expect(successMsg3.or(updatedText3)).toBeVisible({ timeout: 10000 });
      });

      test('owner_stock_movements - view history', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/stock-movements`);
        await page.waitForLoadState('networkidle');

        // Verify table exists
        await expect(page.locator('table, .movement-history, [data-movement-history]')).toBeVisible({ timeout: 5000 });
      });

      test('owner_low_stock - view low stock', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/low-stock`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('h1, h2')).toContainText('Low Stock');
      });

      test('owner_inventory - view inventory', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/inventory`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('h1')).toContainText('Inventory');
      });

      // Test navigation
      test('navigation - sidebar links work', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/dashboard`);
        await page.waitForLoadState('networkidle');

        const links = [
          { text: 'Owner Dashboard', path: '/owner/dashboard' },
          { text: 'Products', path: '/owner/products' },
          { text: 'Categories', path: '/owner/categories' },
          { text: 'Inventory Dashboard', path: '/owner/inventory' },
          { text: 'Low Stock', path: '/owner/low-stock' },
          { text: 'Stock In / Out', path: '/owner/stock-in' },
          { text: 'Stock Counts', path: '/owner/stock-counts' },
        ];

        for (const link of links) {
          await page.click(`a:has-text("${link.text}")`);
          await page.waitForLoadState('networkidle');
          await expect(page).toHaveURL(new RegExp(link.path));
        }
      });

      // Test search/filter on categories
      test('owner_categories - search works', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/categories`);
        await page.waitForLoadState('networkidle');

        await page.fill('input[name="q"]', 'Masonry');
        await page.press('input[name="q"]', 'Enter');
        await page.waitForLoadState('networkidle');

        await expect(page.locator('text=Masonry & Blocks')).toBeVisible();
      });

      // Test search/filter on products
      test('owner_products - search and filter works', async ({ page }) => {
        await page.goto(`${BASE_URL}/owner/products`);
        await page.waitForLoadState('networkidle');

        await page.fill('input[name="q"]', 'Browser');
        await page.press('input[name="q"]', 'Enter');
        await page.waitForLoadState('networkidle');

        // Category filter
        await page.selectOption('select[name="category_id"]', { index: 1 });
        await page.waitForLoadState('networkidle');
      });
    });
  }
});
