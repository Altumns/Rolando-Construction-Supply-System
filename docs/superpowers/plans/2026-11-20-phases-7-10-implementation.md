# Phases 7-10 UI-First Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete all remaining Pass 1 UI implementation tasks across Phases 7-10 (Delivery & Truck Management, Financial & Reports, Notifications/Users/Settings/Backups, Polish & Accessibility) for the RCS 2 construction supply prototype.

**Architecture:** Next.js 14+ App Router with TypeScript, Tailwind CSS + shadcn/ui, Zustand stores with localStorage persistence, IndexedDB for photos/offline queue. All features are simulated — no real backend, auth, payments, GPS, or database. Clear "Simulated" badges on every simulated feature.

**Tech Stack:** Next.js 14 (App Router), TypeScript (strict), Tailwind CSS, shadcn/ui (Radix UI), Zustand, Recharts, Leaflet + React-Leaflet, idb (IndexedDB), xlsx, jsPDF, date-fns, Lucide React

**Spec:** `Project_Brief.md` (source of truth), `CLAUDE.md` (project instructions), existing codebase patterns

---

## Global Constraints

- **Prototype only** — no real authentication, database, payments, email/SMS, GPS, BIR invoicing, or route optimization
- **SimulatedBadge required** on every simulated feature (GPS, payments, email, backup, auth, route optimization)
- **Currency**: Philippine Peso (₱) — no decimals when .00
- **Languages**: English (default), Filipino
- **Responsive breakpoints**: Desktop (Owner), Tablet (Assistant), Mobile (Driver, Customer)
- **Role-based permissions**: Owner (full), Assistant (limited ops), Driver (mobile), Customer (public)
- **Data consistency**: POS sale → inventory decrement → sales history → cash register → notification
- **Stock reservation**: On order submit → reserve immediately; on approve → confirm; on reject/cancel/expire → release; on delivery → convert to deduction
- **Proof of delivery**: Required photo per stop before "Delivered" status (IndexedDB storage)
- **Offline POS**: Queue in IndexedDB, idempotency keys, conflict review on sync (Force/Adjust/Void)
- **Export**: PDF (jsPDF), Excel (xlsx) for reports
- **Accessibility**: WCAG AA, ARIA labels, keyboard navigation, focus management
- **Permissions**: Page-level guards in layouts + action-level guards via `usePermissions()`

---

## Review Focus

| Input / Failure Mode | Expected Behavior | Test Location |
|---------------------|-------------------|---------------|
| User accesses `/owner/trucks` as Assistant | Redirected to `/auth/role-select` (page guard) | Task 7.1 page guard test |
| Driver marks stop "Delivered" without photo | Button disabled, tooltip "Proof of delivery photo required" | Task 7.5 action guard test |
| Owner creates overlapping truck assignment | Assignment rejected, toast "Truck already on delivery" | Task 7.2 conflict validation test |
| GPS simulation runs >60s without update | Connection-lost state shown, last update timestamp | Task 7.4 GPS timeout test |
| Backup restore uploads invalid JSON | Preview shows validation errors, restore blocked | Task 9.3 schema validation test |
| Filipino language toggle | All user-facing text switches to PH translations | Task 10.2 i18n integration test |
| Screen reader on DeliveryTable | Proper table headers, row expansion announced, status badges have aria-label | Task 10.1 accessibility audit test |

---

## Phase 7: Delivery & Truck Management (Pass 1 — UI Complete)

### Task 7.1: Truck Management Page (`/owner/trucks`)

**Files:**
- Create: `src/app/owner/trucks/page.tsx`
- Create: `src/components/owner/deliveries/TruckTable.tsx`
- Create: `src/components/owner/deliveries/TruckDialog.tsx` (Create/Edit)
- Create: `src/components/owner/deliveries/TruckFilters.tsx`

**Interfaces:**
- Consumes: `useTrucks()`, `useDeliveryStore` actions (`createTruck`, `updateTruck`, `deleteTruck`), `useDrivers()` for driver assignment dropdown
- Produces: Truck CRUD UI with status badges, driver assignment, maintenance scheduling

