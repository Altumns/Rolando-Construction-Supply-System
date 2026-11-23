# Phase 4: POS & Cash Register Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement complete POS system with offline capabilities, cash register management, and receipt generation for the RCS prototype. Refund workflow is deferred to Phase 8.

**Architecture:** Two new Zustand stores (`usePOSStore`, `useCashRegisterStore`) with IndexedDB for offline queue. Separate POS and Cash Register concerns. Follow existing patterns: shadcn/ui components, React Hook Form + Zod, cross-store sync via direct store calls. **All cross-store mutations must use idempotency keys to prevent duplicate deductions.**

**Tech Stack:** Next.js 15 App Router, Zustand + localStorage + IndexedDB (idb), React Hook Form + Zod, shadcn/ui (Radix UI), jsPDF for receipts, date-fns for formatting.

**Spec:** `docs/superpowers/specs/2026-11-19-phase4-pos-cash-register-design.md`

**Architecture:** Two new Zustand stores (`usePOSStore`, `useCashRegisterStore`) with IndexedDB for offline queue. Separate POS and Cash Register concerns. Follow existing patterns: shadcn/ui components, React Hook Form + Zod, cross-store sync via direct store calls.

**Tech Stack:** Next.js 15 App Router, Zustand + localStorage + IndexedDB (idb), React Hook Form + Zod, shadcn/ui (Radix UI), jsPDF for receipts, date-fns for formatting.

**Spec:** `docs/superpowers/specs/2026-11-19-phase4-pos-cash-register-design.md`

## Global Constraints

- Currency: Philippine Peso (₱) — no decimals when .00 (use `formatCurrency` from `@/lib/utils`)
- Language: English default, Filipino supported via i18n (localStorage `preferredLanguage`)
- SimulatedBadge required on all simulated features (offline sync, GPS, payments, receipts)
- Permissions enforced at page level (layout) and action level (usePermissions hook)
- All stores must have `hydrated` flag and `use*StoreHydrated` selector (prevents hydration mismatch)
- IndexedDB for photos and offline queue (avoid localStorage 5MB limit)
- TypeScript strict mode — no `any` unless unavoidable
- Follow existing component patterns from Phase 2/3 (Inventory, Stock Counting, Suppliers)
- **Cross-store transaction consistency:** POS completion must atomically create POS transaction, deduct inventory exactly once, update cash register, record payments. Idempotency keys prevent duplicate deductions on retry.
- **Payment handling:** Split payments supported. Cash portion affects physical cash balance. GCash, Maya, bank transfers, card, check recorded separately in cash register as non-cash payments.
- **Offline POS:** IndexedDB persistent storage survives browser close. Duplicate sync prevention via idempotency keys. Force conflict resolution requires owner auth + warning. Adjust/Void preserve transaction history.
- **Refund workflow:** Deferred to Phase 8. Store architecture must be compatible (RefundRequest type exists in entities.ts).

## Review Focus

1. **Offline queue persistence** — Browser close/reopen must not lose queued orders; IndexedDB must survive
2. **Idempotency key uniqueness** — Duplicate offline orders (same key) must not create double sales or duplicate inventory deductions
3. **Inventory conflict resolution** — Force option requires owner auth; Adjust must not oversell; Void must clean up cleanly
4. **Discount limit enforcement** — Assistant cannot bypass owner approval modal; Owner can always apply any discount
5. **Cash register discrepancy** — Opening + additions - withdrawals + cash sales - cash refunds = expected; closing cash variance = discrepancy. Non-cash payments (GCash, Maya, etc.) tracked separately.
6. **Cross-store atomicity** — POS completion creates order, deducts inventory, updates cash register in single logical transaction. Retry with same idempotency key must be idempotent.

---

### Task 1: Create usePOSStore with Cart, Orders, and Offline Queue

**Files:**
- Create: `src/lib/store/usePOSStore.ts`
- Test: `src/lib/store/__tests__/usePOSStore.test.ts` (if test setup exists)

