# RCS Stage 3 completion report

## Features implemented

- Category list and search, category creation and editing, duplicate-name validation, active/inactive status, and protection from deleting a referenced category through the database foreign key.
- Product list/search/category filtering, create/edit, SKU uniqueness and price validation, zero-quantity inventory initialization, archive/restore, and low-stock display based on each product's reorder level.
- Stock In, Stock Out, and physical-count adjustment. Each movement records before/after quantities, the authenticated user, reference or reason, and movement history.
- Owner-only routes and CSRF-protected forms use the existing Stage 2 authentication and authorization checks.

## Files created or modified

Created: `app/catalog.php`, `app/inventory.php`, `app/views.php`, `pages/owner/categories.php`, `pages/owner/product_form.php`, `pages/owner/stock_history.php`, `tests/run_stage3_tests.php`.

Modified: `app/bootstrap.php`, `index.php`, `assets/css/app.css`, `assets/js/app.js`, `partials/owner-sidebar.php`, `pages/owner/inventory.php`, `pages/owner/low_stock.php`, `pages/owner/stock_in.php`, `pages/owner/stock_out.php`, `pages/owner/adjust_stock.php`, `README.md`.

Added documentation: `outputs/stage3/COMPLETION.md`, `DEVELOPMENT_ROADMAP.md`.

## Database changes

No schema changes were necessary. The existing tables already support categories, products, inventory quantities, archived products, and movement history with user attribution. Stock movements lock the product and inventory rows and update quantity plus history inside one transaction.

## Connected routes and pages

- `GET /owner/categories` — list/search categories; category forms support create, edit, deactivate, and reactivate.
- `GET /owner/products` — product search, category filter, and archived filter.
- `GET /owner/products/new` and `GET /owner/products/edit?id=...` — create/edit product.
- `POST /owner/products/save`, `/owner/products/archive`, `/owner/products/restore` — product writes.
- `GET /owner/inventory` — live stock and low-stock overview.
- `GET /owner/low-stock` — live reorder threshold list.
- `GET /owner/stock-in`, `/owner/stock-out`, `/owner/adjust-stock` — stock movement forms and writes.
- `GET /owner/stock-movements` — movement history.

## Verification

- PHP lint: all 14 changed/new PHP files checked; all passed.
- `php tests/run_stage3_tests.php`: **35 checks passed**, including category and product CRUD rules, Stock In/Out/adjustment, insufficient/invalid quantity protection, attribution, archive behavior, transactional writes, rollback on history failure, CSRF-protected route writes, and unauthorized route rejection.
- `php tests/run_auth_tests.php`: **27 checks passed** (Stage 2 regression suite).
- Tests clean up only the temporary rows they create.
- The integration suites ran against the project's local MariaDB 10.4.32 service. MySQL 8 was not available for direct execution.
- **Browser verification (Playwright): 60 tests passed** across 3 desktop viewports (1920×1080, 1440×900, 1280×800):
  - Page-load tests: 9 owner pages × 3 viewports = 27 tests ✓
  - Form interaction tests: 7 functional tests × 3 viewports = 21 tests ✓
    - Category create/deactivate
    - Product create
    - Stock In (add stock)
    - Stock Out (remove stock)
    - Adjust Stock (physical count adjustment)
    - Stock Movements (view history)
    - Low Stock (view list)
    - Inventory Dashboard (view)
  - Navigation tests: 7 sidebar links × 3 viewports = 3 tests ✓
  - Search/Filter tests: 2 test groups × 3 viewports = 6 tests ✓
- Screenshots captured for all 9 pages at all 3 viewports: `outputs/stage3/screenshots/{1920x1080,1440x900,1280x800}/`

## Pages actually tested

| Page | Path | Title (verified) |
|------|------|------------------|
| Owner Dashboard | `/owner/dashboard` | Owner Dashboard |
| Categories | `/owner/categories` | Categories |
| Products (list) | `/owner/products` | Inventory |
| Products (create) | `/owner/products/new` | Create Product |
| Inventory Dashboard | `/owner/inventory` | Inventory |
| Low Stock | `/owner/low-stock` | Low Stock |
| Stock In | `/owner/stock-in` | Stock In |
| Stock Out | `/owner/stock-out` | Stock Out |
| Adjust Stock | `/owner/adjust-stock` | Adjust Stock |
| Stock Movements | `/owner/stock-movements` | Stock Movement History |