- [ ] **Step 1: Write failing test for TruckTable rendering**
- [ ] **Step 2: Create TruckDialog with form validation (Zod)**
- [ ] **Step 3: Implement TruckTable with sorting, pagination, status badges, SimulatedBadge on GPS fields**
- [ ] **Step 4: Build page.tsx with tabs: Trucks / Maintenance Schedule**
- [ ] **Step 5: Add page-level permission guard (`manage_trucks`)**

### Task 7.2: Driver Management Page (`/owner/drivers`)

**Files:**
- Create: `src/app/owner/drivers/page.tsx`
- Create: `src/components/owner/deliveries/DriverTable.tsx`
- Create: `src/components/owner/deliveries/DriverDialog.tsx` (Create/Edit)
- Create: `src/components/owner/deliveries/DriverFilters.tsx`

**Interfaces:**
- Consumes: `useDrivers()`, `useDeliveryStore` actions (`createDriver`, `updateDriver`, `deleteDriver`), `useTrucks()` for truck assignment dropdown
- Produces: Driver CRUD UI with license tracking, status badges, truck assignment

- [ ] **Step 1: Write failing test for DriverTable rendering**
- [ ] **Step 2: Create DriverDialog with license expiry validation**
- [ ] **Step 3: Implement DriverTable with status badges (active/inactive/on-delivery/on-break)**
- [ ] **Step 4: Build page.tsx with tabs: Drivers / License Expiry Alerts**
- [ ] **Step 5: Add page-level permission guard (`manage_drivers`)**

### Task 7.3: Delivery Assignment Enhancement

**Files:**
- Modify: `src/components/owner/deliveries/AssignDeliveryDialog.tsx`
- Modify: `src/app/owner/deliveries/page.tsx`
- Create: `src/components/owner/deliveries/RouteSuggestionCard.tsx`

**Interfaces:**
- Consumes: `useTrucks({status: "available"})`, `useDrivers({status: "active"})`, `useRoutes()`, `assignDelivery` action
- Produces: Enhanced assignment dialog with route suggestions (labeled simulated), conflict prevention UI

- [ ] **Step 1: Add route suggestion display (from `useRoutes`) with "Simulated Route" badge**
- [ ] **Step 2: Show truck availability conflict warning before submit**
- [ ] **Step 3: Add multi-stop sequence editor (drag-drop or up/down buttons)**
- [ ] **Step 4: Display ETA, distance, remaining distance per stop (labeled simulated)**

### Task 7.4: Interactive Tracking Map (Owner View)

**Files:**
- Create: `src/components/maps/TrackingMap.tsx`
- Create: `src/components/maps/RouteMap.tsx`
- Create: `src/hooks/useSimulatedGPS.ts`
- Create: `src/app/owner/deliveries/tracking/[deliveryId]/page.tsx`

**Interfaces:**
- Consumes: `useDelivery(id)`, `useSimulatedGPS(deliveryId)` hook, `useTrucks()`, `useDrivers()`
- Produces: Leaflet map with animated markers, 15s GPS updates, route polyline, SimulatedBadge, connection-lost state

- [ ] **Step 1: Create `useSimulatedGPS` hook (15s interval, interpolation, 60s timeout, visibility pause)**
- [ ] **Step 2: Build TrackingMap with OpenStreetMap tiles, route polyline, truck/driver markers**
- [ ] **Step 3: Add "Simulated Tracking" badge on map and header, last update timestamp**
- [ ] **Step 4: Implement connection-lost state (red badge after 60s no update)**
- [ ] **Step 5: Create tracking detail page with stop list, ETA, proof photos**

### Task 7.5: Driver Mobile Interface (`/driver/deliveries/[id]`)

**Files:**
- Modify: `src/app/driver/deliveries/[id]/page.tsx` (replace PagePlaceholder)
- Create: `src/components/driver/DeliveryMap.tsx`
- Create: `src/components/driver/StopCard.tsx`
- Create: `src/components/driver/ProofOfDeliveryModal.tsx`
- Create: `src/components/driver/FailedDeliveryModal.tsx`

**Interfaces:**
- Consumes: `useDelivery(id)`, `useDeliveryStore` actions (`updateDeliveryStatus`, `completeDeliveryStop`, `failDeliveryStop`), `useSimulatedGPS`, IndexedDB photo upload
- Produces: Mobile-first delivery view with route map, stop sequence, status actions, mandatory photo upload