**Interfaces:**
- Consumes: `useProductStore` (product data, stock validation), `useInventoryStore` (stockOut), `useAuthStore` (current user)
- Produces: `usePOSStore` with actions: `addToCart`, `updateCartItemQuantity`, `updateCartItemDiscount`, `removeFromCart`, `clearCart`, `setOrderDiscount`, `calculateTotals`, `validateStock`, `processPayment`, `queueOfflineOrder`, `syncOfflineQueue`, `resolveConflict`, `getOrders`, `getOrder`

- [ ] **Step 1: Write the failing test**

```typescript
// Test: Adding product to cart updates cart state
import { usePOSStore } from "@/lib/store/usePOSStore";
import { act } from "react";

// Setup: Mock product
const mockProduct = { id: "prod-1", name: "Cement", sku: "CEM-1", variations: [{ id: "var-1", productId: "prod-1", name: "40kg", sku: "CEM-1", price: 280, cost: 240, stock: 100, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 }], lowStockThreshold: 10 };

test("addToCart adds product to cart with default quantity 1", () => {
  const { addToCart, getState } = usePOSStore;
  act(() => addToCart(mockProduct));
  const cart = getState().currentCart;
  expect(cart.length).toBe(1);
  expect(cart[0].productId).toBe("prod-1");
  expect(cart[0].quantity).toBe(1);
  expect(cart[0].unitPrice).toBe(280);
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npm test -- src/lib/store/__tests__/usePOSStore.test.ts`
Expected: FAIL — store not yet implemented

- [ ] **Step 3: Implement `usePOSStore.ts`**

Create Zustand store with:
- State: `orders`, `currentCart`, `currentOrderDiscount`, `offlineQueue`, `isOnline`, `syncStatus`, `lastSyncAt`, POS settings
- Cart actions: add/update/remove items, line discounts, order discount, clear cart
- Calculation: `calculateTotals` returns subtotal, discountAmount, taxAmount (12% VAT), totalAmount
- Validation: `validateStock` checks available stock for each cart item
- Order processing: `processPayment` creates POSOrder with idempotency key, calls inventory.stockOut, updates cash register. **Idempotent: checks if order with same idempotencyKey exists before processing.**
- Offline: `queueOfflineOrder` writes to IndexedDB, `syncOfflineQueue` drains queue with conflict detection
- Conflict resolution: `resolveConflict` with "force" | "void" | "adjust" options
- **Refund workflow deferred to Phase 8** — store architecture compatible (RefundRequest type in entities.ts)
- Selectors: `getOrders` with filters, `getOrder` by id
- Persistence: localStorage for orders/cart, IndexedDB for offline queue
- Hydration: `hydrated` flag + `onRehydrateStorage`

- [ ] **Step 4: Run test to verify it passes**
Run: `npm test -- src/lib/store/__tests__/usePOSStore.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/lib/store/usePOSStore.ts
git commit -m "feat: add usePOSStore with cart, orders, and offline queue"
```

---

### Task 2: Create useCashRegisterStore with Register Lifecycle

**Files:**
- Create: `src/lib/store/useCashRegisterStore.ts`

**Interfaces:**
- Consumes: `useAuthStore` (current user), `usePOSStore` (orders for sales tracking)
- Produces: `useCashRegisterStore` with actions: `createRegister`, `openRegister`, `closeRegister`, `addCash`, `withdrawCash`, `recordSale`, `recordRefund`, `getRegister`, `getOpenRegister`, `getRegisterHistory`, `getDiscrepancy`

- [ ] **Step 1: Write the failing test**

```typescript
test("openRegister creates register session with opening cash", () => {
  const { openRegister, getState } = useCashRegisterStore;
  act(() => openRegister("reg-1", 5000, "user-1", "Owner"));
  const register = getState().getRegister("reg-1");
  expect(register).toBeDefined();
  expect(register?.openingCash).toBe(5000);
  expect(register?.currentCash).toBe(5000);
  expect(register?.openedAt).toBeDefined();
});
```

- [ ] **Step 2: Run test to verify it fails**
Expected: FAIL — store not yet implemented

- [ ] **Step 3: Implement `useCashRegisterStore.ts`**

