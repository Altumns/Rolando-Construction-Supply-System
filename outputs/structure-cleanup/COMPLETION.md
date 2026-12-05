# Page directory structure cleanup

## File moves

| Previous path | New path |
|---|---|
| `pages/assistant_customers.php` | `pages/staff/customers.php` |
| `pages/assistant_dashboard.php` | `pages/staff/dashboard.php` |
| `pages/assistant_online_orders.php` | `pages/staff/online_orders.php` |
| `pages/assistant_pos_register.php` | `pages/staff/pos_register.php` |
| `pages/assistant_sales_history.php` | `pages/staff/sales_history.php` |
| `pages/assistant_sale_receipt.php` | `pages/staff/sale_receipt.php` |
| `pages/checkout_shop_checkout.php` | `pages/shop/checkout.php` |
| `pages/forgot_password_forgot_password.php` | `pages/auth/forgot_password.php` |
| `pages/login_login.php` | `pages/auth/login.php` |
| `pages/order_history_shop_orders.php` | `pages/shop/orders.php` |
| `pages/order_tracking_shop_track.php` | `pages/shop/order_tracking.php` |
| `pages/owner_adjust_stock.php` | `pages/owner/adjust_stock.php` |
| `pages/owner_categories.php` | `pages/owner/categories.php` |
| `pages/owner_dashboard.php` | `pages/owner/dashboard.php` |
| `pages/owner_inventory_dashboard.php` | `partials/owner_inventory_content.php` |
| `pages/owner_low_stock.php` | `pages/owner/low_stock.php` |
| `pages/owner_product_form.php` | `pages/owner/product_form.php` |
| `pages/owner_sales_history.php` | `pages/owner/sales_history.php` |
| `pages/owner_stock_counts.php` | `pages/owner/stock_counts.php` |
| `pages/owner_stock_history.php` | `pages/owner/stock_history.php` |
| `pages/owner_stock_in.php` | `pages/owner/stock_in.php` |
| `pages/owner_stock_out.php` | `pages/owner/stock_out.php` |
| `pages/product_catalog_shop_products.php` | `pages/shop/products.php` |
| `pages/product_details_shop_product.php` | `pages/shop/product_details.php` |
| `pages/reset_password_reset_password.php` | `pages/auth/reset_password.php` |
| `pages/shopping_cart_shop_cart.php` | `pages/shop/cart.php` |
| `pages/shop_homepage_shop.php` | `pages/shop/homepage.php` |

`pages/owner/inventory.php` and `pages/owner/products.php` are small entry files that require the shared content in `partials/owner_inventory_content.php`. This keeps the requested Owner page paths separate while preserving the shared screen and its route-sensitive title, filters, and archive behavior.

## Router and references

- `index.php` now maps the existing internal screen IDs to role-based page paths. Existing public routes remain unchanged, including `/owner/dashboard`, `/owner/categories`, `/owner/products`, `/staff/pos`, `/staff/sales`, `/shop/products`, and `/login`.
- `/owner/products` now has its own internal screen ID so it can load `pages/owner/products.php`; it retains the existing Owner authorization and inventory data loading. `/owner/inventory` and product archive/restore routes retain their previous screen behavior.
- The dispatcher still performs the existing role and CSRF checks. Route and authorization logic is unchanged apart from the page-file mapping and the Products screen ID.
- `tools/generate_pages.php` now writes generated reference pages into the role folders. `tools/page-manifest.json` includes the current page path for each UI-backed screen while leaving UI source paths unchanged.
- Historical Stage 2, Stage 3, and Stage 4 completion notes were updated where they listed old application page paths.
- POS tile rendering in `index.php` is now restricted to the POS screen. The shared renderer had attempted to render POS tiles from the Low Stock page's different product data shape; this caused the Low Stock route and a dependent navigation test to fail. POS rendering and business rules are unchanged.
- Shared sidebars, shop header, and auth fragments remain in `partials/`. Business logic remains in `app/`; migrations remain in `sql/migrations/`; tests remain in `tests/`; utilities remain in `tools/`.

## Tests and route checks

- PHP syntax check across all PHP files: **passed**.
- Stage 2 authentication tests: **27 checks passed**.
- Stage 3 integration tests: **35 checks passed**.
- Stage 4 integration tests: **38 checks passed**; its included Playwright scenario passed at 1920×1080, 1440×900, and 1280×800.
- Existing Playwright browser suite (`tests/browser_verification.spec.js`): **60 passed, 0 failed** across the three configured desktop viewports.
- Focused Playwright checks for Low Stock and sidebar navigation: **9 passed, 0 failed** across the three configured desktop viewports.
- Public Authentication and Shop routes returned HTTP 200. Owner and Staff route authorization and workflows passed in the authentication, Stage 3, Stage 4, and browser checks.

The first full browser run reported 51 passed and 9 failed because the shared renderer tried to render POS tiles on Low Stock pages. After restricting that render to the POS screen, the full browser suite passed on rerun.

## Files left in place

- The original `UI/` references were not modified.
- `router.php`, shared partials, app logic, SQL files, tests, tools, assets, configuration, and output artifacts remain in their existing top-level folders. No test files or project data were deleted.