- [ ] **Step 1: Build DeliveryMap with current location (simulated), route, next stop highlight**
- [ ] **Step 2: Create StopCard with address, contact, instructions, status badge**
- [ ] **Step 3: Implement ProofOfDeliveryModal — camera/file input → IndexedDB → preview → submit**
- [ ] **Step 4: Enforce photo requirement: "Delivered" button disabled until photo uploaded per stop**
- [ ] **Step 5: Create FailedDeliveryModal with reason selector, notes, photo optional**
- [ ] **Step 6: Add action-level permission guards (`upload_proof_of_delivery`, `report_failed_delivery`)**

### Task 7.6: Customer Tracking (`/shop/tracking/[token]`)

**Files:**
- Modify: `src/app/shop/tracking/[token]/page.tsx`
- Create: `src/components/shop/TrackingView.tsx`

**Interfaces:**
- Consumes: `useDelivery` via guest token lookup (simulated), `useSimulatedGPS`
- Produces: Public tracking page with map, stop status, ETA, driver info (no auth required)

- [ ] **Step 1: Implement guest token → delivery lookup (mock mapping)**
- [ ] **Step 2: Build TrackingView with map, stop timeline, driver contact**
- [ ] **Step 3: Add SimulatedBadge on GPS elements**

---

## Phase 8: Financial & Reports (Pass 1 — UI Complete)

### Task 8.1: Expense Management Page (`/owner/expenses`)

**Files:**
- Create: `src/lib/store/useFinancialStore.ts` (expenses, cash flow, supplier payments)
- Create: `src/app/owner/expenses/page.tsx`
- Create: `src/components/owner/expenses/ExpenseTable.tsx`
- Create: `src/components/owner/expenses/ExpenseDialog.tsx`
- Create: `src/components/owner/expenses/ExpenseFilters.tsx`

**Interfaces:**
- Consumes: `useExpenses()`, `useFinancialStore` actions, `useAuthStore` for submittedBy
- Produces: Expense CRUD with categories, recurring config, receipt upload (IndexedDB), approval workflow

- [ ] **Step 1: Create useFinancialStore with expenses, cash flow, supplier payments, refunds**
- [ ] **Step 2: Build ExpenseDialog with category select, recurring config, receipt upload (IndexedDB)**
- [ ] **Step 3: Implement ExpenseTable with status badges (pending/approved/rejected/paid), approval actions (owner only)**
- [ ] **Step 4: Add assistant expense submission with owner-defined limits (approval required over limit)**
- [ ] **Step 5: Add page-level guard (`view_expenses`, `manage_expenses`)**

### Task 8.2: Cash Flow Page (`/owner/cash-flow`)

**Files:**
- Create: `src/app/owner/cash-flow/page.tsx`
- Create: `src/components/owner/financial/CashFlowSummary.tsx`
- Create: `src/components/owner/financial/CashFlowChart.tsx` (Recharts)
- Create: `src/components/owner/financial/PaymentMethodBreakdown.tsx`

**Interfaces:**
- Consumes: `useFinancialStore.getCashFlowSummary()`, `usePOSStore` sales, `useOrderStore` online orders, `useDeliveryStore` fees
- Produces: Daily/monthly summaries, payment method breakdown, recorded cash balance, charts

- [ ] **Step 1: Build CashFlowSummary cards (income, expense, net, balance)**
- [ ] **Step 2: Create CashFlowChart (area chart) with date filter (daily/weekly/monthly/custom)**
- [ ] **Step 3: Add PaymentMethodBreakdown (pie chart) with online vs in-store toggle**
- [ ] **Step 4: Add page-level guard (`view_cash_flow`)**

### Task 8.3: Reports Hub (`/owner/reports`) — 8 Report Types

**Files:**
- Create: `src/app/owner/reports/page.tsx`
- Create: `src/components/owner/reports/ReportSelector.tsx`
- Create: `src/components/owner/reports/ReportViewer.tsx`
- Create: `src/components/owner/reports/ReportFilters.tsx`
- Create: `src/lib/utils/reportGenerators.ts` (8 report types)
- Create: `src/lib/utils/exportUtils.ts` (PDF, Excel, Print)