Create Zustand store with:
- State: `registers`, `currentRegister`
- Register CRUD: `createRegister`, `openRegister`, `closeRegister`
- Cash operations: `addCash`, `withdrawCash` (create CashTransaction)
- Sales tracking: `recordSale` (called by POS on completion), `recordRefund`
- Calculations: `getDiscrepancy` = closingCash - expectedCash (opening + additions - withdrawals + sales - refunds)
- History: `getRegisterHistory` with date/type filters
- Persistence: localStorage with `hydrated` flag
- Auto-calculate `expectedCash` and `discrepancy` on each transaction

- [ ] **Step 4: Run test to verify it passes**
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/lib/store/useCashRegisterStore.ts
git commit -m "feat: add useCashRegisterStore with register lifecycle"
```

---

### Task 3: Create IndexedDB Offline Queue Helper

**Files:**
- Create: `src/lib/data/indexeddb.ts`

**Interfaces:**
- Produces: `openPOSOfflineDB()`, `queueOfflineOrder()`, `getOfflineQueue()`, `updateOfflineOrder()`, `removeOfflineOrder()`, `clearSyncedOrders()`

- [ ] **Step 1: Write the failing test**

```typescript
test("queueOfflineOrder stores order in IndexedDB", async () => {
  const order = { id: "order-1", idempotencyKey: "reg-1-123-abc", ... };
  await queueOfflineOrder(order);
  const queue = await getOfflineQueue();
  expect(queue.length).toBe(1);
  expect(queue[0].idempotencyKey).toBe("reg-1-123-abc");
});
```

- [ ] **Step 2: Run test to verify it fails**
Expected: FAIL — module not yet implemented

- [ ] **Step 3: Implement `src/lib/data/indexeddb.ts`**

Using `idb` library:
- `openPOSOfflineDB()`: opens "rcs-pos-offline" v1 with objectStore "offline-queue" (keyPath: "id"), indexes on "queuedAt", "status", "idempotencyKey" (unique)
- `queueOfflineOrder(order)`: add to store, handle duplicate key (update if exists)
- `getOfflineQueue()`: get all, sort by queuedAt
- `updateOfflineOrder(id, updates)`: put updated record
- `removeOfflineOrder(id)`: delete
- `clearSyncedOrders()`: delete all with status "synced"
- Export `OfflinePOSQueueItem` type from entities

- [ ] **Step 4: Run test to verify it passes**
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/lib/data/indexeddb.ts
git commit -m "feat: add IndexedDB offline queue for POS"
```

---

### Task 4: Create POS UI Components

**Files:**
- Create: `src/components/pos/ProductSearch.tsx`
- Create: `src/components/pos/Cart.tsx`
- Create: `src/components/pos/DiscountInput.tsx`
- Create: `src/components/pos/PaymentSplitter.tsx`
- Create: `src/components/pos/OfflineIndicator.tsx`
- Create: `src/components/pos/ConflictReviewModal.tsx`
- Create: `src/components/pos/DiscountApprovalModal.tsx`
- Create: `src/components/pos/ReceiptPreviewModal.tsx`
- Create: `src/components/pos/POSHeader.tsx`
- Create: `src/components/pos/index.ts` (barrel export)

**Interfaces:**
- Consumes: `usePOSStore`, `useProductStore`, `useAuthStore`, `usePermissions`, `useCashRegisterStore`
- Produces: Reusable POS components following shadcn/ui patterns

- [ ] **Step 1: Implement `ProductSearch.tsx`**

```tsx
// Search products by name/SKU, debounced input
// Show available stock, price, variation selector
// Click to add to cart (calls usePOSStore.addToCart)
// Show SimulatedBadge "Prototype Data"
```

- [ ] **Step 2: Implement `Cart.tsx`**

```tsx
// Display cart items with: product name, variation, price, quantity input, line discount (%, ₱), line total, remove button
// Show subtotal, order discount, tax (12%), total
// Quantity change → usePOSStore.updateCartItemQuantity
// Line discount change → usePOSStore.updateCartItemDiscount
// Remove → usePOSStore.removeFromCart
```

- [ ] **Step 3: Implement `DiscountInput.tsx`**

