# UI-First Revised Roadmap for Phases 7-10 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build complete visual interfaces for all remaining modules (Phases 7-10) first, then implement functionality in a second pass.

**Architecture:** Two-pass approach — Pass 1 builds all UI with realistic mock data and simulated interactions; Pass 2 connects UI to Zustand stores and business logic. Preserves working Phases 0-6 unchanged.

**Tech Stack:** Next.js 15 App Router, Tailwind CSS + shadcn/ui, Zustand + localStorage, Recharts, Leaflet, Lucide React, TypeScript (strict)

**Spec:** Project_Brief.md, CLAUDE.md (project), Phase 7-10 requirements from revised roadmap

## Global Constraints

- **Do not break Phases 0-6** — all existing functionality must remain intact
- **Do not remove existing functionality** — only add new UI/pages
- **TypeScript strict mode** — all new interfaces must be properly typed
- **Design system compliance** — use established color tokens, spacing, typography
- **SimulatedBadge required** on all simulated features (GPS, payments, email, backup, auth)
- **Responsive breakpoints** — Desktop (Owner), Tablet (Assistant), Mobile (Driver/Customer)
- **Philippine Peso (₱)** — no decimals when .00
- **Languages** — English (default), Filipino
- **Build must pass** after each implementation step
- **Keep project runnable** — no disconnected prototypes

## Review Focus

1. **Hydration mismatches** — SSR/Client data divergence (fixed in Phase 6, must not regress)
2. **Role-based access** — Page-level and action-level guards must be visually present even if not yet functional
3. **Mock data consistency** — Related entities (products, orders, deliveries, trucks, drivers) must have coherent sample data
4. **Mobile-first driver pages** — Touch targets, bottom navigation, viewport handling
5. **Accessibility** — ARIA labels, keyboard navigation, contrast (WCAG AA)

---

## PASS 1: COMPLETE THE UI (Visual Implementation)

### Phase 7 UI: Delivery & Truck Management

#### Task 7.1: Owner Delivery Dashboard (`/owner/deliveries`)

**Files:**
- Create: `src/app/owner/deliveries/page.tsx`
- Create: `src/components/owner/deliveries/DeliveryTable.tsx`
- Create: `src/components/owner/deliveries/DeliveryFilters.tsx`
- Create: `src/components/owner/deliveries/AssignDeliveryDialog.tsx`
- Create: `src/components/owner/deliveries/DeliveryDetailDialog.tsx`

**Interfaces:**
- Consumes: `Delivery` type from `types/entities.ts`, mock deliveries from `lib/data/seed.ts`
- Produces: Delivery list with filters, pagination, status badges, assign dialog

- [ ] Create `Delivery` mock data generator in `lib/data/generators.ts` (15-20 sample deliveries with all statuses)
- [ ] Build `DeliveryTable` with columns: ID, Order #, Customer, Truck, Driver, Stops, Status, ETA, Actions
- [ ] Build `DeliveryFilters` (status, date range, truck, driver, search)
- [ ] Build `AssignDeliveryDialog` — truck select, driver select, multi-stop sequence builder, suggested route preview (labeled simulated), date/time picker
- [ ] Build `DeliveryDetailDialog` with tabs: Overview, Stops, Timeline, Proof of Delivery
- [ ] Add SimulatedBadge on route preview map and GPS tracking
- [ ] Implement responsive table (horizontal scroll on mobile, card layout on <768px)
- [ ] Add loading skeleton, empty state, error state
- [ ] Verify build passes and page renders at `/owner/deliveries`

#### Task 7.2: Owner Truck Management (`/owner/trucks`)

**Files:**
- Create: `src/app/owner/trucks/page.tsx`
- Create: `src/components/owner/trucks/TruckTable.tsx`
- Create: `src/components/owner/trucks/TruckFormDialog.tsx`
- Create: `src/components/owner/trucks/TruckDetailDialog.tsx`

**Interfaces:**
- Consumes: `Truck` type, mock trucks from seed
- Produces: Truck CRUD UI, status management

- [ ] Create `Truck` mock data (8-10 trucks with plates, statuses, assignments)
- [ ] Build `TruckTable`: Plate, Capacity, Status (Available/On Delivery/Maintenance), Assigned Driver, Current Delivery, Actions
- [ ] Build `TruckFormDialog` for create/edit: plate, capacity, status, driver assignment
- [ ] Build `TruckDetailDialog`: Info, Current Delivery, Maintenance History, Assignment Conflicts
- [ ] Add conflict prevention UI — cannot assign same truck to overlapping deliveries (visual validation)
- [ ] Add SimulatedBadge on GPS tracking features
- [ ] Responsive design (table → cards on mobile)
- [ ] Verify build passes

