# RCS Development Roadmap

## Stage 1 — Desktop UI reproduction

Complete: approved desktop UI references and design system established. Original references remain in `UI/`.

## Stage 2 — PHP/MySQL foundation and authentication

Complete: PDO/database foundation, existing schema and seed data, Owner/Staff login, role checks, CSRF protection, and session controls. See `outputs/stage2/COMPLETION.md`.

## Stage 3 — Categories, products, and inventory backend

Complete: category, product, and inventory backend with integration checks and desktop screenshots. See `outputs/stage3/COMPLETION.md`.

## Stage 4 — POS, sales processing, and printable receipts

Complete: cash POS checkout, stock deduction, sale snapshots, sales history, printable receipts, and Owner-only voiding. Existing database extended by migration `004_stage4_pos_sales.sql`; local MariaDB migration applied and tested. See `outputs/stage4/COMPLETION.md`.

## Stage 5 and later

Not started. No later-stage work is included in Stage 4.