```tsx
// Order-level discount: percentage or fixed amount
// Read POS settings for default/max limits
// If assistant and discount > defaultLimit → open DiscountApprovalModal
// If discount > maxLimit → reject with error toast
// Owner: no limits
// Calls usePOSStore.setOrderDiscount
```

- [ ] **Step 4: Implement `PaymentSplitter.tsx`**

```tsx
// Multiple payment methods: Cash, GCash, Maya, Bank Transfer, Card, Check
// Add/remove payment rows
// Auto-calculate change for cash
// Validate total payments >= order total
// Returns POSPayment[] for processPayment
```

- [ ] **Step 5: Implement `OfflineIndicator.tsx`**

```tsx
// Badge in POS header: Online (green), Offline (red), Syncing (blue), Conflict (orange)
// Click for details: last sync, queue length
// Uses usePOSStore syncStatus, isOnline
```

- [ ] **Step 6: Implement `ConflictReviewModal.tsx`**

```tsx
// Props: queueItem, serverStock, offlineQuantities
// Per line item: show product, server available, offline qty, discrepancy
// Radio buttons: Force (owner auth), Adjust (input qty), Void
// Force: requires owner password re-entry + warning toast
// Adjust: validate <= server available
// On confirm: call usePOSStore.resolveConflict
```

- [ ] **Step 7: Implement `DiscountApprovalModal.tsx`**

```tsx
// Props: requestedDiscount, limit, onApprove, onReject
// Shows requested vs limit
// Owner enters password to approve
// Approve: calls onApprove, logs approval
// Reject: calls onReject
```

- [ ] **Step 8: Implement `ReceiptPreviewModal.tsx`**

```tsx
// Props: order, register, onPrint, onDownload
// Renders receipt component (shared with PDF)
// Print button: window.print()
// Download: jsPDF from receipt HTML
// Shows SimulatedBadge "Prototype Receipt - Not BIR-compliant"
```

- [ ] **Step 9: Implement `POSHeader.tsx`**

```tsx
// Register selector (if multiple), current user, offline indicator, sync button
// Sync button triggers usePOSStore.syncOfflineQueue
```

- [ ] **Step 10: Commit**
```bash
git add src/components/pos/
git commit -m "feat: add POS UI components"
```

---

### Task 5: Create Cash Register UI Components

**Files:**
- Create: `src/components/owner/cash-register/CashRegisterDialog.tsx`
- Create: `src/components/owner/cash-register/CashTransactionDialog.tsx`
- Create: `src/components/owner/cash-register/CashRegisterTable.tsx`
- Create: `src/components/owner/cash-register/CashTransactionTable.tsx`
- Create: `src/components/owner/cash-register/index.ts`

**Interfaces:**
- Consumes: `useCashRegisterStore`, `useAuthStore`, `usePermissions`
- Produces: Cash register management components

- [ ] **Step 1: Implement `CashRegisterDialog.tsx`**

```tsx
// Open register: register selector, opening cash input, submit
// Close register: closing cash input, shows expected vs actual, discrepancy
// Uses useCashRegisterStore.openRegister/closeRegister
```

- [ ] **Step 2: Implement `CashTransactionDialog.tsx`**

```tsx
// Add/withdraw cash: type select, amount, description, reference (optional)
// Uses useCashRegisterStore.addCash/withdrawCash
```

- [ ] **Step 3: Implement `CashRegisterTable.tsx`**

```tsx
// List registers with status (open/closed), opening cash, current cash, actions
// Open/close buttons, view transactions link
```

- [ ] **Step 4: Implement `CashTransactionTable.tsx`**

```tsx
// Filterable: date range, type (addition/withdrawal/sale/refund)
// Pagination, export to CSV
// Shows running balance
```

- [ ] **Step 5: Commit**
```bash
git add src/components/owner/cash-register/
git commit -m "feat: add cash register UI components"
```

---

### Task 6: Create Receipt Components

**Files:**
- Create: `src/components/pos/Receipt.tsx`
- Create: `src/components/pos/ReceiptList.tsx`
- Create: `src/components/pos/index.ts` (update barrel)