#### Task 7.3: Owner Driver Management (`/owner/drivers`)

**Files:**
- Create: `src/app/owner/drivers/page.tsx`
- Create: `src/components/owner/drivers/DriverTable.tsx`
- Create: `src/components/owner/drivers/DriverFormDialog.tsx`
- Create: `src/components/owner/drivers/DriverDetailDialog.tsx`

**Interfaces:**
- Consumes: `Driver` type, mock drivers from seed
- Produces: Driver CRUD UI, assignment management

- [ ] Create `Driver` mock data (6-8 drivers with contact, license, assigned truck)
- [ ] Build `DriverTable`: Name, Contact, License, Status, Assigned Truck, Active Deliveries, Actions
- [ ] Build `DriverFormDialog`: name, phone, email, license, truck assignment
- [ ] Build `DriverDetailDialog`: Profile, Current Assignment, Delivery History, Performance Stats
- [ ] Responsive design
- [ ] Verify build passes

#### Task 7.4: Owner Interactive Tracking Map (`/owner/deliveries/[id]/tracking`)

**Files:**
- Create: `src/app/owner/deliveries/[id]/tracking/page.tsx`
- Create: `src/components/maps/TrackingMap.tsx`
- Create: `src/components/maps/RoutePreview.tsx`
- Create: `src/lib/hooks/useSimulatedGPS.ts` (UI-only version)

**Interfaces:**
- Consumes: Delivery with stops, simulated route coordinates
- Produces: Interactive map with animated markers, SimulatedBadge

- [ ] Build `TrackingMap` using Leaflet + OpenStreetMap tiles
- [ ] Show route polyline (labeled "Simulated Route")
- [ ] Show stop markers with sequence numbers
- [ ] Show animated truck marker with 15s update simulation (UI only)
- [ ] Show ETA, remaining distance per stop (labeled simulated)
- [ ] Add prominent "Simulated Tracking" badge on map and header
- [ ] Connection-lost state after 60s no update (visual only)
- [ ] Last update timestamp display
- [ ] Mobile-responsive map (full screen on mobile)
- [ ] Verify build passes

#### Task 7.5: Driver Mobile Dashboard (`/driver/dashboard`)

**Files:**
- Create: `src/app/driver/dashboard/page.tsx`
- Create: `src/components/driver/DriverBottomNav.tsx`
- Create: `src/components/driver/AssignedDeliveriesList.tsx`
- Create: `src/components/driver/DeliveryCard.tsx`

**Interfaces:**
- Consumes: Driver-specific deliveries (assigned to current driver)
- Produces: Mobile-first dashboard with bottom tab navigation

- [ ] Build `DriverBottomNav` with 3 tabs: Deliveries, Active, History
- [ ] Build `AssignedDeliveriesList` with card layout (mobile-optimized)
- [ ] Each `DeliveryCard`: Order #, Customer, Address, Status, ETA, Action buttons
- [ ] Status badges with consistent colors
- [ ] Touch-friendly targets (48px minimum)
- [ ] SimulatedBadge on GPS features
- [ ] Verify build passes and mobile viewport works

#### Task 7.6: Driver Delivery Detail (`/driver/deliveries/[id]`)

**Files:**
- Create: `src/app/driver/deliveries/[id]/page.tsx`
- Create: `src/components/driver/DriverDeliveryDetail.tsx`
- Create: `src/components/driver/StopActions.tsx`
- Create: `src/components/driver/ProofOfDeliveryDialog.tsx`

**Interfaces:**
- Consumes: Single delivery with stops
- Produces: Step-by-step delivery interface

- [ ] Build route map with current location (simulated)
- [ ] Stop list with sequence, address, status, actions
- [ ] Actions per stop: Start → Arrive → **Proof of Delivery (REQUIRED)** → Delivered / Failed
- [ ] `ProofOfDeliveryDialog`: Photo upload (preview before submit), customer signature canvas, notes
- [ ] **Validation UI**: "Delivered" button disabled until photo uploaded (visual enforcement)
- [ ] Failed delivery: reason selector, notes, photo optional
- [ ] Simulated GPS start/stop buttons
- [ ] Mobile-first, full-screen map option
- [ ] Verify build passes

