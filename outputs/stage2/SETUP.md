# RCS Stage 2 setup

## 1. Start the local services

In XAMPP Control Panel, start **Apache** and **MySQL**. Open phpMyAdmin at `http://localhost/phpmyadmin/`.

## 2. Create the database

Import these files in order using phpMyAdmin's **Import** tab:

1. `C:\xampp\htdocs\RCS\sql\schema.sql`
2. `C:\xampp\htdocs\RCS\sql\seed.sql`

The schema creates `rcs_system` and the eight application tables if they do not already exist. It does not drop or reset a database. The seed file adds starter categories and store settings, but no account or default password.

## 3. Set database credentials, if needed

The app reads `RCS_DB_HOST`, `RCS_DB_PORT`, `RCS_DB_NAME`, `RCS_DB_USER`, and `RCS_DB_PASSWORD` environment variables. The XAMPP defaults are `127.0.0.1:3306`, database `rcs_system`, user `root`, and an empty password.

If the local MySQL user has a password, copy `config\database.local.example.php` to `config\database.local.php` and edit the copy. The local file is ignored by Git and blocked from web requests. Keep real credentials out of `index.php` and other public files.

## 4. Create the first Owner

Open PowerShell and run:

```powershell
cd C:\xampp\htdocs\RCS
php tools\create_owner.php
```

Enter the Owner name, username, email, and a password of at least 12 characters when prompted. The password prompt hides typed characters. The tool uses `password_hash()` and refuses to create an Owner if one already exists. It is CLI-only; there is no public Owner setup URL or default password.

## 5. Add Staff accounts

After the Owner exists, run this command locally for each Staff account:

```powershell
php tools\create_staff.php
```

The tool also prompts for a unique username/email and a password of at least 12 characters. User management screens are not connected in Stage 2.

## 6. Open the application

With XAMPP Apache, open [http://localhost/RCS/login](http://localhost/RCS/login).

To use PHP's local server instead, run:

```powershell
cd C:\xampp\htdocs\RCS
php -S 127.0.0.1:8000 router.php
```

Then open [http://127.0.0.1:8000/login](http://127.0.0.1:8000/login).

Sessions use HTTP-only, SameSite=Lax cookies, rotate after login, and expire after 30 minutes of inactivity. HTTPS requests also receive Secure session cookies. Sign out from the bottom of the portal sidebar.

## 7. Run the checks

```powershell
cd C:\xampp\htdocs\RCS
php tests\run_auth_tests.php
```

The integration test expects the schema and seed data above. It starts a temporary PHP server, creates uniquely named temporary test records, exercises login/roles/CSRF/logout/session expiry, and removes its test records on completion.

## Database tables

| Table | Purpose |
| --- | --- |
| `users` | Owner, Staff, and reserved Customer identities; password hashes and account state. |
| `categories` | Product categories. |
| `products` | SKU, category, VAT-exclusive PHP prices, units, reorder levels, and archive flag. |
| `inventory` | One current whole-number stock quantity per product; database constraint prevents negative values. |
| `inventory_history` | Append-only stock movement snapshots and optional acting user. |
| `sales` | Receipt-level totals, status, staff actor, and 12% VAT. |
| `sale_items` | Product and price snapshots that preserve sales references to archived products. |
| `settings` | Store name, PHP currency, and VAT settings. |

## Stage 2 limits

Forgot-password and reset-password remain previews; email recovery and password change links are not enabled. Customer registration, online ordering, inventory mutations, POS transactions, sales processing, and reports are not connected. The login screen retains its approved “Keep me signed in” visual control, but persistent remember-me tokens are not implemented; session cookies expire when the browser session ends or after the idle timeout.

The current XAMPP service in this environment reports MariaDB 10.4.32. The schema was created and tested there and uses SQL compatible with MySQL 8, but a MySQL 8 server was not available for direct testing.