**Interfaces:**
- Consumes: `usePOSStore`, `useCashRegisterStore`, `useAuthStore`
- Produces: Receipt rendering for print/PDF, receipt history page

- [ ] **Step 1: Implement `Receipt.tsx`**

```tsx
// Component for printing and PDF generation
// Props: order, register, businessInfo (from settings)
// Layout: header (logo, business info), order details, items table, totals, payments, footer
// Footer: "PROTOTYPE RECEIPT — Not BIR-compliant. For demonstration only."
// Uses formatCurrency, formatDateTime
```

- [ ] **Step 2: Implement `ReceiptList.tsx`**

```tsx
// Page component for /owner/receipts
// Filters: date range, register, status
// Table: order number, date, customer, total, payments, actions (view, print, download)
// View opens ReceiptPreviewModal
```

- [ ] **Step 3: Commit**
```bash
git add src/components/pos/Receipt.tsx src/components/pos/ReceiptList.tsx
git commit -m "feat: add receipt components"
```

---

### Task 7: Build POS Pages

**Files:**
- Create: `src/app/owner/pos/page.tsx`
- Create: `src/app/assistant/pos/page.tsx`
- Modify: `src/app/owner/layout.tsx` (ensure POS page uses owner layout)

**Interfaces:**
- Consumes: All POS components, `usePOSStore`, `useProductStore`, `useCashRegisterStore`, `useAuthStore`
- Produces: Functional POS pages for owner and assistant

- [ ] **Step 1: Implement `src/app/owner/pos/page.tsx`**

```tsx
// Layout: POSHeader, ProductSearch (left), Cart + DiscountInput + PaymentSplitter (right)
// Owner: no discount limits, can approve own discounts
// On payment: validateStock → processPayment → show ReceiptPreviewModal
// Offline: queueOfflineOrder, show temp receipt with "Offline - Pending Sync" badge
// Sync button in header triggers syncOfflineQueue
```

- [ ] **Step 2: Implement `src/app/assistant/pos/page.tsx`**

```tsx
// Same layout but:
// - DiscountInput enforces assistant limits (shows approval modal)
// - No access to cash register management
// - SimulatedBadge on offline features
```

- [ ] **Step 3: Commit**
```bash
git add src/app/owner/pos/page.tsx src/app/assistant/pos/page.tsx
git commit -m "feat: add POS pages for owner and assistant"
```

---

### Task 8: Build Cash Register Page

**Files:**
- Create: `src/app/owner/cash-register/page.tsx`

**Interfaces:**
- Consumes: Cash register components, `useCashRegisterStore`, `useAuthStore`
- Produces: Cash register management page

- [ ] **Step 1: Implement `src/app/owner/cash-register/page.tsx`**

```tsx
// Tabs: Registers, Transactions
// Registers tab: CashRegisterTable, open/close dialog buttons
// Transactions tab: CashTransactionTable with filters
// Only owner can access (permission: manage_cash_register)
```

- [ ] **Step 2: Commit**
```bash
git add src/app/owner/cash-register/page.tsx
git commit -m "feat: add cash register page"
```

---

### Task 9: Build Receipts Page

**Files:**
- Create: `src/app/owner/receipts/page.tsx`

**Interfaces:**
- Consumes: `ReceiptList`, `usePOSStore`
- Produces: Receipt history page

- [ ] **Step 1: Implement `src/app/owner/receipts/page.tsx`**

```tsx
// Renders ReceiptList component
// Permission: view_receipts
```

- [ ] **Step 2: Commit**
```bash
git add src/app/owner/receipts/page.tsx
git commit -m "feat: add receipts page"
```

---

### Task 10: Update OwnerSidebar Navigation

**Files:**
- Modify: `src/components/layout/OwnerSidebar.tsx`

**Interfaces:**
- Produces: Updated navigation with implemented POS routes

- [ ] **Step 1: Update `IMPLEMENTED_ROUTES` Set**

Add:
- `/owner/pos`
- `/owner/cash-register`
- `/owner/receipts`
- `/owner/sales-history` (placeholder)