#### Task 7.7: Customer Tracking Page (`/shop/tracking/[token]`)

**Files:**
- Modify: `src/app/shop/tracking/[token]/page.tsx` (enhance existing)
- Create: `src/components/shop/TrackingTimeline.tsx`
- Create: `src/components/shop/TrackingMap.tsx`

**Interfaces:**
- Consumes: Delivery by guest token, simulated route
- Produces: Public tracking without login

- [ ] Enhance existing page with timeline view
- [ ] Show stop progress: Pending → En Route → Delivered
- [ ] Simulated map with truck position (labeled simulated)
- [ ] ETA countdown (simulated)
- [ ] Driver contact info (simulated)
- [ ] Proof of delivery photo display after completion
- [ ] SimulatedBadge prominent on page
- [ ] Guest-accessible (no auth required)
- [ ] Verify build passes

---

### Phase 8 UI: Financial & Reports

#### Task 8.1: Expense Management (`/owner/expenses`, `/assistant/expenses`)

**Files:**
- Create: `src/app/owner/expenses/page.tsx`
- Create: `src/app/assistant/expenses/page.tsx`
- Create: `src/components/owner/expenses/ExpenseTable.tsx`
- Create: `src/components/owner/expenses/ExpenseFormDialog.tsx`
- Create: `src/components/owner/expenses/ExpenseDetailDialog.tsx`
- Create: `src/components/owner/expenses/ExpenseFilters.tsx`

**Interfaces:**
- Consumes: `Expense` type, mock expenses
- Produces: Expense CRUD, approval workflow UI

- [ ] Create `Expense` mock data (20+ expenses: recurring, one-time, with receipts)
- [ ] Owner view: All expenses, filter by status (Pending/Approved/Rejected/Paid), category, date
- [ ] Assistant view: Submit expense, view own submissions, status
- [ ] `ExpenseFormDialog`: category, amount, date, description, recurring toggle, receipt upload (IndexedDB preview)
- [ ] `ExpenseDetailDialog`: Details, approval history, receipt preview
- [ ] Owner approval actions: Approve/Reject with notes
- [ ] SimulatedBadge on receipt upload, email notifications
- [ ] Responsive tables
- [ ] Verify build passes

#### Task 8.2: Supplier Payments (`/owner/supplier-payments`)

**Files:**
- Create: `src/app/owner/supplier-payments/page.tsx`
- Create: `src/components/owner/supplier-payments/SupplierPaymentTable.tsx`
- Create: `src/components/owner/supplier-payments/RecordPaymentDialog.tsx`
- Create: `src/components/owner/supplier-payments/PaymentHistoryDialog.tsx`

**Interfaces:**
- Consumes: `Supplier`, `PurchaseOrder`, mock payment records
- Produces: Payment tracking UI

- [ ] Build payment tracking: Supplier, PO reference, Amount Due, Paid, Balance, Status
- [ ] Record payment dialog: amount, method, date, reference, notes
- [ ] Payment history per supplier with running balance
- [ ] Status badges: Paid/Partial/Unpaid
- [ ] SimulatedBadge on payment processing
- [ ] Verify build passes

#### Task 8.3: Cash Flow Dashboard (`/owner/cash-flow`)

**Files:**
- Create: `src/app/owner/cash-flow/page.tsx`
- Create: `src/components/owner/cash-flow/CashFlowSummary.tsx`
- Create: `src/components/owner/cash-flow/CashFlowChart.tsx`
- Create: `src/components/owner/cash-flow/PaymentMethodBreakdown.tsx`

**Interfaces:**
- Consumes: Mock financial data (sales, expenses, payments)
- Produces: Visual cash flow dashboard with charts

- [ ] Build summary cards: Opening Cash, Inflows, Outflows, Closing Cash, Net Position
- [ ] `CashFlowChart`: Daily/Weekly/Monthly line chart (Recharts) — inflow vs outflow
- [ ] `PaymentMethodBreakdown`: Donut chart (Cash, GCash, Maya, Bank Transfer, COD)
- [ ] Date range selector with presets
- [ ] Online vs In-store comparison toggle
- [ ] SimulatedBadge on chart data
- [ ] Verify build passes

#### Task 8.4: Reports Hub (`/owner/reports`)