**Interfaces:**
- Consumes: All stores via selectors, `ReportFilter` type, `exportToPDF()`, `exportToExcel()`, `printReport()`
- Produces: 8 report types with filters, tables, charts, totals, export/print

**Report Types:**
1. Sales Reports
2. Product Sales Reports
3. Inventory Reports
4. Payment Reports
5. Delivery Reports
6. Supplier Reports
7. Expense Reports
8. Cash Flow Reports

- [ ] **Step 1: Create reportGenerators.ts with 8 generator functions returning ReportData**
- [ ] **Step 2: Build ReportFilters (date range, groupBy, includeOnline/includeInStore, categories, methods)**
- [ ] **Step 3: Implement ReportViewer with table, summary cards, chart (Recharts), pagination**
- [ ] **Step 4: Add PDF export (jsPDF + autoTable), Excel export (xlsx), Print CSS**
- [ ] **Step 5: Build Reports page with selector tabs, all 8 reports accessible**
- [ ] **Step 6: Add page-level guard (`view_sales_reports`)**

---

## Phase 9: Notifications, Users, Settings, Backups (Pass 1 — UI Complete)

### Task 9.1: Notification Center (`/owner/notifications`)

**Files:**
- Create: `src/lib/store/useNotificationStore.ts`
- Create: `src/app/owner/notifications/page.tsx`
- Create: `src/components/owner/notifications/NotificationCenter.tsx`
- Create: `src/components/owner/notifications/NotificationBell.tsx` (in OwnerHeader)
- Create: `src/components/owner/notifications/EmailPreviewModal.tsx`

**Interfaces:**
- Consumes: `useNotifications()`, `useNotificationStore` actions (`markRead`, `add`)
- Produces: Notification list with read/unread, categories, filters, priority, role filter, email preview modal

- [ ] **Step 1: Create useNotificationStore with categories, priorities, role filtering, localStorage persistence**
- [ ] **Step 2: Build NotificationCenter with tabs (All/Unread), category filters, priority badges**
- [ ] **Step 3: Add NotificationBell to OwnerHeader with unread count badge**
- [ ] **Step 4: Implement EmailPreviewModal for email-simulated notifications (SimulatedBadge)**
- [ ] **Step 5: Add page-level guard (`view_notifications`)**

### Task 9.2: User Management (`/owner/users`)

**Files:**
- Create: `src/app/owner/users/page.tsx`
- Create: `src/components/owner/users/UserTable.tsx`
- Create: `src/components/owner/users/UserDialog.tsx` (Create/Edit)
- Create: `src/components/owner/users/PermissionMatrix.tsx`

**Interfaces:**
- Consumes: `useAuthStore` users, `useAuthStore` actions (`createUser`, `updateUser`, `deactivateUser`), `ROLE_PERMISSIONS`
- Produces: User CRUD with role selection, permission matrix (checkbox grid), status toggle, 2FA UI (simulated)

- [ ] **Step 1: Build UserTable with role badge, status, last login, actions**
- [ ] **Step 2: Create UserDialog with role select, permission matrix (PermissionMatrix component)**
- [ ] **Step 3: Implement PermissionMatrix — roles × permissions grid with "Owner gets all" lock**
- [ ] **Step 4: Add 2FA toggle UI (SimulatedBadge) — no real implementation**
- [ ] **Step 5: Add page-level guard (`view_users`, `manage_users`)**

### Task 9.3: Settings Page (`/owner/settings`)

**Files:**
- Create: `src/app/owner/settings/page.tsx`
- Create: `src/components/owner/settings/SettingsTabs.tsx`
- Create: `src/components/owner/settings/BusinessInfoForm.tsx`
- Create: `src/components/owner/settings/BusinessHoursForm.tsx`
- Create: `src/components/owner/settings/DeliveryConfigForm.tsx`
- Create: `src/components/owner/settings/POSSettingsForm.tsx`
- Create: `src/components/owner/settings/OrderSettingsForm.tsx`
- Create: `src/components/owner/settings/InventorySettingsForm.tsx`
- Create: `src/components/owner/settings/SecuritySettingsForm.tsx`
- Create: `src/components/owner/settings/WebsiteCustomizationForm.tsx`
- Create: `src/components/owner/settings/SimulatedFeaturesPage.tsx`

