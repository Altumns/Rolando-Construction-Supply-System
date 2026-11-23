# Rolando Construction Supply

**An interactive frontend prototype for a construction supply business management platform.**

> ⚠️ **This is a prototype only** — no real authentication, database connections, payment processing, email/SMS delivery, GPS tracking, or BIR invoicing. All workflows use simulated data with localStorage/IndexedDB persistence.

## 🎯 Project Overview

RCS is a comprehensive business management platform prototype for a construction supply company. It provides four distinct user interfaces tailored to different roles:

| Role | Access Level | Key Interfaces |
|------|-------------|----------------|
| **Owner** | Full admin | Dashboard, Products, Inventory, Suppliers, Purchase Orders, POS, Sales, Customers, Online Orders, Deliveries, Trucks, Financial, Expenses, Reports, Users, Settings, Backups, Activity Logs |
| **Part-Time Assistant** | Limited ops | Products (view), Inventory (stock in/out/count), POS, Online Orders (prep), Deliveries (prep), Expenses (submit), Refunds (request) |
| **Driver** | Mobile-only | Assigned deliveries, addresses, routes, GPS sharing, status updates, proof-of-delivery photos, failed delivery reports |
| **Customer** | Public website | Shopping, cart, checkout, order tracking, receipts, account management |

## 🛠 Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Styling**: Tailwind CSS + shadcn/ui (Radix UI primitives)
- **State Management**: Zustand + localStorage middleware (persistent across refreshes)
- **Photo Storage**: IndexedDB (via `idb` library) — avoids localStorage 5MB limit
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts
- **Maps**: Leaflet + React-Leaflet (OpenStreetMap tiles, no API key)
- **Icons**: Lucide React
- **Date/Time**: date-fns
- **PDF Generation**: jsPDF + html2canvas
- **Excel Import/Export**: xlsx (SheetJS)
- **Language**: TypeScript (strict mode)
- **i18n**: Custom system with English/Filipino support

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm, yarn, or pnpm

### Installation

```bash
# Clone the repository
git clone <repository-url>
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
npm run type-check # Run TypeScript type checking
```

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

## 📦 Key Features (Simulated)

### Owner Dashboard
- 9 collapsible widgets with persisted visibility
- Sales charts with sample data
- Live truck tracking overview (simulated)

### Inventory Management
- Stock-in, stock-out, adjustments with reasons
- Stock movement history (filterable)
- Stock counting module with discrepancy review
- Low-stock alerts with configurable thresholds
- Reserved vs Physical vs Available stock display

### Purchase Orders
- Draft → Sent → **Partially Received** → Received/Cancelled
- Partial delivery support
- Supplier payment tracking (Paid/Partial/Unpaid)

### POS & Cash Register
- Product search, cart, quantity, discounts, split payments
- Payment methods: Cash, GCash, Maya, Bank Transfer
- Discount controls with owner-configured limits
- **Complete offline workflow**: local queue, temporary receipts, auto-sync with conflict review
- Duplicate prevention via idempotency keys
- Receipt generation with prototype disclaimer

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

## 🔒 Security Notes

- **No real authentication** — uses simulated role switching
- **No secrets in code** — all configuration via environment variables
- **localStorage/IndexedDB only** — no database credentials
- **Prototype disclaimers** on all receipts and simulated features
- `.gitignore` excludes `.env.local`, `node_modules`, `.next`, build artifacts

## 📝 License

This is a prototype project for demonstration purposes.

---

**Built with Next.js, Tailwind CSS, and shadcn/ui**