**Files:**
- Create: `src/app/owner/reports/page.tsx`
- Create: `src/components/owner/reports/ReportCard.tsx`
- Create: `src/components/owner/reports/ReportBuilder.tsx`
- Create: `src/components/owner/reports/ReportPreview.tsx`

**Interfaces:**
- Consumes: All mock data entities
- Produces: 8 report types with filters, preview, export UI

- [ ] 8 Report Cards: Sales, Product Sales, Inventory, Payment, Delivery, Supplier, Expense, Cash Flow
- [ ] Each report: Date range (daily/weekly/monthly/custom), Online vs In-store, Filters
- [ ] `ReportBuilder`: Configure columns, groupings, filters
- [ ] `ReportPreview`: Table + Chart tabs, totals/summaries
- [ ] Export buttons: PDF (jsPDF), Excel (xlsx), Print — all with SimulatedBadge
- [ ] Saved report templates UI
- [ ] Verify build passes

#### Task 8.5: Refund & Cancellation Management (`/owner/refunds`, `/assistant/refunds`)

**Files:**
- Create: `src/app/owner/refunds/page.tsx`
- Create: `src/app/assistant/refunds/page.tsx`
- Create: `src/components/owner/refunds/RefundRequestTable.tsx`
- Create: `src/components/owner/refunds/RefundReviewDialog.tsx`

**Interfaces:**
- Consumes: `RefundRequest`, `CancellationRequest` types, mock requests
- Produces: Request submission (assistant) + review/approval (owner)

- [ ] Assistant: Submit refund request (POS), cancellation request (online order) with reason
- [ ] Owner: Review queue with Approve/Reject, notes, reason
- [ ] Status tracking: Submitted → Under Review → Approved/Rejected
- [ ] Approved: Shows payment reversal, inventory restoration preview
- [ ] SimulatedBadge on payment reversal, email notifications
- [ ] Verify build passes

---

### Phase 9 UI: Notifications, Users, Settings, Backups

#### Task 9.1: Notification Center (All Roles)

**Files:**
- Create: `src/components/notifications/NotificationBell.tsx`
- Create: `src/components/notifications/NotificationCenter.tsx`
- Create: `src/components/notifications/NotificationItem.tsx`
- Create: `src/app/owner/notifications/page.tsx`
- Create: `src/app/assistant/notifications/page.tsx`
- Create: `src/app/driver/notifications/page.tsx`
- Create: `src/app/shop/account/notifications/page.tsx`

**Interfaces:**
- Consumes: `Notification` type with roleFilter, priority, category
- Produces: Real-time notification UI (simulated)

- [ ] `NotificationBell` in headers: unread count badge, dropdown preview
- [ ] `NotificationCenter` full page: list with filters (category, priority, read/unread, date)
- [ ] Categories: Order, Delivery, Inventory, Payment, System, User
- [ ] Priorities: High (red), Medium (amber), Low (gray)
- [ ] Role-based filtering (owner sees all, others see relevant)
- [ ] Mark as read, mark all read, delete
- [ ] Email preview modal (SimulatedBadge)
- [ ] Simulated real-time updates (polling UI)
- [ ] Verify build passes

#### Task 9.2: User Management (`/owner/users`)

**Files:**
- Create: `src/app/owner/users/page.tsx`
- Create: `src/components/owner/users/UserTable.tsx`
- Create: `src/components/owner/users/UserFormDialog.tsx`
- Create: `src/components/owner/users/PermissionMatrix.tsx`

**Interfaces:**
- Consumes: `UserAccount` type, mock users
- Produces: User CRUD + granular permission management

- [ ] Create mock users (Owner, 2 Assistants, 3 Drivers, 5 Customers)
- [ ] `UserTable`: Name, Role, Status, Permissions summary, Last Login, Actions
- [ ] `UserFormDialog`: Create/edit user, role selector, status toggle
- [ ] `PermissionMatrix`: Checkbox grid by module/action (granular permissions from ROLE_PERMISSIONS)
- [ ] Owner-only access (visual guard)
- [ ] SimulatedBadge on 2FA UI, session management
- [ ] Verify build passes

#### Task 9.3: Settings Hub (`/owner/settings`)