**Interfaces:**
- Consumes: `useSettingsStore`, `useSettingsStore` actions, `SystemSettings` type
- Produces: Centralized settings with 10 tabs, all forms with validation, simulated features documentation

- [ ] **Step 1: Create SettingsTabs with 10 tabs (Business, Hours, Delivery, POS, Orders, Inventory, Security, Website, Simulated, Advanced)**
- [ ] **Step 2: Build each form with Zod validation, live preview where applicable**
- [ ] **Step 3: Implement WebsiteCustomizationForm: logo, banner, announcements (draft/published/archived), hours, delivery info, featured products**
- [ ] **Step 4: Create SimulatedFeaturesPage listing all simulated features with descriptions (from `SIMULATED_FEATURES` registry)**
- [ ] **Step 5: Add page-level guard (`manage_settings`)**

### Task 9.4: Backup Management (`/owner/backups`)

**Files:**
- Create: `src/app/owner/backups/page.tsx`
- Create: `src/components/owner/backups/BackupHistoryTable.tsx`
- Create: `src/components/owner/backups/BackupDialog.tsx` (Manual trigger)
- Create: `src/components/owner/backups/RestoreDialog.tsx` (Upload → validate → preview → confirm)
- Create: `src/lib/utils/backupUtils.ts` (export, import, validate)

**Interfaces:**
- Consumes: All stores via `getState()`, `backupUtils.exportAll()`, `backupUtils.importAll()`, `backupUtils.validateBackup()`
- Produces: Backup history table, manual backup download, restore simulation with preview diff

- [ ] **Step 1: Create backupUtils.ts — JSON export of all store data, schema validation, diff preview**
- [ ] **Step 2: Build BackupHistoryTable with simulated automatic backups (timestamp, status, size, type)**
- [ ] **Step 3: Implement BackupDialog — trigger manual backup → download JSON file**
- [ ] **Step 4: Create RestoreDialog — file upload → validate schema → show diff preview (records added/updated/deleted) → confirm → replace localStorage/IndexedDB**
- [ ] **Step 5: Add SimulatedBadge on all backup/restore actions**
- [ ] **Step 6: Add page-level guard (`manage_backups`)**

### Task 9.5: Activity Logs (`/owner/activity-logs`)

**Files:**
- Create: `src/app/owner/activity-logs/page.tsx`
- Create: `src/components/owner/activity-logs/ActivityLogTable.tsx`
- Create: `src/components/owner/activity-logs/ActivityLogFilters.tsx`
- Create: `src/lib/store/useActivityLogStore.ts` (or extend notification store)

**Interfaces:**
- Consumes: `useActivityLogs()`, filters (date, user, action, entity, severity)
- Produces: Searchable log table with before/after values, pagination, export

- [ ] **Step 1: Create useActivityLogStore with auto-logging on store mutations (subscribe to all stores)**
- [ ] **Step 2: Build ActivityLogTable with expandable rows showing before/after JSON diff**
- [ ] **Step 3: Add filters: date range, user, action type, entity type, severity**
- [ ] **Step 4: Add page-level guard (`view_activity_logs`)**

---

## Phase 10: Polish, Accessibility & Simulated vs Real Distinction (Pass 1 — UI Complete)

### Task 10.1: Accessibility Audit & Fixes

**Files:**
- Modify: All components (add ARIA labels, roles, keyboard handlers)
- Create: `src/lib/utils/a11y.ts` (focus trap, announcer)

**Interfaces:**
- Consumes: Existing component props
- Produces: WCAG AA compliant components

- [ ] **Step 1: Run automated audit (axe-core) on all pages**
- [ ] **Step 2: Add ARIA labels to all interactive elements (buttons, inputs, tables, modals)**
- [ ] **Step 3: Implement focus management in modals (trap focus, restore on close)**
- [ ] **Step 4: Ensure color contrast ratios ≥ 4.5:1 (text), ≥ 3:1 (UI elements)**
- [ ] **Step 5: Add keyboard navigation to all custom components (arrow keys in tables, Escape to close)**
- [ ] **Step 6: Test with screen reader (NVDA/VoiceOver) — verify announcements**

