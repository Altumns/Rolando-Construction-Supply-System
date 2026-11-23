# Phase 4: POS & Cash Register - Design Document

## Intent and Why

Implement a complete Point of Sale (POS) system and Cash Register management for the Rolando Construction Supply prototype. This is a critical operational module that handles in-store sales transactions, cash management, offline capabilities, and receipt generation.

The POS system must support:
- Product search by name/SKU with real-time stock validation
- Cart management with quantity adjustments and line-level discounts
- Configurable discount controls (percentage/fixed) with owner-configured assistant limits
- Multiple payment methods with split payment support
- Complete offline workflow with IndexedDB queue, idempotency keys, and conflict resolution
- Cash register lifecycle (open/close, additions/withdrawals, discrepancy tracking)
- Receipt generation with prototype disclaimer
- Refund and cancellation request workflow with owner approval

## Goals

1. **POS Interface** (`/owner/pos`, `/assistant/pos`):
   - Product search by name/SKU with availability checking
   - Add to cart, adjust quantities, remove items
   - Line-level discounts (percentage/fixed)
   - Order-level discounts with assistant limit enforcement
   - Split payments across multiple methods
   - Real-time stock validation against available stock

2. **Discount Controls**:
   - Owner-configurable default and max discount limits (percentage & fixed amount)
   - Assistant can apply discounts within limits without approval
   - Exceeding limits triggers owner approval modal workflow
   - Automatic promotions (buy X get Y, volume discounts)

3. **Offline POS Workflow**:
   - Offline detection via `navigator.onLine` + heartbeat
   - Local transaction queue in IndexedDB (persists across browser close)
   - Temporary receipt generation (local ID, marked "Offline - Pending Sync")
   - Automatic sync when online with retry queue
   - Duplicate prevention via idempotency keys (UUID + timestamp + register)
   - Inventory conflict review modal: Force (owner auth + warning), Void, Adjust
   - Sync status indicator in POS header (Online/Offline/Syncing)

4. **Cash Register** (`/owner/cash-register`):
   - Opening cash declaration
   - Cash additions/withdrawals with descriptions
   - Automatic sales tracking from POS
   - Closing cash count with discrepancy calculation
   - Transaction history per register (filterable, exportable)

5. **Receipts** (`/owner/receipts`):
   - Receipt preview modal
   - Print support
   - PDF download via jsPDF
   - Prototype disclaimer: "This is a prototype receipt. Not BIR-compliant."

6. **Refund & Cancellation Request Workflow**:
   - Assistant submits refund requests (POS) and cancellation requests (online orders)
   - Owner reviews in dedicated queue: Approve/Reject with notes
   - Approved refunds: process payment reversal, restore inventory, create notification
   - Rejected requests: notify assistant with reason

7. **Integration**:
   - Updates inventory (stock out) on POS completion
   - Creates sales history entries
   - Updates cash register automatically
   - Triggers low stock alerts
   - Cross-store sync with useProductStore, useInventoryStore, useAuthStore

## Non-Goals

- Real payment processing (simulated only)
- Real BIR-compliant receipts
- Real-time multi-register sync (prototype only)
- Hardware integration (barcode scanners, receipt printers)
- Loyalty programs or customer credit accounts
- Complex tax calculations (simple percentage only)

## Constraints

- Must use existing patterns: Zustand + localStorage + IndexedDB (idb)
- Must follow existing component patterns (shadcn/ui, React Hook Form + Zod)
- Must implement SimulatedBadge on all simulated features
- Must enforce permissions at page and action level
- Must support Filipino/English i18n
- Currency: Philippine Peso (₱) with no decimals when .00
- Must work on desktop (owner) and tablet (assistant)

## Approaches Considered

### Approach 1: Single useOrderStore for both POS and Online Orders
**Pros**: Shared logic for orders, payments, discounts
**Cons**: POS and online orders have different workflows, statuses, and offline needs. Mixing them creates complexity.

### Approach 2: Separate usePOSStore and useOnlineOrderStore (Recommended)
**Pros**: Clean separation of concerns, tailored APIs for each workflow, easier offline handling for POS
**Cons**: Some duplication in payment/discount logic
**Decision**: Go with Approach 2 - POS has unique offline requirements that don't apply to online orders.

### Approach 3: Extend useInventoryStore for POS
**Pros**: Direct access to stock validation
**Cons**: Violates single responsibility, inventory store shouldn't know about POS orders
**Decision**: Keep separate, use cross-store calls like existing patterns.

### Approach 4: Cash Register as separate store vs part of POS store
**Pros**: Separate store = cleaner separation, cash register has independent lifecycle
**Cons**: More stores to manage
**Decision**: Separate useCashRegisterStore - register lifecycle is independent of POS transactions.

## Design

### New Stores