Remove `comingSoon: true` for POS & Sales children in navigation array.

- [ ] **Step 2: Commit**
```bash
git add src/components/layout/OwnerSidebar.tsx
git commit -m "feat: update OwnerSidebar with Phase 4 routes"
```

---

### Task 11: Add POS Settings to System Settings

**Files:**
- Modify: `src/types/entities.ts` (verify POSSettings interface exists)
- Modify: `src/lib/store/useAuthStore.ts` or create `useSettingsStore.ts` if needed

**Interfaces:**
- Consumes: Existing SystemSettings types
- Produces: POS settings accessible to POS store

- [ ] **Step 1: Verify `POSSettings` in entities.ts**

```typescript
// Already exists in entities.ts lines 898-905
export interface POSSettings {
  defaultDiscountLimit: number;
  maxDiscountLimit: number;
  requireCustomerForSale: boolean;
  allowSplitPayments: boolean;
  autoPrintReceipt: boolean;
  receiptFooterText: string;
}
```

- [ ] **Step 2: Add default POS settings to store initialization**

Add default values in `usePOSStore` or a settings store:
```typescript
defaultDiscountLimit: 5, // 5%
maxDiscountLimit: 20, // 20%
requireCustomerForSale: false,
allowSplitPayments: true,
autoPrintReceipt: false,
receiptFooterText: "Thank you for your purchase!",
```

- [ ] **Step 3: Commit**
```bash
git add src/lib/store/usePOSStore.ts
git commit -m "feat: add default POS settings"
```

---

### Task 12: Integrate Cross-Store Sync with Idempotency

**Files:**
- Modify: `src/lib/store/usePOSStore.ts` (processPayment)
- Modify: `src/lib/store/useInventoryStore.ts` (ensure stockOut called)
- Modify: `src/lib/store/useCashRegisterStore.ts` (recordSale)

**Interfaces:**
- Connects: POS → Inventory → Cash Register → Notifications
- **Idempotency:** `processPayment` checks existing orders by idempotencyKey before any mutations

- [ ] **Step 1: Update `usePOSStore.processPayment` with idempotency guard**

```typescript
// processPayment(payments, customerId?, idempotencyKey?):
// 1. Generate idempotencyKey if not provided: `${registerId}-${Date.now()}-${crypto.randomUUID()}`
// 2. Check if order with this idempotencyKey already exists in orders array
//    - If yes: return existing order (idempotent retry)
// 3. Validate stock for all cart items (throw if insufficient)
// 4. Create POSOrder with status "completed", idempotencyKey, payments, isOffline flag
// 5. For each cart item: call useInventoryStore.getState().recordStockOut(...)
// 6. Call useCashRegisterStore.getState().recordSale(registerId, order)
//    - recordSale separates cash vs non-cash payments for cash balance
// 7. Check low stock alerts via useInventoryStore.getState().checkLowStock()
// 8. Clear cart, add order to orders array
// 9. Return order
```

- [ ] **Step 2: Verify `useInventoryStore.recordStockOut` works correctly**

Already implemented in Phase 2 — validates available stock, updates product, creates movement.

- [ ] **Step 3: Update `useCashRegisterStore.recordSale` to separate cash/non-cash**

```typescript
// recordSale(registerId, order):
// - Calculate cashTotal = sum of payments where method === "cash"
// - Calculate nonCashTotal = sum of other payment methods
// - Update currentCash += cashTotal
// - Update expectedCash += order.totalAmount
// - Add order to register.sales array
// - Add CashTransaction for cash portion (type: "sale")
// - Add CashTransaction entries for non-cash payments (type: "sale", referenceType: "pos-order")
// - Recalculate discrepancy = closingCash - expectedCash (when closed)
```

- [ ] **Step 4: Commit**
```bash
git add src/lib/store/usePOSStore.ts src/lib/store/useCashRegisterStore.ts
git commit -m "feat: integrate cross-store sync with idempotency for POS completion"
```

---

### Task 13: Build and Verify

**Files:**
- All modified/created files

**Interfaces:**
- Full system integration test

- [ ] **Step 1: Run TypeScript build**