**Files:**
- Create: `src/app/owner/settings/page.tsx`
- Create: `src/components/owner/settings/SettingsTabs.tsx`
- Create: `src/components/owner/settings/BusinessInfoForm.tsx`
- Create: `src/components/owner/settings/DeliveryConfigForm.tsx`
- Create: `src/components/owner/settings/PaymentMethodsForm.tsx`
- Create: `src/components/owner/settings/InventorySettingsForm.tsx`
- Create: `src/components/owner/settings/PosSettingsForm.tsx`
- Create: `src/components/owner/settings/OrderSettingsForm.tsx`
- Create: `src/components/owner/settings/SecuritySettingsForm.tsx`
- Create: `src/components/owner/settings/SimulatedFeaturesPage.tsx`

**Interfaces:**
- Consumes: Settings types, mock config
- Produces: Centralized settings with tabbed sections

- [ ] Tabbed layout: Business Info, Tax, Delivery, Payment Methods, Notifications, User Permissions, Inventory, POS, Orders, Security, **Simulated Features**
- [ ] Each tab: form with validation, save simulation (toast)
- [ ] `SimulatedFeaturesPage`: Lists all simulations with descriptions and "would need backend" notes
- [ ] SimulatedBadge on all simulated config saves
- [ ] Verify build passes

#### Task 9.4: Backup Management (`/owner/backups`)

**Files:**
- Create: `src/app/owner/backups/page.tsx`
- Create: `src/components/owner/backups/BackupHistoryTable.tsx`
- Create: `src/components/owner/backups/BackupDialog.tsx`
- Create: `src/components/owner/backups/RestorePreviewDialog.tsx`

**Interfaces:**
- Consumes: Mock backup records
- Produces: Backup history, manual trigger, restore simulation

- [ ] `BackupHistoryTable`: Timestamp, Status, Size, Actions (Download, Restore)
- [ ] Manual backup button → generates JSON download (simulated)
- [ ] Restore dialog: Upload JSON → validate schema → preview diff (added/modified/deleted counts) → confirm → simulate replace
- [ ] SimulatedBadge prominent on all backup/restore actions
- [ ] Auto-backup schedule config (visual only)
- [ ] Success/failure toast notifications
- [ ] Verify build passes

#### Task 9.5: Activity Logs (`/owner/activity-logs`)

**Files:**
- Create: `src/app/owner/activity-logs/page.tsx`
- Create: `src/components/owner/activity-logs/ActivityLogTable.tsx`
- Create: `src/components/owner/activity-logs/ActivityLogDetailDialog.tsx`
- Create: `src/components/owner/activity-logs/ActivityLogFilters.tsx`

**Interfaces:**
- Consumes: `ActivityLog` type with before/after values
- Produces: Searchable audit trail

- [ ] `ActivityLogTable`: User, Action, Timestamp, Entity, Before/After preview
- [ ] Filters: User, Action type, Entity, Date range, Search
- [ ] Detail dialog: Full before/after JSON diff viewer
- [ ] Entity types: Products, Prices, Inventory, Sales, Receipts, Orders, Payments, Deliveries, Accounts, Permissions, Settings
- [ ] Pagination, export (simulated)
- [ ] Verify build passes

#### Task 9.6: Website Customization (`/owner/settings/website`)

**Files:**
- Create: `src/app/owner/settings/website/page.tsx`
- Create: `src/components/owner/settings/LogoUpload.tsx`
- Create: `src/components/owner/settings/BannerManager.tsx`
- Create: `src/components/owner/settings/AnnouncementBar.tsx`
- Create: `src/components/owner/settings/BusinessHoursForm.tsx`
- Create: `src/components/owner/settings/FeaturedProductsManager.tsx`

**Interfaces:**
- Consumes: Website config types
- Produces: Public website customization UI

- [ ] Logo upload with preview
- [ ] Hero banner: image, headline, subtext, CTA, draft/published/archived, dates
- [ ] Top announcement bar + section announcements
- [ ] Business hours editor
- [ ] Delivery info (areas, fees, free threshold)
- [ ] Featured products: Manual selection + Auto (popular/recent)
- [ ] Preview button → opens `/shop` in new tab
- [ ] SimulatedBadge on publish actions
- [ ] Verify build passes

---

### Phase 10 UI: Polish, Responsive, Accessibility

#### Task 10.1: Responsive Refinement (All Pages)

**Files:**
- Modify: All page components and layouts
- Create: `src/styles/responsive.css` (if needed)