#### 1. `usePOSStore.ts` - POS Orders & Offline Queue
```typescript
interface POSState {
  // POS Orders
  orders: POSOrder[];
  currentCart: POSOrderItem[];
  currentOrderDiscount: { type: "percentage" | "fixed"; value: number };
  
  // Offline Queue
  offlineQueue: OfflinePOSQueueItem[];
  isOnline: boolean;
  syncStatus: "idle" | "syncing" | "conflict" | "error";
  lastSyncAt?: string;
  
  // Settings (from POS settings)
  defaultDiscountLimit: number; // percentage
  maxDiscountLimit: number; // percentage
  requireCustomerForSale: boolean;
  allowSplitPayments: boolean;
  autoPrintReceipt: boolean;
  receiptFooterText: string;
  
  // Actions - Cart
  addToCart: (product: Product, variation?: ProductVariation, quantity?: number) => void;
  updateCartItemQuantity: (itemId: string, quantity: number) => void;
  updateCartItemDiscount: (itemId: string, discountType: "percentage" | "fixed", value: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  setOrderDiscount: (type: "percentage" | "fixed", value: number) => void;
  
  // Actions - Order Processing
  calculateTotals: () => { subtotal: number; discountAmount: number; taxAmount: number; totalAmount: number };
  validateStock: () => { valid: boolean; errors: string[] };
  processPayment: (payments: POSPayment[], customerId?: string) => POSOrder;
  
  // Actions - Offline
  queueOfflineOrder: (order: POSOrder) => void;
  syncOfflineQueue: () => Promise<void>;
  resolveConflict: (queueItemId: string, resolution: "force" | "void" | "adjust", adjustedQuantities?: Record<string, number>) => void;
  
  // Actions - Refunds
  requestRefund: (orderId: string, items: RefundItem[], reason: string) => RefundRequest;
  
  // Selectors
  getOrders: (filters?: { startDate?: string; endDate?: string; registerId?: string; status?: POSOrderStatus }) => POSOrder[];
  getOrder: (id: string) => POSOrder | undefined;
}
```

#### 2. `useCashRegisterStore.ts` - Cash Register Management
```typescript
interface CashRegisterState {
  registers: CashRegister[];
  currentRegister: CashRegister | null;
  
  // Actions
  createRegister: (data: { registerNumber: string; name: string; location?: string }) => CashRegister;
  openRegister: (registerId: string, openingCash: number, openedBy: string, openedByName: string) => CashRegister;
  closeRegister: (registerId: string, closingCash: number, closedBy: string, closedByName: string) => CashRegister;
  addCash: (registerId: string, amount: number, description: string, performedBy: string, performedByName: string, referenceId?: string, referenceType?: "pos-order" | "expense" | "manual") => CashTransaction;
  withdrawCash: (registerId: string, amount: number, description: string, performedBy: string, performedByName: string, referenceId?: string, referenceType?: "pos-order" | "expense" | "manual") => CashTransaction;
  recordSale: (registerId: string, order: POSOrder) => void;
  recordRefund: (registerId: string, amount: number, description: string, performedBy: string, performedByName: string, referenceId: string) => void;
  
  // Selectors
  getRegister: (id: string) => CashRegister | undefined;
  getOpenRegister: () => CashRegister | null;
  getRegisterHistory: (registerId: string, filters?: { startDate?: string; endDate?: string; type?: CashTransaction["type"] }) => CashTransaction[];
  getDiscrepancy: (registerId: string) => number;
}
```

### New Components

#### POS Components (`/components/pos/`)
1. **ProductSearch.tsx** - Search products by name/SKU, show available stock, quick add to cart
2. **Cart.tsx** - Cart items with quantity, line discounts, remove, subtotal
3. **DiscountInput.tsx** - Order-level discount with limit validation, owner approval modal
4. **PaymentSplitter.tsx** - Multiple payment methods, amount allocation, change calculation
5. **OfflineIndicator.tsx** - Sync status badge (Online/Offline/Syncing/Conflict)
6. **ConflictReviewModal.tsx** - Inventory conflict resolution (Force/Adjust/Void)
7. **DiscountApprovalModal.tsx** - Owner approval for discounts exceeding limits
8. **ReceiptPreviewModal.tsx** - Receipt preview with print/download
9. **POSHeader.tsx** - Register selector, offline indicator, user info

#### Cash Register Components (`/components/owner/cash-register/`)
1. **CashRegisterDialog.tsx** - Open/close register dialog
2. **CashTransactionDialog.tsx** - Add/withdraw cash dialog
3. **CashRegisterTable.tsx** - Register list with status
4. **CashTransactionTable.tsx** - Transaction history with filters

#### Receipt Components (`/components/pos/`)
1. **Receipt.tsx** - Receipt component for printing/PDF
2. **ReceiptList.tsx** - Receipts page with filters

### New Pages

1. `/owner/pos/page.tsx` - Owner POS interface (full permissions)
2. `/assistant/pos/page.tsx` - Assistant POS interface (discount limits enforced)
3. `/owner/cash-register/page.tsx` - Cash register management
4. `/owner/receipts/page.tsx` - Receipt history and reprinting

