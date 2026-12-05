# RCS Stage 2 completion report

## Directory additions

```text
app/                 PDO, authentication, session, and security helpers
config/              Environment configuration and local credential example
sql/                 MySQL schema and safe seed data
tests/               Authentication and database integration checks
tools/               CLI-only Owner and Staff account setup
outputs/stage2/      Setup and completion documentation
```

The approved 21 screen files remain in `pages/`; shared navigation is in `partials/`; local CSS and JavaScript remain under `assets/`. Original references under `UI/` were not modified.

## Database

`sql/schema.sql` creates eight tables: `users`, `categories`, `products`, `inventory`, `inventory_history`, `sales`, `sale_items`, and `settings`. The tables use primary and foreign keys, unique SKU/username/email/receipt constraints, supporting indexes, timestamps, and decimal PHP money fields. Stock quantities are whole signed integers with database checks that reject negative quantities. Product deletion is restricted when inventory history or sale history refers to it; archive state preserves those rows. Prices are VAT-exclusive and sales use 12% VAT. `sql/seed.sql` inserts categories and settings idempotently and does not create a default user.

## Authentication and roles

- Login accepts an email address or username; passwords use `password_hash()` and `password_verify()`.
- Login regenerates the session ID. Cookies are HTTP-only, SameSite=Lax, Secure over HTTPS, and sessions expire after 30 minutes idle.
- Login and logout require CSRF tokens. Preview forms receive tokens and server-side POSTs without a valid token are rejected.
- Owner routes require Owner. Staff routes allow Staff and Owner. Staff users are redirected away from Owner routes.
- `tools/create_owner.php` is a local CLI-only, one-time setup flow guarded by a MySQL advisory lock. It refuses additional Owner creation after the first Owner exists.
- `tools/create_staff.php` creates password-hashed Staff accounts locally after the initial Owner exists.
- Customer role is reserved; customer signup and customer login are not enabled.

## Files created or updated

Created: `app/*.php`, `config/app.php`, `config/.htaccess`, `config/database.local.example.php`, `.gitignore`, `sql/schema.sql`, `sql/seed.sql`, `tests/run_auth_tests.php`, `tools/cli_helpers.php`, `tools/create_owner.php`, `tools/create_staff.php`, `outputs/stage2/SETUP.md`, `outputs/stage2/COMPLETION.md`.

Updated: `index.php`, `router.php`, `.htaccess`, `assets/css/app.css`, `assets/js/app.js`, `pages/auth/login.php`, `pages/auth/forgot_password.php`, `pages/auth/reset_password.php`, `partials/owner-sidebar.php`, `partials/staff-sidebar.php`, and `README.md`.

## Verification

- Imported `schema.sql` and `seed.sql` against the local XAMPP database service and verified all eight tables.
- `php tests/run_auth_tests.php`: **27 checks passed** covering database schema/seed, negative stock rejection, one-time Owner setup protection, preview-only recovery pages, unauthenticated route blocking, valid/invalid login, CSRF, SQL injection input, both roles, session regeneration, logout, idle session expiration, CSS delivery, and protection of config/SQL files.
- Ran `php -l` on every changed PHP file with no syntax errors.
- The integration suite cleaned up its temporary test accounts and product rows afterward.
- Runtime database here is MariaDB 10.4.32, not MySQL 8; direct MySQL 8 execution was unavailable.

## Not implemented in Stage 2

Email password recovery, persistent remember-me tokens, customer accounts, inventory operations, POS/sales transactions, reports, and connected user-management screens remain for later stages. The 21 approved pages remain visual previews for those operations.
