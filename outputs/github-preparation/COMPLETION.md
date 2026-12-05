# GitHub repository preparation

## Files removed

- `outputs/chrome-profile/` — 545 generated Chrome profile files (about 188 MB). The eight Chrome processes using this exact project-local profile were stopped before removing it.
- `outputs/screenshots/` — 75 unreferenced visual-review captures and contact sheets (about 7.5 MB). The capture scripts remain available to regenerate them.
- `outputs/login-preview/` — the standalone Stage 1 preview was obsolete; no route, script, or documentation depended on it.
- `outputs/tailwind-export.png` and generated `tools/tailwind-export.html`.
- `.impeccable/hook.cache.json` and Playwright's generated `test-results/` directory.
- One-off diagnostic Playwright files: `tests/debug_adjust.spec.js`, `tests/debug_adjust_1440.spec.js`, `tests/debug_adjust_1440_v2.spec.js`, and `tests/login.spec.js`.
- Their diagnostic logs and screenshots under `tests/`.

The debug specs were not part of the maintained test suite: they only logged a manual stock-adjustment session, had no assertions, and wrote local diagnostic artifacts. Playwright discovery is now explicit. The maintained tests are `browser_verification.spec.js`, `simple.spec.js`, and `stage4_browser.spec.js`.

## Files preserved

- Application source in `app/`, `pages/`, `partials/`, `assets/`, and `router.php`.
- `config/app.php`, `config/database.local.example.php`, and `config/.htaccess`.
- `sql/schema.sql`, `sql/seed.sql`, and `sql/migrations/004_stage4_pos_sales.sql`.
- Owner/Staff account tools, migration tools, and existing design/asset utilities in `tools/`.
- The maintained PHP integration tests and Playwright tests.
- `UI/` references, the supplied logo files, `.impeccable/config.json`, `README.md`, and `DEVELOPMENT_ROADMAP.md`.
- Stage 2/3/4 completion reports and setup guide. Stage 3 and Stage 4 screenshots remain because those reports identify them as verification evidence.
- `node_modules/` remains in the local workspace for testing and is excluded from Git by `.gitignore`; `package-lock.json` is retained for reproducible installation.

No application database rows were reset or deleted. The existing Stage 3 browser suite creates sample categories/products and may leave those test fixtures in the local database; those rows were left untouched.

## Files added or updated

- Updated `.gitignore` for local DB credentials, environment files, dependency folders, Playwright output, browser profiles, generated captures, logs, caches, and OS/editor workspace files. It does not ignore all of `outputs/`; documented Stage 3/4 screenshots and completion reports remain eligible for review.
- Rewrote `README.md` with the application scope, stack, directory map, XAMPP/database setup, account setup, migration instructions, test commands, and current limitations.
- Updated `package.json` with useful Playwright test scripts and marked this non-publishable PHP project private.
- Dependency review found no Composer manifest or PHP vendor directory. The npm dependency is Playwright for browser testing; `package-lock.json` is retained.
- Updated `playwright.config.js` to discover only the maintained browser suites.
- Changed `tests/browser_verification.spec.js` to read its Owner credentials and base URL from `RCS_TEST_OWNER_USERNAME`, `RCS_TEST_OWNER_PASSWORD`, and optional `RCS_TEST_BASE_URL`. No local Owner password is embedded in that browser test now.
- Added this completion report under `outputs/github-preparation/`.

## Security review

- `config/database.local.php` and `.env` are absent. No database dump or local credential file was found. `config/app.php` contains the documented XAMPP defaults and reads overrides from environment variables; it contains no real password or token.
- The previous fixed Owner browser-test login was removed. Stage 2/3/4 integration tests use fixed passwords only for randomly named temporary fixture accounts and clean those accounts on completion; Stage 4's browser fixture is temporary as well.
- No recognizable API key or access-token pattern was found in current source files.
- This directory has no `.git` folder, so its Git history and any previously tracked secrets cannot be audited. If a real credential was committed in a different repository/history, removing it from these current files would not remove it from that history; rotate it if applicable.

## Verification

- PHP syntax check across the project PHP files: **passed**.
- Stage 2 authentication suite: **27 checks passed**.
- Stage 3 integration suite: **35 checks passed**.
- Stage 4 integration suite: **38 checks passed**; its Playwright scenario passed at the three desktop sizes and confirmed POS, sales history, receipt, and print behavior.
- `npm run test:smoke`: **1 passed**.
- The full Stage 3 Playwright browser suite passed **60/60** immediately before the credential was moved out of source. It now requires the Owner environment variables listed above; no Owner test credentials were present in this execution environment to rerun that credential-gated suite after the change.
- Login and public Shop route smoke checks returned HTTP 200. Owner/Staff access, POS, sales history, and receipt routes were verified by the integration suites. The Stage 4 migration file remains present.
- Generated `test-results/` output from the smoke test was removed after verification.

## Git status and review

- `git status --short --branch`, `git diff --check`, and `git remote -v` cannot run here because `C:\xampp\htdocs\RCS` is not currently a Git repository. No branch or remote was created or changed, and no commit or push was made.
- The current files are ready for review before the first push, but GitHub setup is not complete until the user initializes/reviews the local repository and confirms the intended remote.

Recommended first review/commit set: application source, `config/app.php`, `config/database.local.example.php`, SQL schema/seed/migrations, maintained tests, required tools, `package.json`/`package-lock.json`, `.gitignore`, README/roadmap, original `UI/` references, Stage 2/3/4 documents and their documented screenshots, and this report. Exclude `node_modules/`, `config/database.local.php`, `.env` files, browser profiles, generated scratch captures, logs, and Playwright result folders.

## Remaining manual review

1. Set `RCS_TEST_OWNER_USERNAME` and `RCS_TEST_OWNER_PASSWORD` in the local shell before rerunning `npm run test:browser`.
2. Review the local MariaDB for the browser suite's sample category/product fixtures if desired; no database rows were removed during this cleanup.
3. After review, initialize Git and inspect `git status`, `git diff --check`, and the planned file list. Add the correct remote only when the user has selected the GitHub repository.
