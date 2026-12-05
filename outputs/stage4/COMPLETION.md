# RCS Stage 4 completion report

## Implemented features

- Connected the approved POS register to active, in-stock products, name/SKU search, category filtering, cart quantity controls, removal, clear cart, and stock display.
- Added cash-only checkout. PHP recalculates prices, subtotal, 12% VAT, total, cash sufficiency, and change from database values using integer centavos. The browser cannot set the sale totals or inventory result.
- Checkout locks product and inventory rows in stable ID order, creates an invoice, stores sale/item snapshots, deducts stock, and inserts attributed inventory history in one transaction. A database unique key makes retries idempotent.
- Added Owner and Staff sales history with invoice search, date range filters, pagination, and receipt links.
- Added a printable receipt with store settings, invoice, cashier, historical products/SKUs/units/prices, totals, cash/change, and the required text **Project Prototype — Not BIR Compliant**.
- Added Owner-only voiding. It locks the sale, restores stock once, writes attributed return history, then marks the sale voided in the same transaction. Receipt history remains available and shows the void actor and timestamp from that history.
- Added sales history navigation to the existing Owner and Staff sidebars. The POS layout retains the approved split product-picker/current-bill structure and RCS design tokens.

## Files created or modified

Created: `app/sales.php`, `pages/owner/sales_history.php`, `pages/staff/sales_history.php`, `pages/staff/sale_receipt.php`, `partials/sales_history_content.php`, `sql/migrations/004_stage4_pos_sales.sql`, `tools/migrate_stage4.php`, `tests/run_stage4_tests.php`, `tests/stage4_sale_worker.php`, `tests/stage4_browser.spec.js`, and `outputs/stage4/COMPLETION.md`.

Modified: `sql/schema.sql`, `app/bootstrap.php`, `index.php`, `pages/staff/pos_register.php`, `partials/owner-sidebar.php`, `partials/staff-sidebar.php`, `assets/css/app.css`, `assets/js/app.js`, `tests/run_stage3_tests.php`, `README.md`, and `DEVELOPMENT_ROADMAP.md`.

Screenshots and the print preview PDF are under `outputs/stage4/screenshots/`.

## Database changes

Applied `sql/migrations/004_stage4_pos_sales.sql` to the existing local MariaDB database. It adds:

- `sales.idempotency_key`, uniquely indexed, to prevent duplicate checkout retries.
- Nullable `sales.cash_received` and `sales.change_due` fields to preserve tender on reprints. They remain `NULL` for pre-Stage-4 sales because those values were never recorded.
- `sale_items.unit_snapshot` to retain each sold product's unit.

Existing sale rows and items were retained. Existing items were backfilled with the product's current unit because the old schema did not store a sold-unit snapshot; that value cannot be recovered if the unit had already changed. No additional void columns were needed: `sales.status` records the void state, while `inventory_history` records the Owner and timestamp for the `sale_void` return movements.

The migration runner is safe to rerun; it reports that the migration is already applied without changing data.

## Routes

- `GET /staff/pos` — POS register for Staff and Owner.
- `POST /staff/checkout` — authenticated, CSRF-protected cash checkout.
- `GET /staff/sales` and `GET /owner/sales` — sales history for Staff and Owner.
- `GET /sales/receipt?id=<sale-id>` — protected receipt and print view for Staff and Owner.
- `POST /owner/sales/void` — CSRF-protected Owner-only void action.

## Test results

- `php tests/run_stage4_tests.php`: **38 integration checks passed**, including product search/filter, cart and quantity validation, VAT/cash/change, sale snapshots, inventory/history writes, duplicate retries, Owner and Staff permissions, void rollback, repeated void rejection, and a two-process final-unit race.
- The Stage 4 runner also executed the existing Playwright setup: **1 browser scenario passed** at 1920×1080, 1440×900, and 1280×800. It exercised product search/category filtering, cart controls, empty-cart and insufficient-cash validation, checkout, receipt, sales history, font/logo loading, and print media. No page errors, failed non-navigation requests, or HTTP errors were observed.
- Screenshots: POS, receipt, and sales history at each target viewport (9 PNG files), plus a generated receipt print PDF at 1280×800.
- `php tests/run_auth_tests.php`: **27 checks passed**.
- `php tests/run_stage3_tests.php`: **35 checks passed**. Its low-stock assertion was adjusted to isolate the test product instead of assuming no other products exist in the database.
- PHP lint passed for all changed and new PHP files. The Stage 4 migration runner confirmed the migration is applied.
- Tests ran with PHP 8.2.12 and MariaDB 10.4.32. MySQL 8 was not available for direct execution; the schema and migration use the project's MySQL/MariaDB-compatible SQL.

## Screenshots

Each viewport directory contains `pos.png`, `receipt.png`, and `sales-history.png`. The `1280x800` directory also contains `receipt-print.pdf`.

## Limitations

- Pre-Stage-4 sales have no stored cash/change; receipts show “Not recorded” for those values. Their unit snapshot is the current product unit from migration time.
- Cash is the only payment method. Online checkout, payment gateways, refunds, BIR integration, and official BIR receipts are not implemented.
- Browser verification used Chromium only at the three requested desktop sizes.
- `PROJECT_REQUIREMENTS.md` was not present in the project, so it could not be used as an additional source of requirements.

## Manual testing

1. Start XAMPP Apache and MySQL. Existing Stage 3 installations should run `php tools/migrate_stage4.php` once; this local database has already been migrated.
2. Sign in with an Owner or Staff account. If required, create Staff with `php tools/create_staff.php` after Owner setup.
3. Open `http://localhost/RCS/staff/pos`, select an in-stock item, enter cash received, and complete the sale.
4. Open `http://localhost/RCS/staff/sales` or `http://localhost/RCS/owner/sales`, search for the invoice, and open its receipt. Use **Print Receipt** to print.
5. As Owner, void a completed sale from Owner Sales History and verify the receipt shows the void status and audit details and that stock was restored once. Sign in as Staff and verify no void action is available and a direct Owner void request is rejected.

## UI references and scope

The original `UI/` directory, including the approved POS reference, was not modified. POS remains cash-only. No online checkout, suppliers, purchase orders, delivery, BIR integration, advanced accounting, or Stage 5 work was started.
