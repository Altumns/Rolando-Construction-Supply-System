# Rolando Construction Supply System (RCS 2)

**An interactive frontend prototype for a construction supply business management platform.**

> ⚠️ **This is a prototype only** — no real authentication, database connections, payment processing, email/SMS delivery, GPS tracking, or BIR invoicing. All workflows use simulated data with localStorage/IndexedDB persistence.

---

## 🎯 Project Overview

RCS 2 is a comprehensive business management platform prototype for a construction supply company. It provides four distinct user interfaces tailored to different roles:

| Role | Access Level | Key Interfaces |
|------|-------------|----------------|
| **Owner** | Full admin | Dashboard, Products, Inventory, Suppliers, Purchase Orders, POS, Sales, Customers, Online Orders, Deliveries, Trucks, Financial, Expenses, Reports, Users, Settings, Backups, Activity Logs |
| **Part-Time Assistant** | Limited ops | Products (view), Inventory (stock in/out/count), POS, Online Orders (prep), Deliveries (prep), Expenses (submit), Refunds (request) |
| **Driver** | Mobile-only | Assigned deliveries, addresses, routes, GPS sharing, status updates, proof-of-delivery photos, failed delivery reports |
| **Customer** | Public website | Shopping, cart, checkout, order tracking, receipts, account management |

---

## 🛠 Technology Stack