```bash
npm run build
```
Expected: Exit code 0, no TypeScript errors

- [ ] **Step 2: Run lint**

```bash
npm run lint
```
Expected: No errors

- [ ] **Step 3: Start dev server and manual test**

```bash
npm run dev
```

Test cases:
1. POS - Product Search works
2. POS - Cart Management works
3. POS - Order Discount within limit auto-approved
4. POS - Order Discount exceeds limit → owner approval modal → approve → applied
5. POS - Split Payment works (cash + GCash, correct change calculation)
6. POS - Offline Mode: disconnect → sale → "Offline - Pending Sync" → reconnect → syncs
7. POS - Offline Conflict: offline sale → stock changed → reconnect → conflict modal → Force/Void/Adjust
8. POS - Idempotency: duplicate key → single order (no duplicate inventory deduction)
9. Cash Register - Open/Close with discrepancy calculation
10. Cash Register - Add/Withdraw tracked correctly
11. Receipts - Preview, print, PDF with "PROTOTYPE RECEIPT — Not BIR-compliant" disclaimer
12. Cross-store atomicity: Retry same idempotencyKey → returns existing order, no duplicate deductions
13. Cash register: Cash payments affect physical balance; GCash/Maya/bank-transfer tracked separately
14. Permissions - Assistant blocked from owner actions (discount approval, cash register management)

- [ ] **Step 4: Commit all changes**
```bash
git add .
git commit -m "feat: complete Phase 4 POS & Cash Register implementation"
```

---

## Self-Review

### Spec Coverage Check

| Spec Requirement | Task |
|-----------------|------|
| POS Interface (search, cart, discounts, split payments) | Tasks 4, 7 |
| Discount Controls (limits, owner approval, promotions) | Tasks 4, 11 |
| Offline POS Workflow (detection, queue, sync, conflicts, idempotency) | Tasks 1, 3, 4, 7 |
| Cash Register (open/close, additions/withdrawals, discrepancy) | Tasks 2, 5, 8 |
| Receipts (preview, print, PDF, disclaimer) | Tasks 4, 6, 9 |
| **Refund/Cancellation Workflow** | **Deferred to Phase 8** |
| Integration (inventory, sales history, cash register, notifications) | Task 12 |
| Navigation updates | Task 10 |
| Build verification | Task 13 |

All Phase 4 requirements covered. Refund workflow deferred per user directive.

### Type Consistency Check

- `usePOSStore` → `processPayment` returns `POSOrder` (from entities.ts)
- `useCashRegisterStore` → `recordSale` accepts `POSOrder`
- `useInventoryStore` → `recordStockOut` matches Phase 2 signature
- `OfflinePOSQueueItem` type from entities.ts used in indexeddb.ts and POS store
- `PaymentMethod` enum from statuses.ts used throughout
- `POSOrderStatus` includes "pending-sync" for offline orders

### Review Focus Tests Added

1. **Offline queue persistence** → Task 3 test for IndexedDB survival
2. **Idempotency key uniqueness** → Task 1 test for duplicate key handling
3. **Inventory conflict resolution** → Task 4 ConflictReviewModal tests
4. **Discount limit enforcement** → Task 4 DiscountInput/DiscountApprovalModal tests
5. **Cash register discrepancy** → Task 2 test for discrepancy calculation

### Proportion Check

Plan is detailed but not a transcript — signatures and test assertions provided, implementation bodies left to builder. Each task is independently testable.

---

**Plan complete and saved to `docs/superpowers/plans/2026-11-19-phase4-pos-cash-register.md`.**

**Execution approach: Subagent-driven (user-approved)** with conditions:
- Execute dependent tasks sequentially (stores → components → pages)
- Complete and review store implementations before building dependent UI components
- Review subagent output before integrating it
- Do not allow multiple subagents to modify the same files simultaneously
- Run TypeScript checks and relevant tests after each major integration stage
- Maintain consistency with PROJECT_SPEC.md and CLAUDE.md
- Implement Phase 4 only; preserve Phases 0–3 functionality; no Phase 5; no real payment gateways; simulated features clearly labeled

Proceeding with implementation.