**Requirements:**
- [ ] Desktop (≥1024px): Full sidebar, multi-column layouts, data tables
- [ ] Tablet (768-1023px): Collapsible sidebar, stacked cards, simplified tables
- [ ] Mobile (<768px): Bottom nav (driver), hamburger menu (owner/assistant), card-based lists, full-screen modals
- [ ] Touch targets ≥48px on mobile
- [ ] No horizontal scroll on any breakpoint
- [ ] Test all 4 role layouts at 3 breakpoints

#### Task 10.2: Accessibility Audit & Fixes

**Files:**
- Modify: All interactive components

**Requirements:**
- [ ] ARIA labels on all icon-only buttons
- [ ] Keyboard navigation: Tab order, focus visible, skip links
- [ ] Color contrast ≥4.5:1 (WCAG AA)
- [ ] Form labels associated with inputs
- [ ] Dialog focus trapping, ESC to close
- [ ] Table headers with scope
- [ ] Image alt text
- [ ] Language attribute on html tag
- [ ] Screen reader testing (NVDA/VoiceOver simulation)

#### Task 10.3: Filipino Translations

**Files:**
- Create: `public/locales/ph.json`
- Modify: `lib/i18n/translations.ts`, `lib/hooks/useTranslation.ts`

**Requirements:**
- [ ] All user-facing strings in EN and PH
- [ ] Language toggle in all headers
- [ ] Currency/date formatting per locale
- [ ] RTL not needed (Filipino is LTR)

#### Task 10.4: Loading, Empty, Error States

**Files:**
- Modify: All pages and components

**Requirements:**
- [ ] Skeleton loaders for all data-fetching pages
- [ ] Empty states with illustrations and CTAs
- [ ] Error boundaries with retry
- [ ] Toast notifications for all actions
- [ ] SimulatedBadge on all simulated features

#### Task 10.5: Simulated vs Real Documentation

**Files:**
- Create: `src/app/owner/settings/simulated-features/page.tsx`
- Create: `lib/utils/simulated.ts` (registry)

**Requirements:**
- [ ] Central `SIMULATED_FEATURES` registry with descriptions
- [ ] Documentation page listing all simulations
- [ ] First-visit toast: "This is a prototype. All data and features are simulated."
- [ ] SimulatedBadge on every simulated feature

---

## PASS 2: FUNCTIONALITY IMPLEMENTATION

### Phase 7 Functionality: Delivery & Truck Logic

#### Task 7.1F: Delivery Store & Actions
- [ ] Implement `useDeliveryStore` with full CRUD
- [ ] Connect `DeliveryTable` to store
- [ ] Implement assign delivery with truck conflict validation
- [ ] Implement multi-stop sequence management
- [ ] Connect tracking map to simulated GPS hook

#### Task 7.2F: Truck Store & Actions
- [ ] Implement `useDeliveryStore` truck management
- [ ] Connect truck CRUD
- [ ] Enforce assignment conflicts at store level

#### Task 7.3F: Driver Store & Actions
- [ ] Implement driver management in store
- [ ] Connect driver mobile interfaces

#### Task 7.4F: Tracking & GPS Simulation
- [ ] Implement `useSimulatedGPS` with 15s updates, interpolation
- [ ] Connect owner tracking map
- [ ] Connect driver mobile map
- [ ] Connect customer tracking page
- [ ] Implement connection-lost detection (60s)

#### Task 7.5F: Proof of Delivery & Status Flow
- [ ] Implement photo upload to IndexedDB
- [ ] Enforce photo requirement for "Delivered" status
- [ ] Implement failed delivery workflow
- [ ] Connect owner reassign/reschedule/cancel

---

### Phase 8 Functionality: Financial & Reports Logic

#### Task 8.1F: Expense Store & Approval Workflow
- [ ] Implement `useFinancialStore` expense management
- [ ] Connect assistant submission → owner approval
- [ ] Implement receipt storage in IndexedDB
- [ ] Connect recurring expense generation

#### Task 8.2F: Supplier Payment Tracking
- [ ] Implement payment recording in financial store
- [ ] Connect to purchase orders
- [ ] Running balance calculations

#### Task 8.3F: Cash Flow Calculations
- [ ] Implement real cash flow from POS, online orders, expenses, payments
- [ ] Connect charts to live data