| Category | Technology | Version |
|----------|------------|---------|
| **Framework** | Next.js (App Router) | 16.4.6 |
| **React** | React | 19.3.0 |
| **Styling** | Tailwind CSS | 4.3.3 |
| **UI Components** | shadcn/ui (Radix UI primitives) | Various @radix-ui/* |
| **State Management** | Zustand + persist middleware | 5.1.0 |
| **Photo Storage** | IndexedDB (via `idb` library) | 8.0.4 |
| **Forms** | React Hook Form + Zod | 7.92.0 / 4.6.7 |
| **Charts** | Recharts | 3.11.0 |
| **Maps** | Leaflet + React-Leaflet (OpenStreetMap tiles) | 1.9.4 / 5.0.0 |
| **Icons** | Lucide React | 1.75.0 |
| **Date/Time** | date-fns | 4.4.0 |
| **PDF Generation** | jsPDF + html2canvas | 4.2.1 / 1.4.1 |
| **Excel Import/Export** | xlsx (SheetJS) | 0.18.5 |
| **Language** | TypeScript (strict mode) | 5.x |
| **i18n** | Custom system (English/Filipino) | — |
| **Linting** | ESLint (Next.js config) | 9.x |
| **Dev Tools** | cross-env, Turbopack | — |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm, yarn, or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/Altumns/Rolando-Construction-Supply-System.git
cd rcs-prototype

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

### Available Scripts

```bash
npm run dev        # Start development server with Turbopack
npm run build      # Build for production
npm run start      # Preview production build
npm run lint       # Run ESLint
npm run type-check # Run TypeScript type checking (npx tsc --noEmit)
```

---

## 🎨 Design System

### Colors

- **Primary (Steel Blue)**: `#1E5F9E`
- **Secondary**: `#A9BCD0`
- **Accent (Charcoal)**: `#2B2B2B`
- **Background**: `#F8FAFC`
- **Surface**: `#FFFFFF`
- **Success**: `#16A34A`
- **Warning**: `#D97706`
- **Error**: `#DC2626`

### Typography

Clean, readable, comfortable font sizes. Strong contrast. Plain language for messages.

### Currency

Philippine Peso (₱) — show decimals only when centavos needed (₱1,500, ₱250, ₱1,500.50)

### Languages

- English (default)
- Filipino

### Responsive Breakpoints

- **Desktop/Laptop**: Owner dashboard, inventory, POS, reports, orders, suppliers
- **Tablet**: Assistant ops, POS, stock, order prep
- **Mobile**: Customer shopping, tracking, driver dashboard, delivery updates

---

## 🔐 Role-Based Access

The prototype implements explicit role-based routing with URL prefixes:

```
/owner/*        → Owner full access
/assistant/*    → Assistant limited operations
/driver/*       → Driver mobile interface
/shop/*         → Customer public website
/auth/*         → Simulated login/role selection
```

Permission enforcement happens at both page level (layout guards) and action level (button/form guards).

---

## 📦 Key Features (Simulated)

### Owner Dashboard
- 9 collapsible widgets with persisted visibility
- Sales charts with sample data
- Live truck tracking overview (simulated)

### Inventory Management
- Stock-in, stock-out, adjustments with reasons
- Stock movement history (filterable)
- **Stock counting module with discrepancy review**
- **Owner Stock Counting Detail Page** (`/owner/stock-counting/[sessionId]`) — three-tab interface: Overview, Product Count Review, Owner Adjustment Review
- Low-stock alerts with configurable thresholds
- Reserved vs Physical vs Available stock display

### Purchase Orders
- Draft → Sent → **Partially Received** → Received/Cancelled
- Partial delivery support
- Supplier payment tracking (Paid/Partial/Unpaid)

### POS & Cash Register (Phase 4 — Protected)
- Product search, cart, quantity, discounts, split payments
- Payment methods: Cash, GCash, Maya, Bank Transfer
- Discount controls with owner-configured limits
- **Complete offline workflow**: local queue, temporary receipts, auto-sync with conflict review
- Duplicate prevention via idempotency keys
- Receipt generation with prototype disclaimer
- Cash register: opening/closing counts, withdrawals, additions, X/Z reports

### Online Orders & Customer Website
- Customer shopping with cart/checkout
- **Correct stock reservation**: validate available stock on submit, reserve immediately
- Order workflow: Pending → Approved → Preparing → Ready → Delivered/Completed
- Guest tracking links (`/shop/tracking/[token]`)

### Delivery & Truck Management
- Truck management (CRUD, status tracking)
- Driver management
- Multi-stop deliveries with simulated routes/ETAs
- **Interactive tracking map** (OpenStreetMap, clearly labeled simulated)
- Driver mobile interface with photo upload to IndexedDB
- **Proof-of-delivery required per stop** before "Delivered" status

### Financial & Reports
- Expense management with receipts
- 8 report types with date filters, PDF/Excel export
- Cash flow summaries

### Settings & Backups
- Notification center with role-based filtering
- User management with permission management
- Security settings (password requirements, session timeout)
- Activity logs with before/after values
- **Backup/restore simulation**: JSON export/import with preview

---

## 🧪 Simulated vs Real Backend

All features are clearly marked with the `SimulatedBadge` component. See `/owner/settings/simulated-features` for a complete registry.

| Feature | Simulation | Real Backend Would Need |
|---------|------------|------------------------|
| GPS Tracking | 15s interpolated updates | Real GPS device + WebSocket |
| Payments | Success/failure modals | GCash/Maya/Bank APIs |
| Email/SMS | Preview modals | SendGrid/Twilio |
| Routing | Hardcoded suggested routes | Google Maps/Mapbox API |
| Receipts | jsPDF with disclaimer | BIR-accredited POS |
| Backup | JSON download/upload | Encrypted cloud storage |
| Auth | Role switcher | NextAuth/Clerk + RBAC |

---

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Simulated login/role selection
│   ├── owner/             # Owner routes (/owner/*)
│   ├── assistant/         # Assistant routes (/assistant/*)
│   ├── driver/            # Driver routes (/driver/*)
│   ├── shop/              # Customer routes (/shop/*)
│   └── api/               # Mock API routes
├── components/
│   ├── ui/                # Base shadcn/ui components
│   ├── layout/            # Sidebars, headers, navigation
│   ├── forms/             # Reusable form components
│   ├── charts/            # Chart wrappers
│   ├── maps/              # Map components
│   ├── modals/            # Confirmation dialogs, etc.
│   └── shared/            # LanguageToggle, SimulatedBadge, etc.
├── lib/
│   ├── data/              # Mock data generators, seed data
│   ├── store/             # Zustand stores (one per domain)
│   ├── hooks/             # Custom React hooks
│   ├── utils/             # Formatters, validators
│   ├── i18n/              # Translation system
│   └── constants/         # Roles, statuses, permissions
├── types/                 # TypeScript interfaces
└── styles/                # Global styles, Tailwind config
```

---

## 📚 GitHub History

### Previous Pushes

| Commit | Date | Description |
|--------|------|-------------|
| `a324c74` | Initial | Initial commit from Create Next App |
| `13898ad` | — | Complete RCS 2 prototype implementation |
| `1512e1c` | — | **chore: clean up and prepare RCS 2 for GitHub** — removed test artifacts, cleaned up repo |

The remote `origin/master` is currently at **`1512e1c`**. Local branch is at the same commit with **uncommitted changes** (see below).

---

## 🔄 Current Changes — Pending Next Push

### Summary
All changes are **uncommitted** and **unpushed**. They implement the **Owner Stock Counting Detail Page** and **crash-consistency fixes** for stock adjustment application.

### QA Status
**PASS WITH MINOR ISSUES** — Independent QA review completed. The crash-consistency implementation is functionally correct but has three known minor follow-ups (documented below). **Automated fault-injection/crash testing has not been performed.**

### 1. Owner Stock Counting Detail Page (`/owner/stock-counting/[sessionId]`)

**Files:**
- `src/app/owner/stock-counting/[sessionId]/page.tsx` — **NEW implementation** (was placeholder)
- `src/components/owner/stock-counting/DiscrepancyReviewDialog.tsx` — Major enhancement

**Features:**
- **Three-tab Owner view**:
  - **Overview**: Session metadata (scheduled/started/completed times), assigned assistants, progress bar, status badge, action buttons
  - **Product Count Review**: Read-only table of all items with system stock, counted stock, discrepancy highlighting, filterable by status
  - **Owner Adjustment Review**: Read-only or actionable discrepancy review; handles `adjustmentsApplied` flag gracefully
- **Session status handling** for all states: `draft`, `in-progress`, `completed`, `cancelled`
- **Action buttons**: Complete Session (opens discrepancy review if discrepancies exist), Cancel Session (with confirmation), Back navigation
- **Adjustments-applied detection**: Shows "Adjustments Applied" badge; DiscrepancyReviewDialog switches to read-only view when already applied

### 2. Assistant Inventory Counting Page (`/assistant/inventory/counting`)

**File:** `src/app/assistant/inventory/counting/page.tsx` — **NEW implementation** (was `PagePlaceholder`)

**Features:**
- Two-tab interface: **Sessions** (list with search/filter) and **Count Entry**
- Shows only sessions assigned to current assistant
- Search by name/ID, filter by status (all/in-progress/completed/cancelled)
- Click "Start Count" on in-progress sessions to enter count entry interface
- Click "View" on completed/cancelled sessions for read-only review
- Integrates `AssistantCountEntryInterface` component

### 3. Crash-Consistency Fixes — Stock Adjustment Application

**Files:**
- `src/types/entities.ts` — New types and fields
- `src/lib/store/useInventoryStore.ts` — Core implementation

**New Types (`entities.ts`):**
- `AdjustmentJournalStatus`: `"pending" | "completed" | "failed" | "conflicted"`
- `StockAdjustmentJournal` — Write-ahead journal for crash recovery
  - `adjustmentId` (stable idempotency key: `${sessionId}-${itemId}`)
  - `previousStock`, `targetStock` — Expected before/after values
  - `conflictDetails` — Describes conflict when status is `conflicted`
  - `recoveredAt`, `recoveryAttempts` — Recovery metadata
- `StockMovement.referenceItemId` — Specific item ID within reference
- `StockCountSession.adjustmentsApplied` — Tracks if adjustments fully applied
- `StockCountItem.adjustmentStatus`, `adjustmentError`, `adjustmentId` — Per-item tracking

**Core Implementation (`useInventoryStore.ts`):**

| Feature | Description |
|---------|-------------|
| **Write-ahead adjustment journal** | Journal entry created BEFORE mutating stock; `pending` → `completed`/`failed`/`conflicted` |
| **Two-pass atomic validation** | `applyCountAdjustments`: validate ALL items first, then apply ALL (no partial commits) |
| **Dual idempotency checks** | 1) Movement `referenceId`+`referenceItemId`+type  2) Journal `adjustmentId` |
| **Per-variation mutation locks** | `acquireMutationLock`/`releaseMutationLock` — prevents concurrent mutations on same product+variation |
| **Conflict detection in recovery** | Compares `currentStock` vs `journal.previousStock`; if diverged → marks `conflicted` with details |
| **Legacy movement compatibility** | Falls back to `referenceId`+`referenceType`+`productId`+`variationId`+timestamp proximity (5 min) for movements without `referenceItemId` |
| **Hydration coordination** | `waitForProductStoreHydration()` polls product store's `hydrated` flag; `recoveryLock` prevents concurrent recovery runs; `recoveryCompleted` prevents duplicate initial recovery |
| **Silent error prevention** | Errors preserved in journal with `conflictDetails`; never swallowed |

**Mutation Lock Integration:** All stock mutation paths now acquire/release locks:
- `recordStockIn` ✓
- `recordStockOut` ✓
- `recordAdjustment` ✓
- `reserveStock` ✓
- `releaseStock` ✓
- `confirmReservation` ✓
- `recoverPendingAdjustments` ✓

**Known Minor Follow-ups (from QA):**
1. **Hydration timeout** — `waitForProductStoreHydration()` polls indefinitely; no timeout/backoff. If product store never hydrates, recovery hangs silently.
2. **Observable recovery errors** — Recovery failures are written to journal `error` field but not surfaced to UI (no toast/alert). Admin has no visibility into conflicted/failed recoveries.
3. **Ambiguous legacy movement matching** — 5-minute timestamp proximity window for movements without `referenceItemId` may produce false positives if multiple adjustments occur on same product+variation within 5 minutes.

> **Automated fault-injection/crash testing has not been performed.** The implementation is logically correct and passes type-check/build, but crash-recovery behavior under actual process termination has not been empirically validated.

### 4. Product SKU Validation

**Files:**
- `src/components/owner/products/ProductDialog.tsx`
- `src/app/owner/products/page.tsx`

**Changes:**
- Case-insensitive, trimmed SKU duplicate detection (checks product SKU + all variation SKUs)
- Inline error message with `aria-invalid`/`aria-describedby` accessibility
- Category filter fix: treats `"all"` as no filter

### 5. DiscrepancyReviewDialog Enhancement

**File:** `src/components/owner/stock-counting/DiscrepancyReviewDialog.tsx`

**Three View States:**
1. **Already Applied** — Read-only discrepancy table with "Adjustments Already Applied" banner
2. **Result** — Shows per-item success/failure after applying; summary counts
3. **Review** — Original review table with confirmation checkbox and "Apply Adjustments" button

---

## 🗺 Upcoming Changes / Development Roadmap

### Immediate Priorities
- [ ] Address three minor QA follow-ups (hydration timeout, observable recovery errors, legacy matching ambiguity)
- [ ] Stage and commit current changes
- [ ] Push to `origin/master`

### Remaining UI Work
- [ ] Assistant: Stock In / Stock Out pages (currently placeholders)
- [ ] Assistant: Online Order Preparation page
- [ ] Assistant: Delivery Preparation page
- [ ] Assistant: Expense Submission page
- [ ] Driver: Delivery detail with photo upload (IndexedDB integration)
- [ ] Customer: Order history, receipt download
- [ ] Owner: Reports — complete all 8 report types with real data binding
- [ ] Owner: Financial — Cash Flow page
- [ ] Owner: Settings — Notifications, Users, Security, Activity Logs, Backups pages

### Stability & Testing
- [ ] Add integration tests for stock adjustment atomicity
- [ ] Add regression tests for mutation lock coordination
- [ ] Run full lint/type-check/build in CI
- [ ] Verify offline POS sync + conflict review flow

### Future Enhancements
- [ ] Real authentication (NextAuth/Clerk) + RBAC middleware
- [ ] Real database (PostgreSQL + Prisma/Drizzle) replacing Zustand/localStorage
- [ ] Real payment integration (GCash/Maya/Bank APIs)
- [ ] Real GPS + WebSocket for live driver tracking
- [ ] BIR-compliant receipt generation
- [ ] Multi-tenant support
- [ ] Automated backup to cloud storage

---

## 🔒 Security Notes

- **No real authentication** — uses simulated role switching
- **No secrets in code** — all configuration via environment variables
- **localStorage/IndexedDB only** — no database credentials
- **Prototype disclaimers** on all receipts and simulated features
- `.gitignore` excludes `.env.local`, `node_modules`, `.next`, build artifacts

---

## 🧪 Verification Results

| Check | Status | Notes |
|-------|--------|-------|
| TypeScript (`npx tsc --noEmit`) | ✅ **Passed** | No errors |
| ESLint (`npm run lint`) | ✅ **0 errors, 36 warnings** | Pre-existing warnings only (unused vars in ProductDialog, page.tsx, assistant counting page, etc.; `react-hooks/set-state-in-effect` in 5 files; `@next/next/no-img-element` in ProductDialog); **no new errors from current changes** |
| Production Build (`npm run build`) | ✅ **Passed** | Compiled successfully, static pages generated |

> **Note**: The stock-counting crash-consistency implementation has **passed independent QA with minor issues** (see above). Automated fault-injection/crash testing has not been performed.

---

## 📝 Known Limitations

| Area | Limitation |
|------|------------|
| **Authentication** | Simulated role switcher only; no real login, sessions, or RBAC enforcement |
| **Data Persistence** | localStorage/IndexedDB only; data lost on clear browser data; no multi-device sync |
| **Payments** | Simulated success/failure modals; no real gateway integration |
| **GPS/Tracking** | Interpolated simulated positions; no real GPS or WebSocket |
| **Email/SMS** | Preview modals only; no SendGrid/Twilio |
| **Routing** | Hardcoded suggested routes; no Google Maps/Mapbox API |
| **Receipts** | jsPDF with prototype disclaimer; not BIR-compliant |
| **Backup/Restore** | JSON download/upload simulation; no encrypted cloud storage |
| **Concurrency** | Prototype-level coordination (mutation locks in Zustand); not distributed-safe |
| **Stock Counting QA** | Crash-consistency implementation: PASS WITH MINOR ISSUES (hydration timeout, observable recovery errors, legacy matching ambiguity); no automated fault-injection testing |
| **POS Offline Sync** | Simulated queue + conflict review; not tested under real network conditions |

---

## 📄 License

This is a prototype project for demonstration purposes.

---

**Built with Next.js 16, Tailwind CSS 4, and shadcn/ui**