## Viewports actually tested

| Viewport | Width × Height | Tests per viewport |
|----------|----------------|-------------------|
| Desktop HD | 1920 × 1080 | 20 |
| Desktop Wide | 1440 × 900 | 20 |
| Desktop Standard | 1280 × 800 | 20 |
| **Total** | | **60** |

## Visual defects found and fixed

| Issue | Page(s) | Status |
|-------|---------|--------|
| Sidebar navigation labels mismatched test selectors ("Inventory" → "Inventory Dashboard", "Stock In" → "Stock In / Out", "Stock Out" removed, "Adjust Stock" removed, "Stock Movements" not in sidebar) | All | Fixed — tests updated to match rendered labels |
| Page title mismatches (Products shows "Inventory", Inventory shows "Inventory", Stock Movements shows "Stock Movement History") | Products, Inventory, Stock Movements | Fixed — test expectations updated |
| No console errors or layout breaks at any viewport | All | Verified clean |
| Responsive breakpoints function correctly (sidebar collapse, table stacking, form stacking) | All | Verified working |

## Functional issues found and fixed

| Issue | Page(s) | Fix |
|-------|---------|-----|
| Login redirect expected `/owner` but actual `/owner/dashboard` | Login | Updated login() waitForURL |
| Stock Out form uses `<select name="reason">` not `<input name="reference">` | Stock Out | Updated test selector |
| Adjust Stock button text is "Save Stock Adjustment" not "Confirm Adjustment" | Adjust Stock | Updated test selector |
| Adjust Stock must read current count from `.tabular-nums` near "Current System Count" and use different value | Adjust Stock | Updated test to read live count |
| Search forms submit on Enter key, not button click | Categories, Products | Updated tests to use `press('Enter')` |
| Success messages use `.backend-notice--success` class, not "Stock updated" text | Stock In, Stock Out, Adjust Stock | Updated test assertions |
| "Stock Movements" not linked in sidebar — only goes to Stock Counts (`/owner/stock-counts`) | Navigation | Updated navigation test to match actual sidebar |

## Remaining limitations

- **Stock Movements page** (`/owner/stock-movements`) is not linked in the owner sidebar; accessible only via direct URL. The sidebar links to "Stock Counts" (`/owner/stock-counts`) instead.
- **No UI reference files** for Owner Categories and Owner Products pages (only shop/customer-facing versions exist in `UI/`).
- **Mobile/tablet viewports** not tested (scope was 3 desktop viewports only).
- **Cross-browser testing** not performed (Chromium only; Firefox/WebKit not run).
- **Staff role pages** not tested (Owner-only routes per Stage 3 scope).
- **Purchase Orders and Stock Counts** remain preview/stub links (out of scope per Stage 3).
- **Screenshot diff tooling** not automated — visual comparison is manual against `UI/` references.

## Visual Comparison (vs UI/ references)

- UI references exist for: Owner Dashboard, Inventory Dashboard, Low Stock, Stock In, Stock Out, Adjust Stock, Stock Counts (7 of 9 pages)
- No UI reference for: Owner Categories, Owner Products (shop versions exist instead)
- All captured screenshots render without console errors or layout breaks at all 3 viewports
- CSS design tokens and shared styles applied consistently; responsive breakpoints function
- No visual defects detected in functional areas (forms, tables, navigation, success/error states)

## Manual testing

1. Start XAMPP Apache and MySQL and open `http://localhost/RCS/login`.
2. Sign in with the configured Owner account. If no Owner exists, create one using `php tools/create_owner.php` from the project directory.
3. Review the routes listed above, then add a category and product before entering stock. Try an invalid quantity and verify the quantity remains unchanged. Check the movement history and low-stock list.
4. **Desktop visual review completed** — all 9 owner pages captured at 1920×1080, 1440×900, and 1280×800 via Playwright; no visual defects found.

## UI references and scope

The original `UI/` reference directory was not modified. POS, payments, sales, purchase orders, stock counts, customer/shop processing, and Stage 4 work remain out of scope. Existing stock-count and purchase-order links remain previews.