#### Task 8.4F: Report Generation
- [ ] Implement all 8 report queries
- [ ] Connect filters, date ranges, online/in-store comparison
- [ ] Implement PDF export (jsPDF + html2canvas)
- [ ] Implement Excel export (xlsx)
- [ ] Implement print layouts

#### Task 8.5F: Refund/Cancellation Workflow
- [ ] Implement request submission (assistant)
- [ ] Implement owner review with approve/reject
- [ ] Connect approved refunds to payment reversal + inventory restoration
- [ ] Notifications on status changes

---

### Phase 9 Functionality: Notifications, Users, Settings, Backups

#### Task 9.1F: Notification System
- [ ] Implement `useNotificationStore` with role-based delivery
- [ ] Connect bell, center, real-time polling
- [ ] Implement categories, priorities, read/unread

#### Task 9.2F: User & Permission System
- [ ] Implement `useAuthStore` user management
- [ ] Connect permission matrix to `ROLE_PERMISSIONS`
- [ ] Enforce page-level and action-level guards

#### Task 9.3F: Settings Persistence
- [ ] Connect all settings forms to stores
- [ ] Implement settings persistence to localStorage
- [ ] Connect website customization to customer-facing pages

#### Task 9.4F: Backup/Restore Engine
- [ ] Implement JSON export of all store data
- [ ] Implement restore with schema validation + diff preview
- [ ] Handle IndexedDB photos in backup

#### Task 9.5F: Activity Logging
- [ ] Implement centralized activity logger
- [ ] Connect all store mutations to log before/after
- [ ] Implement searchable log viewer

---

### Phase 10 Functionality: Final Integration

#### Task 10.1F: Cross-Store Data Consistency
- [ ] Verify POS sale → inventory → sales history → cash register → notification
- [ ] Verify online order → reservation → approval → delivery → completion → stock conversion
- [ ] Verify expense submission → approval → cash flow → notification

#### Task 10.2F: Offline POS Sync (if in scope)
- [ ] Implement offline detection
- [ ] Implement IndexedDB queue
- [ ] Implement sync with conflict review modal

#### Task 10.3F: Final Testing & Polish
- [ ] End-to-end manual test scenarios (6 scenarios from roadmap)
- [ ] Lighthouse accessibility audit
- [ ] Responsive testing on 3 breakpoints
- [ ] Filipino translation verification
- [ ] Simulated vs Real documentation verification

---

## Execution Order

### Pass 1 (UI) — Sequential within phase, parallel across phases where independent:
1. Phase 7 UI (Tasks 7.1-7.7) — 7 tasks
2. Phase 8 UI (Tasks 8.1-8.5) — 5 tasks
3. Phase 9 UI (Tasks 9.1-9.6) — 6 tasks
4. Phase 10 UI (Tasks 10.1-10.5) — 5 tasks

**Total Pass 1: 23 tasks**

### Pass 2 (Functionality) — Sequential, depends on Pass 1 completion:
1. Phase 7 Functionality (Tasks 7.1F-7.5F) — 5 tasks
2. Phase 8 Functionality (Tasks 8.1F-8.5F) — 5 tasks
3. Phase 9 Functionality (Tasks 9.1F-9.5F) — 5 tasks
4. Phase 10 Functionality (Tasks 10.1F-10.3F) — 3 tasks

**Total Pass 2: 18 tasks**

**Grand Total: 41 tasks**

---

## Approval Gates

**After Pass 1 (UI Complete):**
- [ ] All 23 UI tasks complete and building
- [ ] Visual review of all new pages at 3 breakpoints
- [ ] SimulatedBadge present on all simulated features
- [ ] No regression in Phases 0-6
- [ ] Human approval to proceed to Pass 2

**After Pass 2 (Functionality Complete):**
- [ ] All 18 functionality tasks complete
- [ ] All 6 manual test scenarios pass
- [ ] Lighthouse accessibility > 90
- [ ] Responsive on 3 breakpoints verified
- [ ] PH translations complete
- [ ] Simulated vs Real distinction documented
- [ ] Final human approval

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| UI changes during functionality pass | Define component props/contracts in Pass 1; treat as stable interfaces |
| Mock data inconsistencies | Single source of truth in `lib/data/seed.ts` with generators |
| Hydration mismatches | Follow Phase 6 pattern: hydration guards + Suspense in all new components |
| Scope creep | Strict task boundaries; no new features without approval |
| Mobile performance | Leaflet `preferCanvas: true`, limit markers, cleanup on unmount |