### Task 10.2: Filipino Translations (EN/PH)

**Files:**
- Create: `public/locales/en.json`, `public/locales/ph.json`
- Create: `src/lib/i18n/translations.ts`, `src/lib/i18n/useTranslation.ts`
- Modify: All components to use `t('key')` instead of hardcoded strings

**Interfaces:**
- Consumes: `useTranslation()` hook, locale JSON files
- Produces: Complete EN/PH translation coverage

- [ ] **Step 1: Create translation JSON structure with all user-facing strings**
- [ ] **Step 2: Build useTranslation hook with localStorage persistence, fallback to EN**
- [ ] **Step 3: Replace all hardcoded strings in components with `t('key')`**
- [ ] **Step 4: Test language toggle in all 4 role layouts**

### Task 10.3: Simulated vs Real Backend Distinction

**Files:**
- Create: `src/lib/utils/simulated.ts` (SIMULATED_FEATURES registry)
- Create: `src/app/owner/settings/simulated-features/page.tsx`
- Modify: `SimulatedBadge` component to accept feature ID for registry lookup
- Modify: All simulated features to use `SimulatedBadge` with feature ID

**Interfaces:**
- Consumes: `SIMULATED_FEATURES` array, `SimulatedBadge` feature prop
- Produces: Centralized registry, dedicated documentation page, badges on all simulated features

- [ ] **Step 1: Create SIMULATED_FEATURES registry with {id, name, description, realBackendNeeded, backendServices[], limitations[]}**
- [ ] **Step 2: Update SimulatedBadge to show tooltip with description on hover**
- [ ] **Step 3: Build `/owner/settings/simulated-features` page with searchable table**
- [ ] **Step 4: Add toast on first visit: "This is a prototype. All data and features are simulated."**
- [ ] **Step 5: Verify every simulated feature has badge (GPS, payments, email, backup, auth, routing, BIR receipts)**

### Task 10.4: Responsive Testing & Polish

**Files:**
- Modify: Global styles, component responsive classes
- Create: `src/styles/print.css` (receipt print layout)

**Interfaces:**
- Consumes: Tailwind breakpoints, component responsive props
- Produces: Working layouts on Desktop (1920px), Tablet (768px), Mobile (375px)

- [ ] **Step 1: Test Owner dashboard on 1920px, 1366px, 1024px**
- [ ] **Step 2: Test Assistant pages on 768px, 1024px**
- [ ] **Step 3: Test Driver pages on 375px, 414px (iPhone SE, iPhone 12/13/14)**
- [ ] **Step 4: Test Customer shop on 375px, 768px, 1366px**
- [ ] **Step 5: Fix any horizontal overflow, text truncation, touch target sizes (≥44px)**
- [ ] **Step 6: Verify print receipt layout (@media print, @page margins)**

### Task 10.5: Simulated Data Consistency Verification

**Files:**
- Create: `src/lib/utils/consistencyCheck.ts`
- Modify: Store actions to call `syncRelatedStores()` on mutations

**Interfaces:**
- Consumes: All store states
- Produces: Verification that cross-store data stays consistent

- [ ] **Step 1: Implement syncRelatedStores() called from each store action that affects other domains**
- [ ] **Step 2: Test: POS sale → inventory decrement → sales history → cash register → notification**
- [ ] **Step 3: Test: Online order → reservation → approval → delivery → completion → stock conversion**
- [ ] **Step 4: Test: Stock count discrepancy → adjustment → movement history → low stock alert**
- [ ] **Step 5: Test: Expense approval → cash flow entry → supplier payment balance**

### Task 10.6: Error/Empty/Loading States & Final Verification

**Files:**
- Modify: All pages to have proper empty states, error boundaries, loading skeletons
- Create: `src/components/ui/ErrorBoundary.tsx`

**Verification Commands:**
- [ ] `npm run type-check` — zero errors
- [ ] `npm run lint` — zero errors
- [ ] `npm run build` — successful production build
- [ ] `npm run test` — all tests pass (if test suite exists)
- [ ] Cross-browser: Chrome, Firefox, Safari (latest)
- [ ] Device testing: Desktop, iPad, iPhone (responsive)
- [ ] Lighthouse accessibility > 90 on all main pages
- [ ] No console errors in production build

