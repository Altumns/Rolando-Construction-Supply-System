# Rolando Construction Supply System

RCS is a PHP web application for the Rolando Construction Supply store. The current implementation supports Owner and Staff accounts, product and inventory management, and a cash-only point of sale. The customer-facing shop pages are previews; online checkout is not connected.

## Current features

- Owner and Staff login, role-based access, session controls, and CSRF protection.
- Product categories, product details, archive/restore, stock levels, stock adjustments, and inventory history.
- Staff POS checkout with cash tender, VAT calculation, printable receipts, and sales history.
- Owner-only sale voiding with stock restoration and audit history.
- Shop, password-recovery, and reset-password pages remain previews where noted in the UI.

## Technology

- PHP 8.2+ and PDO.
- MySQL 8 or compatible MariaDB (the project has been verified with MariaDB 10.4).
- HTML, CSS, and vanilla JavaScript for the application interface.
- Node.js/npm and Playwright for browser tests only; there is no Composer manifest, PHP framework, or frontend build system.

## Project layout

| Path | Contents |
|---|---|
| `app/` | Database, authentication, catalog, inventory, sales, and view logic. |
| `pages/` | Role-based page files under `auth/`, `owner/`, `staff/`, and `shop/`. |
| `partials/` | Shared navigation, headers, and reusable page content. |
| `assets/` | CSS, JavaScript, fonts, and supplied logo assets. |
| `config/` | Required non-secret application settings and the local database example. |
| `sql/` | Current schema, starter data, and versioned migrations. |
| `tests/` | PHP integration tests and maintained Playwright browser tests. |
| `tools/` | Local account setup, migration, and design/asset utilities. |
| `UI/` | Original Stitch HTML references and the official design system. |
| `outputs/stage2/`, `outputs/stage3/`, `outputs/stage4/` | Setup and completion documentation; Stage 3/4 screenshot evidence is retained. |

## Run with XAMPP

1. Install PHP 8.2+ with PDO MySQL support and XAMPP with Apache and MySQL/MariaDB.
2. Put the project in `C:\xampp\htdocs\RCS` and start Apache and MySQL in the XAMPP Control Panel.
3. In phpMyAdmin, import `sql/schema.sql`, then `sql/seed.sql`. The seed adds categories and settings, not user accounts.
4. The default local database settings are `127.0.0.1:3306`, database `rcs_system`, user `root`, and an empty password. If your database differs, copy `config/database.local.example.php` to `config/database.local.php` and enter the local values there. That local file is ignored by Git. Environment variables `RCS_DB_HOST`, `RCS_DB_PORT`, `RCS_DB_NAME`, `RCS_DB_USER`, and `RCS_DB_PASSWORD` can also configure the connection.
5. Create the first Owner and Staff accounts using the tools below.
6. Open [http://localhost/RCS/login](http://localhost/RCS/login).

For an existing Stage 3 database, run `php tools/migrate_stage4.php` once to apply the POS migration. It is safe to rerun. A new installation already receives the current schema from `sql/schema.sql`.

You can use PHP's built-in server instead of Apache:

```powershell
cd C:\xampp\htdocs\RCS
php -S 127.0.0.1:8000 router.php
```

Then open [http://127.0.0.1:8000/login](http://127.0.0.1:8000/login).

## Create accounts

Create the first Owner from PowerShell in the project directory:

```powershell
php tools\create_owner.php
```

The CLI prompts for the account details and hides password entry. It stores a password hash and refuses to add another Owner if one already exists. There is no default account or public Owner setup route.

After the Owner exists, create each Staff account with:

```powershell
php tools\create_staff.php
```

## Run automated checks

Start the local MySQL/MariaDB service first. These integration suites use uniquely named temporary records and clean up their own fixtures:

```powershell
php tests\run_auth_tests.php
php tests\run_stage3_tests.php
php tests\run_stage4_tests.php
```

The Stage 4 runner also launches its configured Playwright scenario and saves POS, receipt, and sales-history screenshots under `outputs/stage4/screenshots/`.

For the Stage 3 Owner browser suite, install JavaScript dependencies with `npm ci`, set browser-test credentials for an existing local Owner, then run:

```powershell
$env:RCS_TEST_OWNER_USERNAME = "your-owner-username"
$env:RCS_TEST_OWNER_PASSWORD = "your-owner-password"
npm run test:browser
```

Set `RCS_TEST_BASE_URL` if the local app uses a different URL. `npm test` runs all maintained Playwright tests; `npm run test:smoke` checks that the login page loads. Browser tests require a running application and a local Owner account.

## Current limitations

- The shop has no online checkout, customer account system, payment gateway, or order fulfillment backend.
- Password recovery pages are previews; email recovery and password reset are not implemented.
- POS accepts cash only. Receipts include the prototype notice and are not BIR-compliant.
- Staff/user administration, supplier purchasing, delivery workflows, and advanced reporting are not implemented.
- Mobile and tablet layouts are outside the approved desktop scope.

## Project reports

- [Stage 2 setup guide](outputs/stage2/SETUP.md) and [completion report](outputs/stage2/COMPLETION.md)
- [Stage 3 completion report](outputs/stage3/COMPLETION.md)
- [Stage 4 completion report](outputs/stage4/COMPLETION.md)