### Updated Navigation
Update `OwnerSidebar.tsx` IMPLEMENTED_ROUTES to include:
- `/owner/pos`
- `/owner/cash-register`
- `/owner/receipts`
- `/owner/sales-history` (placeholder for now)

Remove `comingSoon` flags for these routes.

### IndexedDB Schema for Offline Queue
```typescript
// Using idb library
const db = await openDB("rcs-pos-offline", 1, {
  upgrade(db) {
    const store = db.createObjectStore("offline-queue", { keyPath: "id" });
    store.createIndex("queuedAt", "queuedAt");
    store.createIndex("status", "status");
    store.createIndex("idempotencyKey", "idempotencyKey", { unique: true });
  }
});
```

### Idempotency Key Format
```
${registerId}-${timestamp}-${uuid}
// Example: "reg-1-1700000000000-abc123def456"
```

### Conflict Resolution Flow
1. Offline order queued with idempotency key
2. On sync, check if key already processed (duplicate prevention)
3. For each line item, compare current available stock vs offline sale quantity
4. If stock >= quantity: process normally
5. If stock < quantity: open ConflictReviewModal with:
   - Server stock (current available)
   - Offline sale quantity
   - Options:
     - **Force**: Requires owner auth + warning, proceeds anyway
     - **Adjust**: Reduce quantity to available stock
     - **Void**: Cancel this line item
6. User selects resolution per item or bulk
7. Process with resolution applied

### Discount Limit Enforcement
1. Owner configures in POS Settings:
   - `defaultDiscountLimit`: Default max % for assistants (e.g., 5%)
   - `maxDiscountLimit`: Absolute max % even with approval (e.g., 20%)
   - `defaultFixedDiscountLimit`: Default max fixed amount
   - `maxFixedDiscountLimit`: Absolute max fixed amount
2. Assistant applies discount:
   - If within `defaultDiscountLimit`: auto-approved
   - If between `defaultDiscountLimit` and `maxDiscountLimit`: show approval modal
   - If exceeds `maxDiscountLimit`: reject with error
3. Owner can approve/reject in modal
4. Approved: apply discount, log approval
5. Rejected: keep original price

### Automatic Promotions
- Buy X Get Y: Configurable per product
- Volume discounts: Tiered pricing based on quantity
- Applied automatically when cart meets criteria
- Show as separate discount line items

## Verification Criteria

### Build & TypeScript
- `npm run build` passes with no errors
- `npm run lint` passes
- No TypeScript errors

### Functional Tests (Manual)
1. **POS - Product Search**: Search by name/SKU returns correct products with available stock
2. **POS - Cart Management**: Add items, adjust quantities, apply line discounts, remove items
3. **POS - Order Discount**: Apply percentage/fixed discount within assistant limit → auto-approved
4. **POS - Order Discount Exceeds Limit**: Apply discount > limit → owner approval modal → approve → discount applied
5. **POS - Split Payment**: Pay with Cash + GCash → correct change calculation
5. **POS - Offline Mode**: Disconnect network → process sale → shows "Offline - Pending Sync" receipt → reconnect → syncs successfully
6. **POS - Offline Conflict**: Process offline sale → change stock in another tab → reconnect → conflict modal appears → Force/Void/Adjust works
7. **POS - Idempotency**: Same offline order queued twice → only processes once
8. **Cash Register - Open/Close**: Open register with opening cash → process sales → close with closing cash → discrepancy calculated
9. **Cash Register - Add/Withdraw**: Add cash → withdraw cash → transaction history shows correctly
10. **Receipts**: Complete sale → receipt preview shows → print works → PDF download works → disclaimer visible
11. **Refund Request**: Assistant requests refund → owner sees in queue → approves → inventory restored, payment reversed, notification created
12. **Permissions**: Assistant cannot access owner-only actions (discount approval, cash register management)

### Data Consistency
- POS sale → inventory decrements → sales history updates → cash register updates → notification created
- Offline sale → queued → synced → same consistency as online
- Refund approved → inventory increments → payment reversed → cash register updated

## What's Left to Builder

1. Implement `usePOSStore.ts` with all actions and offline queue
2. Implement `useCashRegisterStore.ts` with register lifecycle
3. Create all POS components in `/components/pos/`
4. Create cash register components in `/components/owner/cash-register/`
5. Create receipt components in `/components/pos/`
6. Build `/owner/pos/page.tsx`, `/assistant/pos/page.tsx`, `/owner/cash-register/page.tsx`, `/owner/receipts/page.tsx`
7. Update `OwnerSidebar.tsx` with implemented routes
8. Add POS settings to SystemSettings (useSettingsStore or similar)
9. Integrate with existing stores (useProductStore, useInventoryStore, useAuthStore)
10. Add SimulatedBadge to all simulated features
11. Test all functional verification cases
12. Run build and verify no errors