---

## File Structure Summary (New Files)

```
src/
├── app/
│   ├── owner/
│   │   ├── trucks/page.tsx
│   │   ├── drivers/page.tsx
│   │   ├── expenses/page.tsx
│   │   ├── cash-flow/page.tsx
│   │   ├── reports/page.tsx
│   │   ├── notifications/page.tsx
│   │   ├── users/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── settings/simulated-features/page.tsx
│   │   ├── backups/page.tsx
│   │   ├── activity-logs/page.tsx
│   │   └── deliveries/tracking/[deliveryId]/page.tsx
│   ├── driver/
│   │   └── deliveries/[id]/page.tsx (replace placeholder)
│   └── shop/tracking/[token]/page.tsx
├── components/
│   ├── owner/
│   │   ├── deliveries/
│   │   │   ├── TruckTable.tsx, TruckDialog.tsx, TruckFilters.tsx
│   │   │   ├── DriverTable.tsx, DriverDialog.tsx, DriverFilters.tsx
│   │   │   ├── AssignDeliveryDialog.tsx (enhanced)
│   │   │   └── RouteSuggestionCard.tsx
│   │   ├── expenses/
│   │   │   ├── ExpenseTable.tsx, ExpenseDialog.tsx, ExpenseFilters.tsx
│   │   ├── financial/
│   │   │   ├── CashFlowSummary.tsx, CashFlowChart.tsx, PaymentMethodBreakdown.tsx
│   │   ├── reports/
│   │   │   ├── ReportSelector.tsx, ReportViewer.tsx, ReportFilters.tsx
│   │   ├── notifications/
│   │   │   ├── NotificationCenter.tsx, NotificationBell.tsx, EmailPreviewModal.tsx
│   │   ├── users/
│   │   │   ├── UserTable.tsx, UserDialog.tsx, PermissionMatrix.tsx
│   │   ├── settings/
│   │   │   ├── SettingsTabs.tsx, BusinessInfoForm.tsx, BusinessHoursForm.tsx
│   │   │   ├── DeliveryConfigForm.tsx, POSSettingsForm.tsx, OrderSettingsForm.tsx
│   │   │   ├── InventorySettingsForm.tsx, SecuritySettingsForm.tsx
│   │   │   ├── WebsiteCustomizationForm.tsx, SimulatedFeaturesPage.tsx
│   │   ├── backups/
│   │   │   ├── BackupHistoryTable.tsx, BackupDialog.tsx, RestoreDialog.tsx
│   │   └── activity-logs/
│   │       ├── ActivityLogTable.tsx, ActivityLogFilters.tsx
│   ├── driver/
│   │   ├── DeliveryMap.tsx, StopCard.tsx
│   │   ├── ProofOfDeliveryModal.tsx, FailedDeliveryModal.tsx
│   ├── shop/
│   │   └── TrackingView.tsx
│   ├── maps/
│   │   ├── TrackingMap.tsx, RouteMap.tsx
│   └── ui/
│       └── ErrorBoundary.tsx
├── lib/
│   ├── store/
│   │   ├── useFinancialStore.ts
│   │   ├── useNotificationStore.ts
│   │   └── useActivityLogStore.ts
│   ├── hooks/
│   │   └── useSimulatedGPS.ts
│   ├── utils/
│   │   ├── reportGenerators.ts, exportUtils.ts, backupUtils.ts
│   │   ├── simulated.ts, consistencyCheck.ts, a11y.ts
│   └── i18n/
│       ├── translations.ts, useTranslation.ts
└── public/locales/
    ├── en.json, ph.json
```

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-11-20-phases-7-10-implementation.md`. Please review the plan. Which execution approach would you prefer?**

- **Subagent-driven** - A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** - I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the design.

**For this plan I recommend Subagent-driven, because the 26 tasks have clear independent boundaries (separate pages/components/stores) but share interfaces (store actions, types, permissions) that benefit from fresh reviewer verification at each boundary. A shipped mistake in permission guards or data consistency would cascade across multiple pages.**