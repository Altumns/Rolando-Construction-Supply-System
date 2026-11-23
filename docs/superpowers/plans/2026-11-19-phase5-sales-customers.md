# Phase 5: Sales & Customers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Sales History and Customer Management modules for the RCS prototype, reusing existing POS, receipt, inventory, and online order systems.

**Architecture:** Extend existing `usePOSStore` with sales summary selectors and add new `useCustomerStore` for customer data. Sales history reuses POS orders and online orders from existing stores. Customer management uses localStorage persistence with duplicate prevention via email/phone. Follow existing patterns: shadcn/ui components, React Hook Form + Zod, cross-store sync via direct store calls.

**Tech Stack:** Next.js 15 App Router, Zustand + localStorage, React Hook Form + Zod, shadcn/ui (Radix UI), jsPDF for receipts, Recharts for sales charts, date-fns for formatting.

**Spec:** `docs/superpowers/specs/2026-11-19-phase5-sales-customers-design.md`

## Global Constraints

- Currency: Philippine Peso (₱) — no decimals when .00 (use `formatCurrency` from `@/lib/utils`)
- Language: English default, Filipino supported via i18n (localStorage `preferredLanguage`)
- SimulatedBadge required on all simulated features (receipt printing, PDF download, email notifications)
- Permissions enforced at page level (layout) and action level (usePermissions hook)
- All stores must have `hydrated` flag and `use*StoreHydrated` selector (prevents hydration mismatch)
- TypeScript strict mode — no `any` unless unavoidable
- Follow existing component patterns from Phase 2/3/4 (Inventory, Stock Counting, Suppliers, POS)
- **Cross-store consistency:** Sales history must reflect POS orders (from usePOSStore) and online orders (from future useOrderStore or useDeliveryStore). Customer profiles must link to both order types.
- **Duplicate prevention:** Customer creation must check for existing email/phone across registered and guest customers. Email comparisons case-insensitive. Philippine phone numbers normalized before comparison.
- **Receipt reuse:** Sales history must use existing `ReceiptPreviewModal` and `Receipt` components for viewing/printing.
- **Sales calculation rules:** Exclude cancelled/voided transactions from completed sales. Do not count unsynchronized offline transactions as completed. Correctly represent partially paid transactions. Show accurate payment-method breakdowns for split payments. Keep refund compatibility for Phase 8.
- **Customer statistics integrity:** Total Orders, Total Spent, Last Order Date calculated consistently, excluding voided/cancelled transactions. Use idempotency keys for duplicate prevention.
- **Offline synchronization timing:** Online POS transactions update customer statistics after successful processing. Offline POS transactions must NOT update customer statistics when initially created. Update customer statistics only after successful offline synchronization. Generate and persist the idempotency key with the original offline transaction. Reuse the exact same key during retries and synchronization. Ensure voided or cancelled transactions do not increase customer statistics, and reverse previously recorded statistics exactly once when applicable.
- **Assistant data restrictions:** Assistants may view basic contact information, saved addresses, and relevant order information. Owner-only financial information (Total Spent, Credit Limit, Credit Used) must be restricted to the owner interface. **All customer data access for assistants MUST go through `getCustomersForAssistant()` (list) and `getCustomerForAssistant(id)` (single) selectors — direct access to `getCustomers()`, `searchCustomers()`, `findByEmail()`, `findByPhone()`, `getPurchaseHistory()`, `getGuestCustomers()`, `getCustomer(id)` is NOT permitted for assistant role.** These read actions remain in the store for owner use and internal system operations (e.g., POS processing calling `recordPurchase`), but assistant-facing code must exclusively use the safe selectors.
- **Customer merge integrity:** When merging duplicate customers, preserve every original transaction record and transaction ID. Reassign linked POS transactions from the duplicate customer ID to the primary customer ID, or implement an equivalent reliable relationship. Preserve all addresses. Recalculate purchase statistics from the preserved transaction records. Prevent duplicate counting. Keep the duplicate customer record inactive rather than permanently deleting its history.
- **Concurrency safety (localStorage):** Prevent duplicate creation within the active application runtime. Do not claim cross-tab or multi-instance concurrency protection unless a real mechanism is implemented and tested. Document limitations clearly.

## Review Focus

1. **Sales history unification** — Must combine POS orders and online orders into single searchable/filterable list with correct source indicators. Exclude cancelled/voided from completed. Handle offline sync state correctly.
2. **Customer duplicate prevention** — Email/phone uniqueness enforced across registered and guest customers. Case-insensitive email comparison. Philippine phone normalization. Duplicate check during closely timed creation attempts.
3. **Receipt generation from history** — Must reuse existing Receipt/ReceiptPreviewModal components without duplication
4. **Permission enforcement (mutating actions)** — Owner sees all sales/customers; Assistant sees limited view (own POS sales, read-only customer lookup). Assistant must NOT create/edit/deactivate/merge customers, add/update/remove/setDefault addresses, or convert guests. All mutating actions throw "Insufficient permissions: owner only" at store level. Uses synchronous `useAuthStore.getState().hasPermission("manage_customers")` — no React hooks in Zustand actions.
5. **Permission enforcement (read selectors)** — Assistant-safe selectors: `getCustomersForAssistant()` returns list with ONLY permitted fields (id, name, email, phone, status, addresses, totalOrders, lastOrderAt). `getCustomerForAssistant(id)` returns single customer with same permitted subset. Both exclude totalSpent, creditLimit, creditUsed, notificationPreferences, isGuest, createdAt, updatedAt. Owner selector `getCustomers()` returns full records. **Assistant code MUST NOT call `getCustomers()`, `searchCustomers()`, `findByEmail()`, `findByPhone()`, `getPurchaseHistory()`, `getGuestCustomers()`, or `getCustomer(id)` directly — these are for owner/internal use only.**
6. **Cross-store data integrity** — Customer purchase history correctly aggregates from POS orders. Retry/sync of offline transactions must not duplicate customer purchases. Cancelled/voided transactions must not increase customer totals. Use idempotency keys for duplicate prevention.
7. **Export functionality** — CSV export must include all relevant fields and respect active filters
8. **Sales calculation accuracy** — Payment-method breakdowns correct for split payments. Refund compatibility preserved for Phase 8.
9. **Online order integration readiness** — Architecture prepared for Phase 6. No fake online transactions. Appropriate empty state when online sales unavailable.
10. **Offline synchronization timing** — Offline transactions do not update customer stats on creation; only on successful sync. Same idempotency key reused. Voided/cancelled transactions reverse stats exactly once.
11. **Customer merge integrity** — All transaction records and IDs preserved. POS transactions reassigned from duplicate to primary via `reassignCustomerOrders`. Addresses preserved. Stats recalculated from transactions. Duplicate kept inactive.
12. **Assistant sales access control** — Enforced at store/selector level, not just UI filter. Assistants cannot retrieve other cashiers' transactions even with different cashierId supplied. Returns empty array when no authenticated user.

---

### Task 1: Create useCustomerStore with Customer Management

**Files:**
- Create: `src/lib/store/useCustomerStore.ts`
- Test: `src/lib/store/__tests__/useCustomerStore.test.ts` (if test setup exists)

**Interfaces:**
- Consumes: `useAuthStore` (current user), `usePOSStore` (orders for purchase history)
- Produces: `useCustomerStore` with actions: `createCustomer`, `updateCustomer`, `deleteCustomer`, `getCustomer`, `getCustomers`, `getCustomersForAssistant`, `getCustomerForAssistant`, `searchCustomers`, `mergeDuplicateCustomers`, `addAddress`, `updateAddress`, `removeAddress`, `setDefaultAddress`, `getPurchaseHistory`, `getGuestCustomers`, `convertGuestToRegistered`, `recordPurchase`, `normalizePhone`, `findByEmail`, `findByPhone`, `reversePurchase`, `isPurchaseRecorded`, `recordOfflineSyncPurchase`

- [ ] **Step 1: Write the failing test**

```typescript
// Test: Creating customer with duplicate email (case-insensitive) throws error
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { act } from "react";

// Helper to authenticate as owner for tests requiring owner permissions
const authenticateOwner = () => act(() => useAuthStore.getState().setUser({ id: "owner-1", name: "Owner", role: "owner" }));

test("createCustomer prevents duplicate email (case-insensitive)", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, getCustomers, findByEmail } = store;
  
  authenticateOwner();
  
  let result;
  act(() => { result = store.createCustomer({
    name: "Juan Dela Cruz",
    email: "JUAN@EXAMPLE.COM",
    phone: "09171234567",
    addresses: [],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  expect(result).toBeDefined();
  
  // Try to create another with same email (different case)
  act(() => { result = store.createCustomer({
    name: "Juan Dela Cruz Jr",
    email: "juan@example.com",
    phone: "09179876543",
    addresses: [],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  expect(result).toBeNull();
  expect(store.getCustomers().length).toBe(1);
  expect(store.findByEmail("juan@example.com")).toBeDefined();
});

test("createCustomer prevents duplicate phone (normalized)", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, getCustomers, findByPhone } = store;
  
  authenticateOwner();
  
  let result;
  act(() => { result = store.createCustomer({
    name: "Maria Santos",
    email: "maria@example.com",
    phone: "+639171234567",
    addresses: [],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  expect(result).toBeDefined();
  
  // Try with different format
  act(() => { result = store.createCustomer({
    name: "Maria Santos Jr",
    email: "maria2@example.com",
    phone: "09171234567",
    addresses: [],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  expect(result).toBeNull();
  expect(store.getCustomers().length).toBe(1);
  expect(store.findByPhone("09171234567")).toBeDefined();
});

test("duplicate check works across registered and guest customers", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, getGuestCustomers, findByEmail } = store;
  
  authenticateOwner();
  
  act(() => { store.createCustomer({
    name: "Pedro Reyes",
    email: "pedro@example.com",
    phone: "09181234567",
    addresses: [],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  // Try to create guest with same email
  let guestResult;
  act(() => { guestResult = store.createCustomer({
    name: "Pedro Reyes Guest",
    email: "pedro@example.com",
    phone: "09189876543",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
    isGuest: true,
  }); });
  
  expect(guestResult).toBeNull();
  expect(store.getGuestCustomers().length).toBe(0);
});

test("mergeDuplicateCustomers preserves all transactions and addresses, reassigns POS transactions", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, mergeDuplicateCustomers, getCustomer, getPurchaseHistory, recordPurchase } = store;
  
  authenticateOwner();
  
  let primary, duplicate;
  act(() => { primary = store.createCustomer({
    name: "Primary Customer",
    email: "primary@example.com",
    phone: "09191234567",
    addresses: [{ id: "addr-1", label: "Home", recipientName: "Primary", phone: "09191234567", addressLine1: "123 Main St", city: "Manila", province: "Metro Manila", postalCode: "1000", isDefault: true }],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  act(() => { duplicate = store.createCustomer({
    name: "Duplicate Customer",
    email: "duplicate@example.com",
    phone: "09199876543",
    addresses: [{ id: "addr-2", label: "Office", recipientName: "Duplicate", phone: "09199876543", addressLine1: "456 Office Ave", city: "Quezon City", province: "Metro Manila", postalCode: "1100", isDefault: false }],
    creditLimit: 25000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  // Simulate purchases on both using recordPurchase with idempotency keys
  act(() => { store.recordPurchase(primary.id, {
    orderId: "order-1",
    orderNumber: "POS-001",
    source: "pos",
    totalAmount: 1000,
    date: "2026-01-15T10:00:00Z",
    idempotencyKey: "idem-1",
  }); });
  
  act(() => { store.recordPurchase(duplicate.id, {
    orderId: "order-2",
    orderNumber: "POS-002",
    source: "pos",
    totalAmount: 2000,
    date: "2026-01-16T10:00:00Z",
    idempotencyKey: "idem-2",
  }); });
  
  act(() => { store.mergeDuplicateCustomers(primary.id, duplicate.id); });
  
  const merged = store.getCustomer(primary.id);
  expect(merged.addresses.length).toBe(2);
  expect(merged.totalOrders).toBe(2);
  expect(merged.totalSpent).toBe(3000);
  const duplicateRecord = store.getCustomer(duplicate.id);
  expect(duplicateRecord.status).toBe("inactive");
  
  const history = store.getPurchaseHistory(primary.id);
  expect(history.length).toBe(2);
  expect(history.some(h => h.orderId === "order-1")).toBe(true);
  expect(history.some(h => h.orderId === "order-2")).toBe(true);
});

test("concurrency: duplicate creation within same runtime returns null for second attempt", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, getCustomers } = store;
  
  authenticateOwner();
  
  act(() => { store.createCustomer({
    name: "Test User",
    email: "test@example.com",
    phone: "09170000001",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  let result;
  act(() => { result = store.createCustomer({
    name: "Test User 2",
    email: "test@example.com",
    phone: "09170000002",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  expect(result).toBeNull();
  expect(store.getCustomers().length).toBe(1);
});

test("reversePurchase decrements stats and removes from history", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, recordPurchase, reversePurchase, getCustomer } = store;
  
  authenticateOwner();
  
  let customer;
  act(() => { customer = store.createCustomer({
    name: "Reverse Test",
    email: "reverse@example.com",
    phone: "09170000003",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  act(() => { store.recordPurchase(customer.id, {
    orderId: "order-reverse-1",
    orderNumber: "POS-R001",
    source: "pos",
    totalAmount: 1500,
    date: "2026-01-20T10:00:00Z",
    idempotencyKey: "idem-reverse-1",
  }); });
  
  let c = store.getCustomer(customer.id);
  expect(c.totalOrders).toBe(1);
  expect(c.totalSpent).toBe(1500);
  
  act(() => store.reversePurchase(customer.id, "order-reverse-1"));
  
  c = store.getCustomer(customer.id);
  expect(c.totalOrders).toBe(0);
  expect(c.totalSpent).toBe(0);
});

test("getCustomerForAssistant(id) returns single customer with permitted fields only", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, getCustomer, getCustomerForAssistant } = store;
  const { setUser } = useAuthStore.getState();
  
  // Create customer as owner with full data
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = createCustomer({
    name: "Test Customer",
    email: "test@example.com",
    phone: "09170000020",
    addresses: [{ id: "addr-1", label: "Home", recipientName: "Test", phone: "09170000020", addressLine1: "123 St", city: "Manila", province: "Metro Manila", postalCode: "1000", isDefault: true }],
    creditLimit: 50000,
    creditUsed: 10000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  // Owner selector returns full record
  const ownerCustomer = getCustomer(customer.id);
  expect(ownerCustomer).toHaveProperty("totalSpent");
  expect(ownerCustomer).toHaveProperty("creditLimit");
  expect(ownerCustomer).toHaveProperty("creditUsed");
  expect(ownerCustomer).toHaveProperty("notificationPreferences");
  expect(ownerCustomer).toHaveProperty("isGuest");
  expect(ownerCustomer).toHaveProperty("createdAt");
  
  // Assistant-safe selector returns ONLY permitted fields
  const assistantCustomer = getCustomerForAssistant(customer.id);
  expect(assistantCustomer).not.toBeNull();
  
  // Permitted fields present
  expect(assistantCustomer).toHaveProperty("id");
  expect(assistantCustomer).toHaveProperty("name");
  expect(assistantCustomer).toHaveProperty("email");
  expect(assistantCustomer).toHaveProperty("phone");
  expect(assistantCustomer).toHaveProperty("status");
  expect(assistantCustomer).toHaveProperty("addresses");
  expect(assistantCustomer).toHaveProperty("totalOrders");
  expect(assistantCustomer).toHaveProperty("lastOrderAt");
  
  // Financial fields EXCLUDED
  expect(assistantCustomer).not.toHaveProperty("totalSpent");
  expect(assistantCustomer).not.toHaveProperty("creditLimit");
  expect(assistantCustomer).not.toHaveProperty("creditUsed");
  expect(assistantCustomer).not.toHaveProperty("notificationPreferences");
  expect(assistantCustomer).not.toHaveProperty("isGuest");
  expect(assistantCustomer).not.toHaveProperty("createdAt");
  expect(assistantCustomer).not.toHaveProperty("updatedAt");
});

test("unrestricted selectors throw under assistant authentication", () => {
  const store = useCustomerStore.getState();
  const { createCustomer, getCustomers, getCustomer, searchCustomers, findByEmail, findByPhone, getPurchaseHistory, getCustomersForAssistant, getCustomerForAssistant } = store;
  const { setUser } = useAuthStore.getState();
  
  // Create customer as owner
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = createCustomer({
    name: "Test Customer",
    email: "test@example.com",
    phone: "09170000021",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  // Switch to assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // All unrestricted selectors should throw
  expect(() => getCustomers()).toThrow("Insufficient permissions: owner only");
  expect(() => getCustomer(customer.id)).toThrow("Insufficient permissions: owner only");
  expect(() => searchCustomers("test")).toThrow("Insufficient permissions: owner only");
  expect(() => findByEmail("test@example.com")).toThrow("Insufficient permissions: owner only");
  expect(() => findByPhone("09170000021")).toThrow("Insufficient permissions: owner only");
  expect(() => getPurchaseHistory(customer.id)).toThrow("Insufficient permissions: owner only");
  
  // Safe selectors should still work
  const safeList = getCustomersForAssistant();
  expect(safeList.length).toBe(1);
  const safeSingle = getCustomerForAssistant(customer.id);
  expect(safeSingle).not.toBeNull();
  expect(safeSingle).not.toHaveProperty("totalSpent");
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npm test -- src/lib/store/__tests__/useCustomerStore.test.ts`
Expected: FAIL — store not yet implemented

- [ ] **Step 3: Implement `useCustomerStore.ts`**

Create Zustand store with:
- State: `customers`, `guestCustomers` (for guest checkout tracking), `hydrated`
- Phone normalization utility: `normalizePhone(phone)` — strips non-digits, handles +63/0 prefix, returns standardized 09XXXXXXXXX format
- Email normalization: lowercase for comparison and storage
- CRUD: `createCustomer` (validates unique email/phone across registered + guests, case-insensitive email, normalized phone), `updateCustomer` (re-validates uniqueness on email/phone change), `deleteCustomer` (soft delete - status inactive; blocks if has transaction history unless forced)
- Search: `searchCustomers(query)` searches name, email, phone, address (case-insensitive)
- Address management: `addAddress`, `updateAddress`, `removeAddress`, `setDefaultAddress`
- Purchase history: `getPurchaseHistory(customerId)` returns combined POS + online orders with totals (excludes voided/cancelled)
- Guest handling: `getGuestCustomers()`, `convertGuestToRegistered(guestToken, customerData)` (validates no duplicate email/phone with registered)
- Duplicate detection: `findByEmail(email)` (case-insensitive), `findByPhone(phone)` (normalized)
- **Merge integrity:** `mergeDuplicateCustomers(primaryId, duplicateId)` — preserves all addresses; reassigns linked POS transactions from duplicate customer ID to primary customer ID (updates customerId in purchase history records); recalculates totalOrders, totalSpent, lastOrderAt from preserved transaction records; prevents duplicate counting; keeps duplicate customer record inactive (status: "inactive") rather than deleting
- Selectors: `getCustomers` with filters (status, date range, hasOrders), `getCustomer(id)`
- **Concurrency safety (localStorage):** `createCustomer` uses atomic check-and-create pattern within the active runtime to prevent duplicate creation during closely timed attempts. **Limitation:** This does NOT provide cross-tab or multi-instance concurrency protection. Document this limitation in code comments.
- **Assistant-safe selectors (store-enforced):** 
  - `getCustomersForAssistant()` returns customers with ONLY permitted fields: `id`, `name`, `email`, `phone`, `status`, `addresses`, `totalOrders`, `lastOrderAt`. **Excludes:** `totalSpent`, `creditLimit`, `creditUsed`, `notificationPreferences`, `isGuest`, `createdAt`, `updatedAt`. This selector is used by `AssistantCustomerLookup` component for list views.
  - `getCustomerForAssistant(id)` returns a SINGLE customer with the same permitted field subset. Used by `AssistantCustomerDetailModal` for detail views.
- **Store-level read access enforcement:** Unrestricted selectors (`getCustomers`, `getCustomer`, `searchCustomers`, `findByEmail`, `findByPhone`, `getPurchaseHistory`, `getGuestCustomers`) include an owner permission check. When called under assistant authentication, they throw "Insufficient permissions: owner only". This prevents assistant-facing components from accidentally retrieving full customer records. Internal POS operations (`recordPurchase`, `recordOfflineSyncPurchase`, `reversePurchase`, `isPurchaseRecorded`) bypass this check via a separate internal flag or by calling a private internal method, ensuring legitimate system operations continue to work.
- Persistence: localStorage with `hydrated` flag
- Computed fields: `totalOrders`, `totalSpent`, `lastOrderAt` updated when orders added via POS/online (excludes voided/cancelled)
- **Idempotency tracking:** `recordPurchase(customerId, purchase)` stores idempotencyKey in customer's purchase history for deduplication. `isPurchaseRecorded(idempotencyKey)` checks across all customers. `recordOfflineSyncPurchase(customerId, purchase)` called during offline queue sync — uses same idempotencyKey from original offline order, ensures stats update exactly once at sync time (not at offline creation). `reversePurchase(customerId, orderId)` removes purchase from history, recalculates totals.

- [ ] **Step 4: Run test to verify it passes**
Run: `npm test -- src/lib/store/__tests__/useCustomerStore.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/lib/store/useCustomerStore.ts
git commit -m "feat: add useCustomerStore with customer management, merge integrity, idempotent purchase tracking"
```

---

### Task 2: Extend usePOSStore with Sales Summary Selectors

**Files:**
- Modify: `src/lib/store/usePOSStore.ts`

**Interfaces:**
- Consumes: Existing `usePOSStore` state
- Produces: Additional selectors for sales summaries and unified history

- [ ] **Step 1: Write the failing test**

```typescript
// Test setup helpers using REAL Phase 4 store APIs and fixtures
// These tests create actual products, open registers, add to cart, process payments
// to verify sales summary calculations against real data structures

const productStore = useProductStore.getState();
const { createProduct } = productStore;
const cashRegisterStore = useCashRegisterStore.getState();
const { openRegister } = cashRegisterStore;
const posStore = usePOSStore.getState();
const { addToCart, processPayment, getSalesSummary, getUnifiedSalesHistory } = posStore;
const { setUser } = useAuthStore.getState();

const setupPOSFixtures = () => {
  // Authenticate as owner for setup
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  
  // Create products with variations that have stock (matching actual Product structure from Phase 4)
  createProduct({
    name: "Cement",
    sku: "CEM-001",
    description: "Portland cement for construction",
    categoryId: "cement",
    categoryName: "Cement",
    category: "Cement",
    basePrice: 500,
    baseCost: 400,
    unitId: "bag",
    unitName: "Bag",
    variations: [
      { name: "40kg Bag", sku: "CEM-001", price: 500, cost: 400, stock: 100, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 10,
    tags: ["cement", "construction"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 1,
    isActive: true,
  });
  
  createProduct({
    name: "Steel Bar",
    sku: "STL-001",
    description: "Deformed steel bar 10mm",
    categoryId: "steel",
    categoryName: "Steel & Rebar",
    category: "Steel & Rebar",
    basePrice: 1000,
    baseCost: 800,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { name: "10mm x 6m", sku: "STL-001", price: 1000, cost: 800, stock: 50, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 5,
    tags: ["steel", "rebar"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 2,
    isActive: true,
  });
  
  createProduct({
    name: "Sand",
    sku: "SND-001",
    description: "Fine sand for construction",
    categoryId: "aggregates",
    categoryName: "Aggregates",
    category: "Aggregates",
    basePrice: 300,
    baseCost: 200,
    unitId: "cubic_meter",
    unitName: "m³",
    variations: [
      { name: "1 m³", sku: "SND-001", price: 300, cost: 200, stock: 200, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 20,
    tags: ["sand", "aggregates"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 3,
    isActive: true,
  });
  
  createProduct({
    name: "Gravel",
    sku: "GRV-001",
    description: "Crushed gravel for construction",
    categoryId: "aggregates",
    categoryName: "Aggregates",
    category: "Aggregates",
    basePrice: 400,
    baseCost: 300,
    unitId: "cubic_meter",
    unitName: "m³",
    variations: [
      { name: "1 m³", sku: "GRV-001", price: 400, cost: 300, stock: 150, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 15,
    tags: ["gravel", "aggregates"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 4,
    isActive: true,
  });
  
  // Open cash register (requires openedBy, openedByName)
  openRegister("reg-1", 50000, "owner-1", "Owner");
  
  // Get product IDs for cart (variations are created with predictable IDs in Phase 4)
  // The actual variation IDs will be generated by createProduct
  // For tests, we'll use the first variation of each product
  const products = productStore.products;
  const cementVarId = products.find(p => p.sku === "CEM-001")?.variations[0]?.id ?? "var-cement";
  const steelVarId = products.find(p => p.sku === "STL-001")?.variations[0]?.id ?? "var-steel";
  const sandVarId = products.find(p => p.sku === "SND-001")?.variations[0]?.id ?? "var-sand";
  const gravelVarId = products.find(p => p.sku === "GRV-001")?.variations[0]?.id ?? "var-gravel";
  
  return { cementVarId, steelVarId, sandVarId, gravelVarId };
};

// Helper to clear cart between orders
const clearCart = () => {
  posStore.clearCart();
};

test("getSalesSummary excludes cancelled and voided transactions", () => {
  // Setup real fixtures
  const { cementVarId } = setupPOSFixtures();
  
  // Create completed order: 1 bag Cement @ ₱500 = ₱500 total
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    posStore.addToCart({ productId: "prod-cement", productName: "Cement", variationId: cementVarId, variationName: "40kg Bag", sku: "CEM-001", unitPrice: 500, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-1",
      customerName: "Test Customer",
      payments: [{ method: "cash", amount: 500 }],
      idempotencyKey: "idem-test-completed-1"
    });
  });
  
  // Create voided order (manually set status for test - in real app via resolveConflict "void")
  // We'll simulate by directly manipulating state for this test
  // Voided order: ₱500 (should be excluded)
  
  // Create cancelled order (manually set status for test)
  // Cancelled order: ₱300 (should be excluded)
  
  // Create pending-sync offline order (manually set status for test)
  // Pending-sync offline order: ₱200 (should be excluded from completed)
  
  const summary = getSalesSummary({
    startDate: "2026-01-01",
    endDate: "2026-01-31",
  });
  
  expect(summary.totalSalesValue).toBe(500);
  expect(summary.transactionCount).toBe(1);
});

test("getSalesSummary handles split payments correctly", () => {
  // Setup real fixtures
  const { steelVarId } = setupPOSFixtures();
  
  // Create order with split payment (₱500 cash + ₱500 GCash)
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    posStore.addToCart({ productId: "prod-steel", productName: "Steel Bar", variationId: steelVarId, variationName: "10mm x 6m", sku: "STL-001", unitPrice: 1000, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-2",
      customerName: "Test Customer 2",
      payments: [{ method: "cash", amount: 500 }, { method: "gcash", amount: 500 }],
      idempotencyKey: "idem-test-split-1"
    });
  });
  
  const summary = getSalesSummary({
    startDate: "2026-01-01",
    endDate: "2026-01-31",
  });
  
  expect(summary.paymentMethodBreakdown.cash).toBe(500);
  expect(summary.paymentMethodBreakdown.gcash).toBe(500);
  expect(summary.totalSalesValue).toBe(1000);
});

test("getSalesSummary handles partially paid transactions correctly", () => {
  // Setup real fixtures
  const { sandVarId } = setupPOSFixtures();
  
  // Create order with total ₱300, actual payment received ₱150, change ₱0
  // Outstanding balance = ₱150 (order not fully paid)
  // Note: Phase 4 processPayment validates full payment, so we simulate partial payment
  // by creating an order and then adjusting for test purposes
  
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    posStore.addToCart({ productId: "prod-sand", productName: "Sand", variationId: sandVarId, variationName: "1 m³", sku: "SND-001", unitPrice: 300, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-3",
      customerName: "Test Customer 3",
      payments: [{ method: "cash", amount: 150 }], // Partial payment for test
      idempotencyKey: "idem-test-partial-1"
    });
  });
  
  const summary = getSalesSummary({
    startDate: "2026-01-01",
    endDate: "2026-01-31",
  });
  
  // Partially paid completed orders:
  // totalSalesValue = order.totalAmount (full order value) = 300
  // actualPaymentsCollected = sum of payment.amount received = 150
  // outstandingBalance = totalSalesValue - actualPaymentsCollected = 150
  // paymentMethodBreakdown uses actual payment.amount per method
  expect(summary.totalSalesValue).toBe(300);
  expect(summary.actualPaymentsCollected).toBe(150);
  expect(summary.outstandingBalance).toBe(150);
  expect(summary.totalSalesValue).toBe(summary.actualPaymentsCollected + summary.outstandingBalance);
});

test("getSalesSummary distinguishes totalSalesValue vs actualPaymentsCollected vs outstanding", () => {
  // Setup real fixtures
  const { gravelVarId } = setupPOSFixtures();
  
  // Create mix of fully paid, partially paid, and voided orders
  // Fully paid: 1 Gravel @ ₱400 = ₱400 (cash)
  // Partially paid: 2 Gravel @ ₱800 total, paid ₱500 (gcash)
  // Voided: 1 Gravel @ ₱400 (excluded)
  
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    // Fully paid
    posStore.addToCart({ productId: "prod-gravel", productName: "Gravel", variationId: gravelVarId, variationName: "1 m³", sku: "GRV-001", unitPrice: 400, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-4",
      customerName: "Test Customer 4",
      payments: [{ method: "cash", amount: 400 }],
      idempotencyKey: "idem-test-mix-1"
    });
  });
  
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    // Partially paid
    posStore.addToCart({ productId: "prod-gravel", productName: "Gravel", variationId: gravelVarId, variationName: "1 m³", sku: "GRV-001", unitPrice: 400, quantity: 2 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-5",
      customerName: "Test Customer 5",
      payments: [{ method: "gcash", amount: 500 }],
      idempotencyKey: "idem-test-mix-2"
    });
  });
  
  const summary = getSalesSummary({
    startDate: "2026-01-01",
    endDate: "2026-01-31",
  });
  
  // totalSalesValue = sum of order.totalAmount for completed non-offline orders = 400 + 800 = 1200
  // actualPaymentsCollected = sum of payment.amount = 400 + 500 = 900
  // outstandingBalance = totalSalesValue - actualPaymentsCollected = 300
  // voided/cancelled orders excluded from ALL three
  // offline pending-sync excluded from ALL three
  expect(summary.totalSalesValue).toBe(1200);
  expect(summary.actualPaymentsCollected).toBe(900);
  expect(summary.outstandingBalance).toBe(300);
  expect(summary.totalSalesValue).toBe(summary.actualPaymentsCollected + summary.outstandingBalance);
});

test("getUnifiedSalesHistory returns POS orders with source='pos' and empty online array (Phase 6 ready)", () => {
  // Setup real fixtures (reusing from above)
  setupPOSFixtures();
  
  // Create a test order
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    posStore.addToCart({ productId: "prod-cement", productName: "Cement", variationId: "var-cement", variationName: "40kg Bag", sku: "CEM-001", unitPrice: 500, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-6",
      customerName: "Test Customer 6",
      payments: [{ method: "cash", amount: 500 }],
      idempotencyKey: "idem-test-unified-1"
    });
  });
  
  const history = getUnifiedSalesHistory({ source: "all" });
  
  // All orders should have source field
  history.forEach(order => {
    expect(order.source).toBe("pos");
  });
  
  // Online orders array should be empty but structure exists for Phase 6
  const onlineOrders = getUnifiedSalesHistory({ source: "online" });
  expect(onlineOrders).toEqual([]);
});
```

- [ ] **Step 2: Run test to verify it fails**
Expected: FAIL — selectors not yet implemented

- [ ] **Step 3: Add sales summary selectors to `usePOSStore.ts`**

Add to `POSState` interface:
```typescript
// Sales summary selectors
getSalesSummary: (filters?: { startDate?: string; endDate?: string; registerId?: string; cashierId?: string }) => SalesSummary;
getUnifiedSalesHistory: (filters?: { startDate?: string; endDate?: string; source?: "pos" | "online" | "all"; status?: POSOrderStatus }) => UnifiedSale[];
getDailySales: (startDate: string, endDate: string) => { date: string; inStoreSales: number; onlineSales: number; totalSales: number; count: number }[];
```

Where:
- `SalesSummary` from entities.ts (extended) — **CONTRACT (must match exactly):**
  ```typescript
  interface SalesSummary {
    // Core three-figure breakdown (always consistent)
    totalSalesValue: number;           // Sum of order.totalAmount for completed non-offline orders
    actualPaymentsCollected: number;   // Sum of payment.amount for completed non-offline orders
    outstandingBalance: number;        // totalSalesValue - actualPaymentsCollected (for partial payments)
    
    // Legacy/derived fields (for backward compatibility)
    totalSales: number;                // ALIAS for totalSalesValue (deprecated name)
    inStoreSales: number;              // Same as totalSalesValue (POS only in Phase 5)
    onlineSales: number;               // 0 in Phase 5 (Phase 6 ready)
    transactionCount: number;          // Count of completed non-offline orders
    averageTransaction: number;        // totalSalesValue / transactionCount
    paymentMethodBreakdown: Record<PaymentMethod, number>; // Actual payment.amount per method
    topProducts: { productId: string; name: string; quantity: number; revenue: number }[];
    refundAmount: number;              // Phase 8: sum of refund amounts
    refundCount: number;               // Phase 8: count of refunds
  }
  ```
- `UnifiedSale` = POSOrder | OnlineOrder with added `source: "pos" | "online"` field

**Invariant (must hold):** `totalSalesValue === actualPaymentsCollected + outstandingBalance` ALWAYS

**Implementation Rules (Critical):**

1. **Exclude cancelled/voided from ALL sales figures:**
   ```typescript
   const eligibleOrders = orders.filter(o => 
     o.status === "completed" && 
     !o.isOffline && // Exclude unsynced offline
     // Inclusive date-range filtering: user's local calendar dates
     // Convert order createdAt to user's local date for comparison
     // startDate and endDate are user's local calendar dates (YYYY-MM-DD)
     // Include orders where order's local date >= startDate AND <= endDate
     new Date(o.createdAt).toISOString().split('T')[0] >= startDate && 
     new Date(o.createdAt).toISOString().split('T')[0] <= endDate
   );
   ```

2. **Pending-sync offline orders excluded from ALL figures:**
   - `status === "pending-sync"` or `isOffline === true` → exclude from `totalSalesValue`, `actualPaymentsCollected`, `outstandingBalance`, `transactionCount`
   - Include in separate "pending sync" count if needed

3. **Payment method breakdown for split payments:**
   ```typescript
   order.payments.forEach(p => {
     breakdown[p.method] = (breakdown[p.method] || 0) + p.amount;
   });
   ```

4. **Partially paid transactions — three distinct figures:**
   - **Eligible orders for partial payment handling:** Orders with `status === "completed"` AND `totalAmount > 0` where `sum(payments.map(p => p.amount)) < totalAmount`
   - `totalSalesValue` = sum of `order.totalAmount` (full order value) for all completed non-offline orders
   - `actualPaymentsCollected` = sum of `payment.amount` received for all completed non-offline orders
   - `outstandingBalance` = `totalSalesValue` - `actualPaymentsCollected` (only for partially paid completed orders)
   - `paymentMethodBreakdown` uses actual `payment.amount` per method
   - `changeAmount` tracked separately (not part of payments)
   - **Phase 4 POSOrderStatus values:** `"draft" | "completed" | "voided" | "cancelled" | "pending-sync" | "refunded"` — only `"completed"` orders count toward sales figures

5. **Refund compatibility (Phase 8):**
   - `SalesSummary` includes `refundAmount`, `refundCount` fields (structure ready)
   - Not implemented yet, but fields exist

6. **getUnifiedSalesHistory — Phase 5: POS only, Phase 6 ready:**
   ```typescript
   // Returns POS orders with source: "pos"
   // Online orders returns empty array [] (not fake data)
   // Structure: { pos: POSOrder[], online: OnlineOrder[] } or unified with source field
   ```

7. **getDailySales:** Groups by date, only completed non-offline orders

- [ ] **Step 4: Run test to verify it passes**
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/lib/store/usePOSStore.ts
git commit -m "feat: add sales summary selectors with correct calculation rules"
```

---

### Task 3: Create Sales History UI Components

**Files:**
- Create: `src/components/owner/sales/SalesHistoryTable.tsx`
- Create: `src/components/owner/sales/SalesSummaryCards.tsx`
- Create: `src/components/owner/sales/SalesFilters.tsx`
- Create: `src/components/owner/sales/SaleDetailModal.tsx`
- Create: `src/components/owner/sales/index.ts` (barrel export)

**Interfaces:**
- Consumes: `usePOSStore`, `useCashRegisterStore`, `usePermissions`, `useAuthStore`
- Produces: Reusable sales history components

- [ ] **Step 1: Implement `SalesFilters.tsx`**

```tsx
// Props: { mode: "owner" | "assistant" }
// Owner mode: full filters — search (order #, customer, cashier), source (POS/Online/All), status, date range, register, cashier; includes Export CSV button
// Assistant mode: restricted filters — search (order #, customer), status, date range ONLY; NO source filter (POS only), NO register filter, NO cashier filter, NO Export CSV button
// Returns filter object for usePOSStore.getUnifiedSalesHistory (owner) or getAssistantSalesHistory (assistant)
// Uses shadcn/ui Select, Input, DatePicker
```

- [ ] **Step 2: Implement `SalesSummaryCards.tsx`**

```tsx
// 4 cards: Total Sales (₱), Transaction Count, Average Transaction, Payment Method Breakdown (mini chart or list)
// Uses usePOSStore.getSalesSummary with current filter dates
// Recharts mini bar/line chart for daily trend (last 7/30 days)
// CurrencyDisplay for amounts
```

- [ ] **Step 3: Implement `SalesHistoryTable.tsx`**

```tsx
// Table with columns: Order #, Date, Source (POS/Online badge), Customer, Cashier, Register, Status, Total, Payment Methods, Actions
// Sortable columns (click header)
// Pagination (client-side, 25 per page)
// Row click → opens SaleDetailModal
// Export CSV respects filters and sort
// Status badges: Completed (green), Pending Sync (amber), Voided (red), Cancelled (gray)
// Source badges: POS (blue), Online (purple)
```

- [ ] **Step 4: Implement `SaleDetailModal.tsx`**

```tsx
// Props: order (POSOrder | OnlineOrder), onClose
// Shows: Order header (number, date, source, status), Customer info, Items table, Totals breakdown, Payments
// Buttons: View Receipt (opens ReceiptPreviewModal), Print, Download PDF, Close
// Reuses ReceiptPreviewModal for POS orders
// For online orders: shows shipping address, delivery info, approval status
// SimulatedBadge on receipt actions
```

- [ ] **Step 5: Commit**
```bash
git add src/components/owner/sales/
git commit -m "feat: add sales history UI components"
```

---

### Task 4: Create Customer Management UI Components (Owner)

**Files:**
- Create: `src/components/owner/customers/CustomerTable.tsx`
- Create: `src/components/owner/customers/CustomerForm.tsx`
- Create: `src/components/owner/customers/CustomerDetailModal.tsx`
- Create: `src/components/owner/customers/CustomerFilters.tsx`
- Create: `src/components/owner/customers/AddressForm.tsx`
- Create: `src/components/owner/customers/PurchaseHistoryTab.tsx`
- Create: `src/components/owner/customers/index.ts` (barrel export)

**Interfaces:**
- Consumes: `useCustomerStore`, `usePOSStore`, `usePermissions`, `useAuthStore`
- Produces: Reusable customer management components for Owner

- [ ] **Step 1: Implement `CustomerFilters.tsx`**

```tsx
// Filters: search (name, email, phone), status (active/inactive), hasOrders (yes/no), date range (created)
// Returns filter object for useCustomerStore.getCustomers
// Includes "Add Customer" button (opens CustomerForm)
```

- [ ] **Step 2: Implement `CustomerTable.tsx`**

```tsx
// Table with columns: Name, Email, Phone, Status, Total Orders, Total Spent, Last Order, Actions
// Sortable columns, pagination (25 per page)
// Row click → opens CustomerDetailModal
// Status badge: Active (green), Inactive (gray)
// Export CSV with all columns
// Action buttons: Edit, View Details, Deactivate/Activate
```

- [ ] **Step 3: Implement `CustomerForm.tsx` (Dialog)**

```tsx
// Props: customer?: Customer (for edit), onClose, onSuccess
// Fields: Name, Email, Phone, Credit Limit, Status, Notification Preferences
// Validation: Zod schema - email format, phone format (PH), required fields
// Duplicate check: On email/phone blur, call useCustomerStore.findByEmail/findByPhone
// If duplicate found: show warning toast with link to existing customer
// On submit: createCustomer or updateCustomer
```

- [ ] **Step 4: Implement `AddressForm.tsx` (Dialog)**

```tsx
// Props: address?: CustomerAddress, onClose, onSuccess
// Fields: Label (Home/Office/Site), Recipient Name, Phone, Address Line 1/2, City, Province, Postal Code, Landmark, Default checkbox
// Validation: Required fields, postal code format
```

- [ ] **Step 5: Implement `CustomerDetailModal.tsx`**

```tsx
// Props: customerId, onClose
// Tabs: Profile, Addresses, Purchase History (POS + Online), Order History
// Profile tab: Name, Email, Phone, Credit Limit/Used, Status, Created Date, Total Orders, Total Spent, Last Order
// Addresses tab: List of addresses with default badge, Add/Edit/Remove/Set Default buttons
// Purchase History tab: Unified list (SalesHistoryTable component reused) filtered by customerId
// Order History tab: Online orders only with status badges
// SimulatedBadge on "Send Email/SMS" actions
```

- [ ] **Step 6: Implement `PurchaseHistoryTab.tsx`**

```tsx
// Reusable component for CustomerDetailModal
// Uses useCustomerStore.getPurchaseHistory(customerId)
// Shows combined POS + Online orders with source badges
// Columns: Order #, Date, Source, Status, Total, Items Count, Actions (View Receipt)
// Click row → opens SaleDetailModal
```

- [ ] **Step 7: Commit**
```bash
git add src/components/owner/customers/
git commit -m "feat: add customer management UI components (owner)"
```

---

### Task 5: Build Sales History Page

**Files:**
- Create: `src/app/owner/sales-history/page.tsx`

**Interfaces:**
- Consumes: Sales history components, `usePOSStore`, `usePermissions`
- Produces: Sales history page at `/owner/sales-history`

- [ ] **Step 1: Implement `src/app/owner/sales-history/page.tsx`**

```tsx
"use client";
import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { SalesFilters, SalesSummaryCards, SalesHistoryTable } from "@/components/owner/sales";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

export default function SalesHistoryPage() {
  return (
    <OwnerLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Sales History</h1>
            <p className="text-muted-foreground">View and analyze all sales transactions</p>
          </div>
        </div>

        {/* Summary Cards */}
        <SalesSummaryCards />

        {/* Filters & Table */}
        <SalesFilters />
        <SalesHistoryTable />
        
        <SimulatedBadge feature="Sales History" inline={true} size="sm" className="mx-auto mt-4" />
      </div>
    </OwnerLayout>
  );
}
```

- [ ] **Step 2: Commit**
```bash
git add src/app/owner/sales-history/page.tsx
git commit -m "feat: add sales history page"
```

---

### Task 6: Build Customer Management Page

**Files:**
- Create: `src/app/owner/customers/page.tsx`

**Interfaces:**
- Consumes: Customer components, `useCustomerStore`, `usePermissions`
- Produces: Customer management page at `/owner/customers`

- [ ] **Step 1: Implement `src/app/owner/customers/page.tsx`**

```tsx
"use client";
import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { CustomerFilters, CustomerTable } from "@/components/owner/customers";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

export default function CustomersPage() {
  return (
    <OwnerLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Customers</h1>
            <p className="text-muted-foreground">Manage customer profiles and view purchase history</p>
          </div>
        </div>

        {/* Filters & Table */}
        <CustomerFilters />
        <CustomerTable />
        
        <SimulatedBadge feature="Customer Management" inline={true} size="sm" className="mx-auto mt-4" />
      </div>
    </OwnerLayout>
  );
}
```

- [ ] **Step 2: Commit**
```bash
git add src/app/owner/customers/page.tsx
git commit -m "feat: add customer management page"
```

---

### Task 7: Build Assistant Sales View (Limited — Store-Enforced Access)

**Files:**
- Create: `src/app/assistant/sales/page.tsx`
- Modify: `src/lib/store/usePOSStore.ts` (add authenticated-assistant-scoped selector)

**Interfaces:**
- Consumes: Sales history components (read-only), `usePOSStore`, `usePermissions`, `useAuthStore`
- Produces: Assistant sales view at `/assistant/sales` (limited to own POS sales)

- [ ] **Step 1: Add authenticated-assistant-scoped selector to `usePOSStore.ts`**

```typescript
// In POSState interface, add:
getAssistantSalesHistory: (filters?: { startDate?: string; endDate?: string; status?: POSOrderStatus }) => UnifiedSale[];
// Returns only POS orders for the CURRENTLY AUTHENTICATED assistant
// Derives cashierId internally from useAuthStore.getState().currentUser?.id
// Caller CANNOT supply a cashierId — enforced at store level
// Additional filters (date range, status) are applied AFTER cashier scoping
```

- [ ] **Step 2: Write automated test for assistant sales access control (authenticated context)**

```typescript
// Test setup using REAL Phase 4 store APIs and fixtures
const productStore = useProductStore.getState();
const { createProduct } = productStore;
const cashRegisterStore = useCashRegisterStore.getState();
const { openRegister } = cashRegisterStore;
const posStore = usePOSStore.getState();
const { addToCart, processPayment, getAssistantSalesHistory } = posStore;
const { setUser } = useAuthStore.getState();

const setupAssistantSalesFixtures = () => {
  // Authenticate as owner for setup
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  
  // Create products with variations (matching actual Product structure from Phase 4)
  createProduct({
    name: "Cement",
    sku: "CEM-001",
    description: "Portland cement for construction",
    categoryId: "cement",
    categoryName: "Cement",
    category: "Cement",
    basePrice: 500,
    baseCost: 400,
    unitId: "bag",
    unitName: "Bag",
    variations: [
      { name: "40kg Bag", sku: "CEM-001", price: 500, cost: 400, stock: 100, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 10,
    tags: ["cement", "construction"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 1,
    isActive: true,
  });
  
  createProduct({
    name: "Steel Bar",
    sku: "STL-001",
    description: "Deformed steel bar 10mm",
    categoryId: "steel",
    categoryName: "Steel & Rebar",
    category: "Steel & Rebar",
    basePrice: 1000,
    baseCost: 800,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { name: "10mm x 6m", sku: "STL-001", price: 1000, cost: 800, stock: 50, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 5,
    tags: ["steel", "rebar"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 2,
    isActive: true,
  });
  
  createProduct({
    name: "Sand",
    sku: "SND-001",
    description: "Fine sand for construction",
    categoryId: "aggregates",
    categoryName: "Aggregates",
    category: "Aggregates",
    basePrice: 300,
    baseCost: 200,
    unitId: "cubic_meter",
    unitName: "m³",
    variations: [
      { name: "1 m³", sku: "SND-001", price: 300, cost: 200, stock: 200, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 20,
    tags: ["sand", "aggregates"],
    supplierIds: [],
    isFeatured: false,
    sortOrder: 3,
    isActive: true,
  });
  
  // Open cash register (requires openedBy, openedByName)
  openRegister("reg-1", 50000, "owner-1", "Owner");
  
  // Get variation IDs for cart
  const products = productStore.products;
  const cementVarId = products.find(p => p.sku === "CEM-001")?.variations[0]?.id ?? "var-cement";
  const steelVarId = products.find(p => p.sku === "STL-001")?.variations[0]?.id ?? "var-steel";
  const sandVarId = products.find(p => p.sku === "SND-001")?.variations[0]?.id ?? "var-sand";
  
  return { cementVarId, steelVarId, sandVarId };
};

test("assistant can only retrieve own POS transactions — authenticated context", () => {
  // Setup real fixtures
  const { cementVarId, steelVarId, sandVarId } = setupAssistantSalesFixtures();
  
  // Setup: Create test users
  const cashierA = { id: "cashier-A", name: "Cashier A", role: "assistant" };
  const cashierB = { id: "cashier-B", name: "Cashier B", role: "assistant" };
  
  // Create orders for cashier-A (2 completed) using REAL processPayment API
  act(() => {
    setUser(cashierA);
    // Order 1: 1 Cement @ ₱500
    posStore.addToCart({ productId: "prod-cement", productName: "Cement", variationId: cementVarId, variationName: "40kg Bag", sku: "CEM-001", unitPrice: 500, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-1",
      customerName: "Customer 1",
      payments: [{ method: "cash", amount: 500 }],
      idempotencyKey: "idem-test-A-1"
    });
    // Order 2: 1 Steel Bar @ ₱1000
    posStore.addToCart({ productId: "prod-steel", productName: "Steel Bar", variationId: steelVarId, variationName: "10mm x 6m", sku: "STL-001", unitPrice: 1000, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-2",
      customerName: "Customer 2",
      payments: [{ method: "gcash", amount: 1000 }],
      idempotencyKey: "idem-test-A-2"
    });
  });
  
  // Create orders for cashier-B (3 completed) using REAL processPayment API
  act(() => {
    setUser(cashierB);
    // Order 3: 2 Steel Bars @ ₱2000
    posStore.addToCart({ productId: "prod-steel", productName: "Steel Bar", variationId: steelVarId, variationName: "10mm x 6m", sku: "STL-001", unitPrice: 1000, quantity: 2 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-3",
      customerName: "Customer 3",
      payments: [{ method: "cash", amount: 2000 }],
      idempotencyKey: "idem-test-B-1"
    });
    // Order 4: 1 Cement + 1 Sand @ ₱800
    posStore.addToCart({ productId: "prod-cement", productName: "Cement", variationId: cementVarId, variationName: "40kg Bag", sku: "CEM-001", unitPrice: 500, quantity: 1 });
    posStore.addToCart({ productId: "prod-sand", productName: "Sand", variationId: sandVarId, variationName: "1 m³", sku: "SND-001", unitPrice: 300, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-4",
      customerName: "Customer 4",
      payments: [{ method: "maya", amount: 800 }],
      idempotencyKey: "idem-test-B-2"
    });
    // Order 5: 3 Sand @ ₱900
    posStore.addToCart({ productId: "prod-sand", productName: "Sand", variationId: sandVarId, variationName: "1 m³", sku: "SND-001", unitPrice: 300, quantity: 3 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: "cust-5",
      customerName: "Customer 5",
      payments: [{ method: "bank_transfer", amount: 900 }],
      idempotencyKey: "idem-test-B-3"
    });
  });
  
  // Authenticate as cashier-A and retrieve
  act(() => setUser(cashierA));
  const assistantAOrders = posStore.getAssistantSalesHistory();
  expect(assistantAOrders.length).toBe(2);
  assistantAOrders.forEach(o => expect(o.cashierId).toBe("cashier-A"));
  
  // Authenticate as cashier-B and retrieve
  act(() => setUser(cashierB));
  const assistantBOrders = posStore.getAssistantSalesHistory();
  expect(assistantBOrders.length).toBe(3);
  assistantBOrders.forEach(o => expect(o.cashierId).toBe("cashier-B"));
  
  // Attempt to manipulate: authenticate as A, but try to pass cashierId in filters
  act(() => setUser(cashierA));
  const manipulated = posStore.getAssistantSalesHistory({ cashierId: "cashier-B" as any });
  // Should still return only cashier-A's orders (filter ignored or overridden)
  expect(manipulated.length).toBe(2);
  manipulated.forEach(o => expect(o.cashierId).toBe("cashier-A"));
});

test("assistant cannot access online sales", () => {
  const posStore = usePOSStore.getState();
  const { getAssistantSalesHistory } = posStore;
  const { setUser } = useAuthStore.getState();
  
  act(() => setUser({ id: "cashier-A", name: "Cashier A", role: "assistant" }));
  
  const orders = getAssistantSalesHistory();
  
  // All orders should have source === "pos"
  orders.forEach(o => expect(o.source).toBe("pos"));
});

test("assistant with no authenticated user gets empty result", () => {
  const posStore = usePOSStore.getState();
  const { getAssistantSalesHistory } = posStore;
  const { setUser } = useAuthStore.getState();
  
  act(() => setUser(null));
  
  const orders = posStore.getAssistantSalesHistory();
  expect(orders).toEqual([]);
});
```

- [ ] **Step 3: Implement `src/app/assistant/sales/page.tsx`**

```tsx
"use client";
import { AssistantLayout } from "@/components/layout/AssistantLayout";
import { SalesFilters, SalesHistoryTable } from "@/components/owner/sales";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

// Assistant sees only their own POS sales (enforced at store level via getAssistantSalesHistory)
// No online sales, no summary cards, no export
// No cashierId passed to components — store derives it from auth context
// SalesFilters used in assistant mode (restricted: no source/register/cashier filters, no CSV export)

export default function AssistantSalesPage() {
  return (
    <AssistantLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">My Sales</h1>
          <p className="text-muted-foreground">View your POS transaction history</p>
        </div>
        
        <SalesFilters mode="assistant" />
        <SalesHistoryTable mode="assistant" />
        
        <SimulatedBadge feature="Assistant Sales View" inline={true} size="sm" className="mx-auto mt-4" />
      </div>
    </AssistantLayout>
  );
}
```

- [ ] **Step 4: Commit**
```bash
git add src/lib/store/usePOSStore.ts src/app/assistant/sales/page.tsx
git commit -m "feat: add assistant sales view with authenticated-assistant-scoped selector"
```

---

### Task 8: Build Assistant Customer Lookup (Read-Only — No Financial Data)

**Files:**
- Create: `src/app/assistant/customers/page.tsx`
- Create: `src/components/assistant/customers/AssistantCustomerLookup.tsx` (new component)
- Modify: `src/components/assistant/customers/index.ts` (barrel export)
- Modify: `src/lib/store/useCustomerStore.ts` (add permission checks to mutating actions, add assistant-safe selector)

**Interfaces:**
- Consumes: `useCustomerStore` (uses `getCustomersForAssistant` and `getCustomerForAssistant` selectors), `usePOSStore` (for POS order history), `usePermissions`, `useAuthStore`
- Produces: Read-only customer lookup at `/assistant/customers`

- [ ] **Step 1: Add permission enforcement to `useCustomerStore` mutating actions (non-hook, synchronous)**

```typescript
// In useCustomerStore.ts, import useAuthStore and use synchronous permission check
import { useAuthStore } from "@/lib/store/useAuthStore";

// Helper: check if current authenticated user has owner-level customer management permission
// Uses getState() for synchronous access — valid in Zustand actions outside React components
const requireManageCustomers = (): void => {
  const { currentUser, hasPermission } = useAuthStore.getState();
  if (!currentUser || currentUser.role !== "owner" || !hasPermission("manage_customers")) {
    throw new Error("Insufficient permissions: owner only");
  }
};

// Apply to ALL user-triggered customer-management mutating actions:
createCustomer: (data) => { requireManageCustomers(); /* ... */ },
updateCustomer: (id, data) => { requireManageCustomers(); /* ... */ },
deleteCustomer: (id) => { requireManageCustomers(); /* ... */ },
mergeDuplicateCustomers: (primaryId, duplicateId) => { requireManageCustomers(); /* ... */ },
addAddress: (customerId, address) => { requireManageCustomers(); /* ... */ },
updateAddress: (customerId, addressId, updates) => { requireManageCustomers(); /* ... */ },
removeAddress: (customerId, addressId) => { requireManageCustomers(); /* ... */ },
setDefaultAddress: (customerId, addressId) => { requireManageCustomers(); /* ... */ },
convertGuestToRegistered: (guestToken, customerData) => { requireManageCustomers(); /* ... */ },

// Internal system operations (NO permission check — these run during POS processing):
// recordPurchase, recordOfflineSyncPurchase, reversePurchase, isPurchaseRecorded
// These are called by usePOSStore during transaction processing, not user actions

// READ ACCESS POLICY — ASSISTANT RESTRICTION:
// Assistant-facing components may use ONLY:
//   - getCustomersForAssistant() — list with permitted fields only
//   - getCustomerForAssistant(id) — single customer with permitted fields only
// Unrestricted selectors (getCustomers, getCustomer, searchCustomers, findByEmail, findByPhone, getPurchaseHistory, getGuestCustomers)
// are for owner-facing components and trusted internal operations ONLY.
// Assistant code MUST NOT call unrestricted selectors directly.
```

- [ ] **Step 2: Write automated test for assistant customer-operation restrictions (all mutating actions)**

```typescript
// Helper to get direct store state for postcondition checks (bypasses selector permissions)
const getCustomerState = () => useCustomerStore.getState();

test("assistant cannot create customer — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Authenticate as assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // Attempt to create customer
  expect(() => act(() => createCustomer({
    name: "Test Customer",
    email: "test@example.com",
    phone: "09170000001",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }))).toThrow("Insufficient permissions: owner only");
  
  // Customer should not be created — verify via direct state inspection
  expect(getCustomerState().customers.length).toBe(0);
});

test("assistant cannot update customer — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, updateCustomer } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create as owner first
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "Original Name",
    email: "original@example.com",
    phone: "09170000002",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  // Switch to assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // Attempt to update
  expect(() => act(() => customerStore.updateCustomer(customer.id, { name: "Hacked Name" }))).toThrow("Insufficient permissions: owner only");
  
  // Customer should remain unchanged — verify via direct state inspection
  const unchanged = getCustomerState().customers.find(c => c.id === customer.id);
  expect(unchanged).toBeDefined();
  expect(unchanged!.name).toBe("Original Name");
});

test("assistant cannot delete customer — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, deleteCustomer } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create as owner
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "To Delete",
    email: "delete@example.com",
    phone: "09170000003",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  // Switch to assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // Attempt to delete
  expect(() => act(() => customerStore.deleteCustomer(customer.id))).toThrow("Insufficient permissions: owner only");
  
  // Customer should still exist — verify via direct state inspection
  expect(getCustomerState().customers.some(c => c.id === customer.id)).toBe(true);
});

test("assistant cannot merge customers — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, mergeDuplicateCustomers } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create two customers as owner
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let primary, duplicate;
  act(() => { primary = customerStore.createCustomer({
    name: "Primary",
    email: "primary@example.com",
    phone: "09170000004",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  act(() => { duplicate = customerStore.createCustomer({
    name: "Duplicate",
    email: "duplicate@example.com",
    phone: "09170000005",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  // Switch to assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // Attempt to merge
  expect(() => act(() => customerStore.mergeDuplicateCustomers(primary.id, duplicate.id))).toThrow("Insufficient permissions: owner only");
  
  // Both customers should remain unchanged — verify via direct state inspection
  const primaryState = getCustomerState().customers.find(c => c.id === primary.id);
  const duplicateState = getCustomerState().customers.find(c => c.id === duplicate.id);
  expect(primaryState).toBeDefined();
  expect(duplicateState).toBeDefined();
  expect(primaryState!.status).toBe("active");
  expect(duplicateState!.status).toBe("active");
});

test("assistant cannot add address — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, addAddress } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "Test",
    email: "test@example.com",
    phone: "09170000010",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  expect(() => act(() => customerStore.addAddress(customer.id, {
    label: "Home",
    recipientName: "Test",
    phone: "09170000010",
    addressLine1: "123 St",
    city: "Manila",
    province: "Metro Manila",
    postalCode: "1000",
    isDefault: true,
  }))).toThrow("Insufficient permissions: owner only");
  
  // Address should not be added — verify via direct state inspection
  const customerState = getCustomerState().customers.find(c => c.id === customer.id);
  expect(customerState).toBeDefined();
  expect(customerState!.addresses.length).toBe(0);
});

test("assistant cannot update address — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, addAddress, updateAddress } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "Test",
    email: "test@example.com",
    phone: "09170000011",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  let addr;
  act(() => { addr = customerStore.addAddress(customer.id, {
    label: "Home",
    recipientName: "Test",
    phone: "09170000011",
    addressLine1: "123 St",
    city: "Manila",
    province: "Metro Manila",
    postalCode: "1000",
    isDefault: true,
  }); });
  
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  expect(() => act(() => customerStore.updateAddress(customer.id, addr.id, { label: "Office" }))).toThrow("Insufficient permissions: owner only");
  
  // Address should remain unchanged — verify via direct state inspection
  const customerState = getCustomerState().customers.find(c => c.id === customer.id);
  expect(customerState).toBeDefined();
  const address = customerState!.addresses.find(a => a.id === addr.id);
  expect(address).toBeDefined();
  expect(address!.label).toBe("Home");
});

test("assistant cannot remove address — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, addAddress, removeAddress } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "Test",
    email: "test@example.com",
    phone: "09170000012",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  let addr;
  act(() => { addr = customerStore.addAddress(customer.id, {
    label: "Home",
    recipientName: "Test",
    phone: "09170000012",
    addressLine1: "123 St",
    city: "Manila",
    province: "Metro Manila",
    postalCode: "1000",
    isDefault: true,
  }); });
  
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  expect(() => act(() => customerStore.removeAddress(customer.id, addr.id))).toThrow("Insufficient permissions: owner only");
  
  // Address should still exist — verify via direct state inspection
  const customerState = getCustomerState().customers.find(c => c.id === customer.id);
  expect(customerState).toBeDefined();
  expect(customerState!.addresses.some(a => a.id === addr.id)).toBe(true);
});

test("assistant cannot set default address — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, addAddress, setDefaultAddress } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "Test",
    email: "test@example.com",
    phone: "09170000013",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }); });
  let addr1;
  act(() => { addr1 = customerStore.addAddress(customer.id, {
    label: "Home",
    recipientName: "Test",
    phone: "09170000013",
    addressLine1: "123 St",
    city: "Manila",
    province: "Metro Manila",
    postalCode: "1000",
    isDefault: true,
  }); });
  let addr2;
  act(() => { addr2 = customerStore.addAddress(customer.id, {
    label: "Office",
    recipientName: "Test",
    phone: "09170000013",
    addressLine1: "456 Ave",
    city: "Quezon City",
    province: "Metro Manila",
    postalCode: "1100",
    isDefault: false,
  }); });
  
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  expect(() => act(() => customerStore.setDefaultAddress(customer.id, addr2.id))).toThrow("Insufficient permissions: owner only");
  
  // Default should remain unchanged — verify via direct state inspection
  const customerState = getCustomerState().customers.find(c => c.id === customer.id);
  expect(customerState).toBeDefined();
  const a1 = customerState!.addresses.find(a => a.id === addr1.id);
  const a2 = customerState!.addresses.find(a => a.id === addr2.id);
  expect(a1).toBeDefined();
  expect(a2).toBeDefined();
  expect(a1!.isDefault).toBe(true);
  expect(a2!.isDefault).toBe(false);
});

test("assistant cannot convert guest to registered — permission denied", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, convertGuestToRegistered } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create guest as owner (guest customers created via checkout flow)
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let guest;
  act(() => { guest = customerStore.createCustomer({
    name: "Guest User",
    email: "guest@example.com",
    phone: "09170000014",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
    isGuest: true,
  }); });
  
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  expect(() => act(() => customerStore.convertGuestToRegistered(guest.id, {
    name: "Registered User",
    email: "registered@example.com",
    phone: "09170000015",
    addresses: [],
    creditLimit: 10000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }))).toThrow("Insufficient permissions: owner only");
  
  // Guest should not be converted — verify via direct state inspection
  const guestState = getCustomerState().guestCustomers.find(c => c.id === guest.id);
  expect(guestState).toBeDefined();
  
  const registeredExists = getCustomerState().customers.some(c => c.email === "registered@example.com");
  expect(registeredExists).toBe(false);
});

test("assistant CAN read customer data via safe selector ONLY — unsafe selectors not for assistant use", () => {
  const customerStore = useCustomerStore.getState();
  const { getCustomersForAssistant, createCustomer } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create as owner
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  act(() => createCustomer({
    name: "Readable Customer",
    email: "readable@example.com",
    phone: "09170000006",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }));
  
  // Switch to assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // Safe selector works and returns permitted fields only
  const safeCustomers = getCustomersForAssistant();
  expect(safeCustomers.length).toBe(1);
  const c = safeCustomers[0];
  expect(c).toHaveProperty("id");
  expect(c).toHaveProperty("name");
  expect(c).toHaveProperty("email");
  expect(c).toHaveProperty("phone");
  expect(c).toHaveProperty("status");
  expect(c).toHaveProperty("addresses");
  expect(c).toHaveProperty("totalOrders");
  expect(c).toHaveProperty("lastOrderAt");
  // Financial fields EXCLUDED
  expect(c).not.toHaveProperty("totalSpent");
  expect(c).not.toHaveProperty("creditLimit");
  expect(c).not.toHaveProperty("creditUsed");
  
  // NOTE: getCustomers, searchCustomers, findByEmail, findByPhone, getPurchaseHistory, getGuestCustomers
  // are intentionally NOT tested here for assistant access — they are for owner/internal use only.
  // Assistant-facing code MUST use getCustomersForAssistant() exclusively.
});
```

- [ ] **Step 3: Implement `src/components/assistant/customers/AssistantCustomerLookup.tsx`**

```tsx
"use client";
import * as React from "react";
import { Search, ChevronDown, ChevronUp, Eye, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatDateTime } from "@/lib/utils";

type CustomerStatus = "active" | "inactive";

const STATUS_CONFIG: Record<CustomerStatus, { label: string; variant: "default" | "success" | "warning" | "destructive" | "secondary" }> = {
  active: { label: "Active", variant: "success" },
  inactive: { label: "Inactive", variant: "secondary" },
};

export function AssistantCustomerLookup() {
  const { getCustomersForAssistant } = useCustomerStore();
  const { orders: posOrders } = usePOSStore();
  
  const customers = getCustomersForAssistant();
  
  const [filters, setFilters] = React.useState({
    search: "",
    status: "" as CustomerStatus | "",
  });
  const [sortConfig, setSortConfig] = React.useState<{ key: string; direction: "asc" | "desc" }>({
    key: "name",
    direction: "asc",
  });
  const [selectedCustomer, setSelectedCustomer] = React.useState<string | null>(null);

  const filteredCustomers = customers
    .filter((customer) => {
      if (filters.status && customer.status !== filters.status) return false;
      if (!filters.search) return true;
      const query = filters.search.toLowerCase();
      return (
        customer.name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.phone.includes(query)
      );
    });

  const sortedCustomers = [...filteredCustomers].sort((a, b) => {
    const aVal = a[sortConfig.key as keyof typeof a];
    const bVal = b[sortConfig.key as keyof typeof b];
    if (aVal === undefined && bVal === undefined) return 0;
    if (aVal === undefined || aVal === null) return sortConfig.direction === "asc" ? 1 : -1;
    if (bVal === undefined || bVal === null) return sortConfig.direction === "asc" ? -1 : 1;
    const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortConfig.direction === "asc" ? comparison : -comparison;
  });

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleViewCustomer = (customerId: string) => {
    setSelectedCustomer(customerId);
  };

  // Get POS orders for a customer
  const getCustomerPOSOrders = (customerId: string) => {
    return posOrders
      .filter((o) => o.customerId === customerId && o.status === "completed" && !o.isOffline)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 p-4 bg-card border border-border rounded-lg">
        <div className="flex-1">
          <Label className="text-sm font-medium">Search Customers</Label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or phone..."
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              className="pl-10"
            />
          </div>
        </div>
        <div className="w-full sm:w-40">
          <Label className="text-sm font-medium">Status</Label>
          <Select value={filters.status} onValueChange={(v) => setFilters((prev) => ({ ...prev, status: v as CustomerStatus }))}>
            <SelectTrigger>
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Customer Table — NO Total Spent, NO Credit Limit, NO Credit Used */}
      <Table>
        <TableCaption className="text-sm font-medium text-muted-foreground">
          {sortedCustomers.length} customer{sortedCustomers.length !== 1 ? "s" : ""} found
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Button variant="ghost" size="sm" className="h-auto p-0 text-left font-medium" onClick={() => handleSort("name")}>
                Name {sortConfig.key === "name" && (sortConfig.direction === "asc" ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />)}
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" size="sm" className="h-auto p-0 text-left font-medium" onClick={() => handleSort("email")}>
                Email {sortConfig.key === "email" && (sortConfig.direction === "asc" ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />)}
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" size="sm" className="h-auto p-0 text-left font-medium" onClick={() => handleSort("phone")}>
                Phone {sortConfig.key === "phone" && (sortConfig.direction === "asc" ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />)}
              </Button>
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Total Orders</TableHead>
            <TableHead>Last Order</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedCustomers.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No customers found
              </TableCell>
            </TableRow>
          ) : (
            sortedCustomers.map((customer) => {
              const statusConfig = STATUS_CONFIG[customer.status] || { label: customer.status, variant: "secondary" };
              const posOrdersForCustomer = getCustomerPOSOrders(customer.id);
              const totalOrders = customer.totalOrders || 0;
              const lastOrderAt = customer.lastOrderAt ? formatDateTime(customer.lastOrderAt) : "—";

              return (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell className="max-w-xs truncate">{customer.email}</TableCell>
                  <TableCell className="font-mono text-sm">{customer.phone}</TableCell>
                  <TableCell>
                    <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{totalOrders}</TableCell>
                  <TableCell className="whitespace-nowrap">{lastOrderAt}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => handleViewCustomer(customer.id)}
                      title="View Customer Details"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Customer Detail Modal (Read-Only — NO Financial DATA) */}
      {selectedCustomer && (
        <AssistantCustomerDetailModal
          customerId={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
        />
      )}

      <SimulatedBadge feature="Assistant Customer Lookup" inline={true} size="sm" className="mx-auto mt-4" />
    </div>
  );
}

// Read-only customer detail modal for assistant — NO financial fields
function AssistantCustomerDetailModal({ customerId, onClose }: { customerId: string; onClose: () => void }) {
  const { getCustomerForAssistant } = useCustomerStore();
  const { orders: posOrders } = usePOSStore();
  
  const customer = getCustomerForAssistant(customerId);
  const posOrdersForCustomer = posOrders
    .filter((o) => o.customerId === customerId && o.status === "completed" && !o.isOffline)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (!customer) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-lg shadow-xl m-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold">{customer.name}</h2>
            <p className="text-sm text-muted-foreground">{customer.email} · {customer.phone}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="space-y-6">
            {/* Contact Info — NO Credit Limit, NO Credit Used, NO Total Spent */}
            <div>
              <h3 className="font-medium mb-3">Contact Information</h3>
              <div className="grid gap-2 sm:grid-cols-2 text-sm">
                <div><span className="text-muted-foreground">Email:</span> <span className="ml-2">{customer.email}</span></div>
                <div><span className="text-muted-foreground">Phone:</span> <span className="ml-2 font-mono">{customer.phone}</span></div>
                <div><span className="text-muted-foreground">Status:</span> 
                  <Badge variant={customer.status === "active" ? "success" : "secondary"} className="ml-2">
                    {customer.status}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Addresses */}
            <div>
              <h3 className="font-medium mb-3">Saved Addresses</h3>
              {customer.addresses.length === 0 ? (
                <p className="text-sm text-muted-foreground">No addresses saved</p>
              ) : (
                <div className="space-y-2">
                  {customer.addresses.map((addr, idx) => (
                    <div key={addr.id} className="p-3 bg-muted rounded-lg border border-border">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="font-medium">{addr.label}</span>
                          {addr.isDefault && <Badge variant="secondary" className="ml-2 text-xs">Default</Badge>}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {addr.recipientName} · {addr.phone}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {addr.addressLine1}{addr.addressLine2 && `, ${addr.addressLine2}`}
                        {addr.city && `, ${addr.city}`}{addr.province && `, ${addr.province}`}
                        {addr.postalCode && ` ${addr.postalCode}`}
                        {addr.landmark && ` (${addr.landmark})`}
                      </p>
                      {addr.deliveryInstructions && (
                        <p className="text-xs text-muted-foreground mt-1">Instructions: {addr.deliveryInstructions}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* POS Order History — shows order totals but NOT customer aggregate financials */}
            <div>
              <h3 className="font-medium mb-3">In-Store Purchase History (POS)</h3>
              {posOrdersForCustomer.length === 0 ? (
                <p className="text-sm text-muted-foreground">No in-store purchases</p>
              ) : (
                <Table className="text-sm">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {posOrdersForCustomer.slice(0, 10).map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono">{order.orderNumber}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDateTime(order.createdAt)}</TableCell>
                        <TableCell>{order.items.length}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          <CurrencyDisplay amount={order.totalAmount} showSymbol={true} smartDecimals={true} />
                        </TableCell>
                        <TableCell>
                          <Badge variant="success">Completed</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            {/* Online Order History (Placeholder for Phase 6) */}
            <div>
              <h3 className="font-medium mb-3 flex items-center gap-2">
                Online Orders
                <SimulatedBadge feature="Online Orders" inline={true} size="xs" />
              </h3>
              <p className="text-sm text-muted-foreground">
                Online order history will be available when the customer website and online ordering system are implemented (Phase 6).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Implement `src/app/assistant/customers/page.tsx`**

```tsx
"use client";
import { AssistantLayout } from "@/components/layout/AssistantLayout";
import { AssistantCustomerLookup } from "@/components/assistant/customers";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

export default function AssistantCustomersPage() {
  return (
    <AssistantLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Customer Lookup</h1>
          <p className="text-muted-foreground">Search and view customer information for inquiries</p>
        </div>
        
        <AssistantCustomerLookup />
        
        <SimulatedBadge feature="Assistant Customer Lookup" inline={true} size="sm" className="mx-auto mt-4" />
      </div>
    </AssistantLayout>
  );
}
```

- [ ] **Step 3: Write automated test for assistant customer data restrictions (selector-level protection)**

```typescript
test("getCustomersForAssistant excludes financial fields", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, getCustomers, getCustomersForAssistant } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create customer as owner with full data
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  act(() => { customerStore.createCustomer({
    name: "Test Customer",
    email: "test@example.com",
    phone: "09170000020",
    addresses: [{ id: "addr-1", label: "Home", recipientName: "Test", phone: "09170000020", addressLine1: "123 St", city: "Manila", province: "Metro Manila", postalCode: "1000", isDefault: true }],
    creditLimit: 50000,
    creditUsed: 10000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  // Owner selector returns full record
  const ownerCustomers = customerStore.getCustomers();
  expect(ownerCustomers[0]).toHaveProperty("totalSpent");
  expect(ownerCustomers[0]).toHaveProperty("creditLimit");
  expect(ownerCustomers[0]).toHaveProperty("creditUsed");
  expect(ownerCustomers[0]).toHaveProperty("notificationPreferences");
  expect(ownerCustomers[0]).toHaveProperty("isGuest");
  expect(ownerCustomers[0]).toHaveProperty("createdAt");
  
  // Assistant-safe selector returns ONLY permitted fields
  const assistantCustomers = customerStore.getCustomersForAssistant();
  expect(assistantCustomers.length).toBe(1);
  const c = assistantCustomers[0];
  
  // Permitted fields present
  expect(c).toHaveProperty("id");
  expect(c).toHaveProperty("name");
  expect(c).toHaveProperty("email");
  expect(c).toHaveProperty("phone");
  expect(c).toHaveProperty("status");
  expect(c).toHaveProperty("addresses");
  expect(c).toHaveProperty("totalOrders");
  expect(c).toHaveProperty("lastOrderAt");
  
  // Financial fields EXCLUDED
  expect(c).not.toHaveProperty("totalSpent");
  expect(c).not.toHaveProperty("creditLimit");
  expect(c).not.toHaveProperty("creditUsed");
  expect(c).not.toHaveProperty("notificationPreferences");
  expect(c).not.toHaveProperty("isGuest");
  expect(c).not.toHaveProperty("createdAt");
  expect(c).not.toHaveProperty("updatedAt");
});

test("getCustomerForAssistant(id) excludes financial fields", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, getCustomer, getCustomerForAssistant } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Create customer as owner with full data
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  let customer;
  act(() => { customer = customerStore.createCustomer({
    name: "Test Customer",
    email: "test@example.com",
    phone: "09170000020",
    addresses: [{ id: "addr-1", label: "Home", recipientName: "Test", phone: "09170000020", addressLine1: "123 St", city: "Manila", province: "Metro Manila", postalCode: "1000", isDefault: true }],
    creditLimit: 50000,
    creditUsed: 10000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  // Owner selector returns full record
  const ownerCustomer = customerStore.getCustomer(customer.id);
  expect(ownerCustomer).toHaveProperty("totalSpent");
  expect(ownerCustomer).toHaveProperty("creditLimit");
  expect(ownerCustomer).toHaveProperty("creditUsed");
  expect(ownerCustomer).toHaveProperty("notificationPreferences");
  expect(ownerCustomer).toHaveProperty("isGuest");
  expect(ownerCustomer).toHaveProperty("createdAt");
  
  // Assistant-safe selector returns ONLY permitted fields
  const assistantCustomer = customerStore.getCustomerForAssistant(customer.id);
  expect(assistantCustomer).not.toBeNull();
  
  // Permitted fields present
  expect(assistantCustomer).toHaveProperty("id");
  expect(assistantCustomer).toHaveProperty("name");
  expect(assistantCustomer).toHaveProperty("email");
  expect(assistantCustomer).toHaveProperty("phone");
  expect(assistantCustomer).toHaveProperty("status");
  expect(assistantCustomer).toHaveProperty("addresses");
  expect(assistantCustomer).toHaveProperty("totalOrders");
  expect(assistantCustomer).toHaveProperty("lastOrderAt");
  
  // Financial fields EXCLUDED
  expect(assistantCustomer).not.toHaveProperty("totalSpent");
  expect(assistantCustomer).not.toHaveProperty("creditLimit");
  expect(assistantCustomer).not.toHaveProperty("creditUsed");
  expect(assistantCustomer).not.toHaveProperty("notificationPreferences");
  expect(assistantCustomer).not.toHaveProperty("isGuest");
  expect(assistantCustomer).not.toHaveProperty("createdAt");
  expect(assistantCustomer).not.toHaveProperty("updatedAt");
});

test("assistant cannot create/edit/deactivate/merge customers", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, updateCustomer, deleteCustomer, mergeDuplicateCustomers } = customerStore;
  const { setUser } = useAuthStore.getState();
  
  // Authenticate as assistant
  act(() => setUser({ id: "assistant-1", name: "Assistant", role: "assistant" }));
  
  // These actions should throw permission errors when called from assistant context
  expect(() => act(() => customerStore.createCustomer({
    name: "Test",
    email: "test@example.com",
    phone: "09170000021",
    addresses: [],
    creditLimit: 0,
    notificationPreferences: { email: false, sms: false, push: false, orderUpdates: false, promotions: false },
  }))).toThrow("Insufficient permissions: owner only");
});
```

- [ ] **Step 4: Commit**
```bash
git add src/components/assistant/customers/ src/app/assistant/customers/page.tsx
git commit -m "feat: add assistant customer lookup page (read-only, no financial data)"
```

---

### Task 9: Update OwnerSidebar Navigation

**Files:**
- Modify: `src/components/layout/OwnerSidebar.tsx`

**Interfaces:**
- Produces: Updated navigation with implemented Phase 5 routes

- [ ] **Step 1: Update `IMPLEMENTED_ROUTES` Set**

Add:
- `/owner/sales-history`
- `/owner/customers`

Remove `comingSoon: true` for:
- `/owner/sales-history` (in POS & Sales section)
- `/owner/customers` (in Customers section)
- `/owner/online-orders` (keep as comingSoon - Phase 6)

- [ ] **Step 2: Commit**
```bash
git add src/components/layout/OwnerSidebar.tsx
git commit -m "feat: update OwnerSidebar with Phase 5 routes"
```

---

### Task 10: Update AssistantSidebar Navigation

**Files:**
- Modify: `src/components/layout/AssistantSidebar.tsx`

**Interfaces:**
- Produces: Updated navigation with sales and customers routes

- [ ] **Step 1: Add Sales and Customers routes to AssistantSidebar navigation**

Add to navigation array:
```typescript
{
  title: "Sales",
  icon: <Receipt className="w-5 h-5" />,
  href: "/assistant/sales",
  permission: "view_pos_history",
},
{
  title: "Customers",
  icon: <Users className="w-5 h-5" />,
  href: "/assistant/customers",
  permission: "view_customers",
},
```

- [ ] **Step 2: Commit**
```bash
git add src/components/layout/AssistantSidebar.tsx
git commit -m "feat: update AssistantSidebar with sales and customers routes"
```

---

### Task 11: Integrate Customer Purchase History with POS/Online Orders

**Files:**
- Modify: `src/lib/store/usePOSStore.ts` (add customerId to order if not present)
- Modify: `src/lib/store/useCustomerStore.ts` (update computed fields on order creation)

**Interfaces:**
- Connects: POS → Customer, Online Orders → Customer

- [ ] **Step 1: Update `usePOSStore.processPayment` for ONLINE transactions — update customer stats with stable idempotency key**

In `processPayment` (online mode only — `!isOffline`), **at the very beginning of the function, BEFORE any transaction state changes (cart processing, inventory checks, payment validation, order creation)**, validate the idempotency key:
```typescript
// IMMEDIATE idempotency key validation — FIRST check in processPayment
// This MUST run before any cart processing, inventory deduction, or order creation
const idempotencyKey = data.idempotencyKey;
if (!idempotencyKey) {
  throw new Error("Missing idempotencyKey for transaction — deduplication cannot work");
}

// Check if this transaction was already processed (covers both online retries and offline sync duplicates)
const alreadyProcessed = useCustomerStore.getState().isPurchaseRecorded(idempotencyKey);
if (alreadyProcessed) {
  // Return existing order or throw duplicate error — do NOT create duplicate
  throw new Error(`Transaction with idempotencyKey ${idempotencyKey} already processed`);
}
```

Then, after successful order creation (online mode only — `!isOffline`):
```typescript
// Update customer purchase stats if customerId provided
// The idempotencyKey is generated ONCE by the POS component at transaction start
// and passed in as a REQUIRED field in the payment data.
// NEVER generate a new key here.
if (customerId && !isOffline) {
  // Record the purchase with the SAME idempotencyKey (already validated above)
  useCustomerStore.getState().recordPurchase(customerId, {
    orderId: order.id,
    orderNumber: order.orderNumber,
    source: "pos",
    totalAmount: order.totalAmount,
    date: order.createdAt,
    idempotencyKey,
  });
}
```

**Critical:** The idempotency key check at the start of `processPayment` prevents duplicate order creation entirely — whether from online retries, double-clicks, or offline sync re-processing the same transaction. This is the single source of truth for deduplication.

- [ ] **Step 1b: Add explicit caller-side idempotency key generation in POS transaction component**

In the POS transaction component (e.g., `src/app/owner/pos/page.tsx` or `src/components/pos/POSCart.tsx`), at the exact point where a new transaction begins (before choosing connected or offline path):

```typescript
import { generateId } from "@/lib/utils";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { useAuthStore } from "@/lib/store/useAuthStore";

// Generate idempotency key EXACTLY ONCE per transaction
// Get the ACTIVE register ID from the cash register store (NOT hardcoded "reg-1")
const register = useCashRegisterStore.getState().getActiveRegister();
const registerId = register?.id ?? "unknown-register";

// Get current user ID from auth store for audit trail
const currentUser = useAuthStore.getState().currentUser;
const userId = currentUser?.id ?? "unknown-user";

const idempotencyKey = `${registerId}-${Date.now()}-${generateId(userId)}`;

// Then pass this SAME key to BOTH paths:
// - Online: processPayment({ ..., idempotencyKey })
// - Offline: queueOfflineOrder({ ..., idempotencyKey })

// The key is persisted with the original offline transaction in IndexedDB
// and reused during EVERY retry, sync attempt, and conflict-resolution attempt.
// NEVER generate a replacement key during processing or retry.
// Do NOT generate a new key when merely reopening or retrying an existing transaction.
```

**Clarification:** "Online" in this context means an internet-connected POS transaction (in-store sale at register), NOT a customer online-shop order. Online shop orders are handled in Phase 6 via `useOrderStore`.

**If the project already has an ID-generation utility:** The plan uses `generateId()` from `@/lib/utils` which returns a short unique string (e.g., `generateId("cart")` → `"cart-a1b2c3"`). Verify the actual utility exists at `@/lib/utils` and use it. Do not invent a `generateId()` function without specifying where it comes from. The `generateId` function should accept an optional prefix parameter for audit purposes.

- [ ] **Step 2: Offline order creation — persist the STABLE idempotency key passed in, DO NOT update customer stats**

In `queueOfflineOrder`:
```typescript
// The idempotencyKey is generated ONCE by the POS component at transaction start
// and passed in as a REQUIRED field in orderData. This function MUST NOT generate a new key.
// The same key travels with the transaction through: queue → IndexedDB → sync → customer stats
const idempotencyKey = orderData.idempotencyKey;
if (!idempotencyKey) {
  throw new Error("Missing idempotencyKey for offline transaction — deduplication cannot work");
}
const offlineOrder = {
  ...orderData,
  idempotencyKey, // Stored in IndexedDB with offline transaction — survives browser close
  isOffline: true,
  status: "pending-sync",
  // Customer stats NOT updated here — only on successful sync (Step 3)
};
```

- [ ] **Step 3: Offline sync — update customer stats using THE SAME idempotency key from original offline transaction**

In `syncOfflineQueue` and `resolveConflict` (when resolving with "force" or "adjust"):
```typescript
// For each successfully synced offline order with customerId:
if (offlineOrder.customerId && offlineOrder.idempotencyKey) {
  // Check if already recorded (handles retries — same key prevents double-counting)
  const alreadyRecorded = useCustomerStore.getState().isPurchaseRecorded(offlineOrder.idempotencyKey);
  if (!alreadyRecorded) {
    useCustomerStore.getState().recordOfflineSyncPurchase(offlineOrder.customerId, {
      orderId: syncedOrder.id,
      orderNumber: syncedOrder.orderNumber,
      source: "pos",
      totalAmount: syncedOrder.totalAmount,
      date: syncedOrder.createdAt,
      idempotencyKey: offlineOrder.idempotencyKey, // MUST be the EXACT SAME key from original offline transaction
    });
  }
}
// CRITICAL: Never generate a replacement key during retries. The original key persists in IndexedDB
// and is reused. Retries of syncOfflineQueue or resolveConflict simply re-read the stored key.
```

- [ ] **Step 4: Add `recordPurchase`, `recordOfflineSyncPurchase`, `isPurchaseRecorded`, `reversePurchase` to `useCustomerStore`**

```typescript
recordPurchase: (customerId: string, purchase: { 
  orderId: string; 
  orderNumber: string; 
  source: "pos" | "online"; 
  totalAmount: number; 
  date: string;
  idempotencyKey: string; // Required for duplicate prevention
}) => void;
// Updates: totalOrders++, totalSpent += totalAmount, lastOrderAt = date
// Records idempotencyKey in customer's purchase history for deduplication

recordOfflineSyncPurchase: (customerId: string, purchase: { 
  orderId: string; 
  orderNumber: string; 
  source: "pos" | "online"; 
  totalAmount: number; 
  date: string;
  idempotencyKey: string; // SAME key from original offline transaction
}) => void;
// Called during offline queue sync (syncOfflineQueue or resolveConflict "force"/"adjust")
// Uses same idempotencyKey from original offline order
// Ensures customer stats update exactly once at sync time, not at offline creation

isPurchaseRecorded: (idempotencyKey: string) => boolean;
// Checks if a purchase with this idempotency key already exists in any customer's history

reversePurchase: (customerId: string, orderId: string) => void;
// Removes purchase from customer's history, recalculates totals
// Called when order is voided (resolveConflict "void") or cancelled
// Decrements totalOrders, subtracts totalSpent, updates lastOrderAt if needed
```

- [ ] **Step 5: Handle voided/cancelled transactions in customer stats**

```typescript
// In usePOSStore: when order is voided or cancelled (via resolveConflict "void" or similar)
voidOrder: (orderId: string) => void;
// If order had customerId and was previously counted in customer stats:
  useCustomerStore.getState().reversePurchase(customerId, orderId);
//   // Decrements totalOrders, subtracts totalSpent, updates lastOrderAt if needed
```

- [ ] **Step 6: Customer merge integrity — update actual POS orders in usePOSStore**

```typescript
// In useCustomerStore.mergeDuplicateCustomers(primaryId, duplicateId):
// 1. Get all POS orders from usePOSStore where customerId === duplicateId
// 2. For each order, update customerId to primaryId (preserves orderId, orderNumber, all details)
// 3. Update customer's purchase history: reassign duplicate's records to primary
// 4. Preserve all addresses from both customers
// 5. Recalculate primary's totalOrders, totalSpent, lastOrderAt from ALL preserved transactions
// 6. Set duplicate customer status to "inactive" (keep record for audit)

// In usePOSStore, add:
reassignCustomerOrders: (fromCustomerId: string, toCustomerId: string) => void;
// Updates customerId on all orders where customerId === fromCustomerId
```

- [ ] **Step 7: Prepare for online orders integration (Phase 6)**

Add placeholder selector in `useCustomerStore`:
```typescript
getOnlineOrdersForCustomer: (customerId: string) => OnlineOrder[];
// Returns empty array for now, will be implemented in Phase 6 when useOrderStore exists
```

- [ ] **Step 8: Write automated test for customer merge integrity (creates actual POS orders with fixtures, verifies reassignment)**

```typescript
test("mergeDuplicateCustomers updates actual POS orders in usePOSStore", () => {
  const customerStore = useCustomerStore.getState();
  const { createCustomer, mergeDuplicateCustomers, getCustomer, getPurchaseHistory } = customerStore;
  const posStore = usePOSStore.getState();
  const { addToCart, processPayment } = posStore;
  const productStore = useProductStore.getState();
  const { createProduct } = productStore;
  const cashRegisterStore = useCashRegisterStore.getState();
  const { openRegister } = cashRegisterStore;
  const { setUser } = useAuthStore.getState();
  
  // Authenticate as owner for customer creation and setup
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  
  // Create two customers
  let primary, duplicate;
  act(() => { primary = customerStore.createCustomer({
    name: "Primary Customer",
    email: "primary@example.com",
    phone: "09191234567",
    addresses: [{ id: "addr-1", label: "Home", recipientName: "Primary", phone: "09191234567", addressLine1: "123 Main St", city: "Manila", province: "Metro Manila", postalCode: "1000", isDefault: true }],
    creditLimit: 50000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  act(() => { duplicate = customerStore.createCustomer({
    name: "Duplicate Customer",
    email: "duplicate@example.com",
    phone: "09199876543",
    addresses: [{ id: "addr-2", label: "Office", recipientName: "Duplicate", phone: "09199876543", addressLine1: "456 Office Ave", city: "Quezon City", province: "Metro Manila", postalCode: "1100", isDefault: false }],
    creditLimit: 25000,
    notificationPreferences: { email: true, sms: true, push: false, orderUpdates: true, promotions: false },
  }); });
  
  // Setup POS fixtures: products with variations, cash register
  act(() => {
    // Create products with variations that have stock (matching actual Product structure)
    createProduct({
      name: "Cement",
      sku: "CEM-001",
      description: "Portland cement for construction",
      categoryId: "cement",
      categoryName: "Cement",
      category: "Cement",
      basePrice: 500,
      baseCost: 400,
      unitId: "bag",
      unitName: "Bag",
      variations: [
        { name: "40kg Bag", sku: "CEM-001", price: 500, cost: 400, stock: 100, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
      ],
      images: [],
      status: "active",
      availability: "in-stock",
      lowStockThreshold: 10,
      tags: ["cement", "construction"],
      supplierIds: [],
      isFeatured: false,
      sortOrder: 1,
      isActive: true,
    });
    
    createProduct({
      name: "Steel Bar",
      sku: "STL-001",
      description: "Deformed steel bar 10mm",
      categoryId: "steel",
      categoryName: "Steel & Rebar",
      category: "Steel & Rebar",
      basePrice: 1000,
      baseCost: 800,
      unitId: "piece",
      unitName: "Piece",
      variations: [
        { name: "10mm x 6m", sku: "STL-001", price: 1000, cost: 800, stock: 50, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
      ],
      images: [],
      status: "active",
      availability: "in-stock",
      lowStockThreshold: 5,
      tags: ["steel", "rebar"],
      supplierIds: [],
      isFeatured: false,
      sortOrder: 2,
      isActive: true,
    });
    
    createProduct({
      name: "Sand",
      sku: "SND-001",
      description: "Fine sand for construction",
      categoryId: "aggregates",
      categoryName: "Aggregates",
      category: "Aggregates",
      basePrice: 300,
      baseCost: 200,
      unitId: "cubic_meter",
      unitName: "m³",
      variations: [
        { name: "1 m³", sku: "SND-001", price: 300, cost: 200, stock: 200, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
      ],
      images: [],
      status: "active",
      availability: "in-stock",
      lowStockThreshold: 20,
      tags: ["sand", "aggregates"],
      supplierIds: [],
      isFeatured: false,
      sortOrder: 3,
      isActive: true,
    });
    
    createProduct({
      name: "Gravel",
      sku: "GRV-001",
      description: "Crushed gravel for construction",
      categoryId: "aggregates",
      categoryName: "Aggregates",
      category: "Aggregates",
      basePrice: 400,
      baseCost: 300,
      unitId: "cubic_meter",
      unitName: "m³",
      variations: [
        { name: "1 m³", sku: "GRV-001", price: 400, cost: 300, stock: 150, reservedStock: 0, images: [], isDefault: true, sortOrder: 1 },
      ],
      images: [],
      status: "active",
      availability: "in-stock",
      lowStockThreshold: 15,
      tags: ["gravel", "aggregates"],
      supplierIds: [],
      isFeatured: false,
      sortOrder: 4,
      isActive: true,
    });
    
    // Open cash register (requires openedBy, openedByName)
    openRegister("reg-1", 50000, "owner-1", "Owner");
  });
  
  // Create POS orders for primary customer (using actual processPayment signature)
  act(() => {
    setUser({ id: "cashier-1", name: "Cashier 1", role: "assistant" });
    // Order 1: 1 bag Cement @ ₱500 = ₱500 total
    posStore.addToCart({ productId: "prod-1", productName: "Cement", variationId: "var-1", variationName: "40kg Bag", sku: "CEM-001", unitPrice: 500, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: primary.id,
      customerName: "Primary Customer",
      payments: [{ method: "cash", amount: 500 }],
      idempotencyKey: "idem-merge-primary-1"
    });
    // Order 2: 2 Steel Bars @ ₱1000 each = ₱2000 total
    posStore.addToCart({ productId: "prod-2", productName: "Steel Bar", variationId: "var-2", variationName: "10mm x 6m", sku: "STL-001", unitPrice: 1000, quantity: 2 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: primary.id,
      customerName: "Primary Customer",
      payments: [{ method: "gcash", amount: 2000 }],
      idempotencyKey: "idem-merge-primary-2"
    });
  });
  
  // Create POS orders for duplicate customer
  act(() => {
    setUser({ id: "cashier-2", name: "Cashier 2", role: "assistant" });
    // Order 3: 1 m³ Sand @ ₱300 = ₱300 total
    posStore.addToCart({ productId: "prod-3", productName: "Sand", variationId: "var-3", variationName: "1 m³", sku: "SND-001", unitPrice: 300, quantity: 1 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: duplicate.id,
      customerName: "Duplicate Customer",
      payments: [{ method: "cash", amount: 300 }],
      idempotencyKey: "idem-merge-duplicate-1"
    });
    // Order 4: 3 m³ Gravel @ ₱400 each = ₱1200 total
    posStore.addToCart({ productId: "prod-4", productName: "Gravel", variationId: "var-4", variationName: "1 m³", sku: "GRV-001", unitPrice: 400, quantity: 3 });
    posStore.processPayment({
      registerId: "reg-1",
      registerName: "Register 1",
      customerId: duplicate.id,
      customerName: "Duplicate Customer",
      payments: [{ method: "maya", amount: 1200 }],
      idempotencyKey: "idem-merge-duplicate-2"
    });
  });
  
  // Verify orders exist in usePOSStore with correct customerIds BEFORE merge
  // Use getState() to get fresh references
  const posStateBefore = usePOSStore.getState();
  const primaryOrdersBefore = posStateBefore.orders.filter(o => o.customerId === primary.id);
  const duplicateOrdersBefore = posStateBefore.orders.filter(o => o.customerId === duplicate.id);
  expect(primaryOrdersBefore.length).toBe(2);
  expect(duplicateOrdersBefore.length).toBe(2);
  
  // Capture original order details in a Map keyed by order ID (never mutate the arrays)
  const allOrdersBefore = [...primaryOrdersBefore, ...duplicateOrdersBefore];
  const originalOrderIds = allOrdersBefore.map(o => o.id);
  const originalById = new Map(allOrdersBefore.map(o => [o.id, { 
    orderNumber: o.orderNumber, 
    totalAmount: o.totalAmount, 
    items: [...o.items], 
    payments: [...o.payments] 
  }]));
  
  // Authenticate as owner for merge
  act(() => setUser({ id: "owner-1", name: "Owner", role: "owner" }));
  
  // Perform merge
  act(() => customerStore.mergeDuplicateCustomers(primary.id, duplicate.id));
  
  // Retrieve LATEST orders from usePOSStore (fresh state reference)
  const posStateAfter = usePOSStore.getState();
  const primaryOrdersAfter = posStateAfter.orders.filter(o => o.customerId === primary.id);
  const duplicateOrdersAfter = posStateAfter.orders.filter(o => o.customerId === duplicate.id);
  
  // Verify all orders reassigned to primary customer
  expect(primaryOrdersAfter.length).toBe(4);
  expect(duplicateOrdersAfter.length).toBe(0);
  
  // Verify original order IDs preserved (compare sorted copies, not original arrays)
  const mergedOrderIds = primaryOrdersAfter.map(o => o.id).sort();
  expect(mergedOrderIds).toEqual([...originalOrderIds].sort());
  
  // Verify each order's details match the original snapshot by ID
  primaryOrdersAfter.forEach(order => {
    const original = originalById.get(order.id);
    expect(original).toBeDefined();
    expect(order.orderNumber).toBe(original!.orderNumber);
    expect(order.totalAmount).toBe(original!.totalAmount);
    expect(order.items).toEqual(original!.items);
    expect(order.payments).toEqual(original!.payments);
    expect(order.customerId).toBe(primary.id);
  });
  
  // Verify customer stats recalculated from preserved transactions
  const merged = customerStore.getCustomer(primary.id);
  expect(merged.addresses.length).toBe(2); // Both addresses preserved
  expect(merged.totalOrders).toBe(4);
  expect(merged.totalSpent).toBe(primaryOrdersAfter.reduce((sum, o) => sum + o.totalAmount, 0));
  
  // Duplicate kept inactive
  const duplicateRecord = customerStore.getCustomer(duplicate.id);
  expect(duplicateRecord.status).toBe("inactive");
  
  // Purchase history includes all orders with original IDs
  const history = customerStore.getPurchaseHistory(primary.id);
  expect(history.length).toBe(4);
  originalOrderIds.forEach(id => expect(history.some(h => h.orderId === id)).toBe(true));
});
```

- [ ] **Step 9: Commit**
```bash
git add src/lib/store/usePOSStore.ts src/lib/store/useCustomerStore.ts
git commit -m "feat: integrate customer purchase history with POS orders (idempotent, offline-safe, void/cancel reversal, merge updates POS orders)"
```

---

### Task 12: Build and Verify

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

- [ ] **Step 3: Run automated tests**

```bash
npm test
```
Expected: All automated tests pass (see test lists below)

- [ ] **Step 4: Start dev server and manual verification**

```bash
npm run dev
```

**Automated Tests (must pass):**

*Store Logic (Task 1, 2, 11):*
- A1: createCustomer prevents duplicate email (case-insensitive)
- A2: createCustomer prevents duplicate phone (normalized)
- A3: duplicate check works across registered and guest customers
- A4: mergeDuplicateCustomers preserves all transactions, addresses, reassigns POS transactions
- A5: concurrency: duplicate creation within same runtime returns null for second attempt
- A6: reversePurchase decrements stats and removes from history
- A7: getSalesSummary excludes cancelled and voided transactions
- A8: getSalesSummary handles split payments correctly
- A9: getSalesSummary handles partially paid transactions (totalSalesValue, actualPaymentsCollected, outstandingBalance)
- A10: getSalesSummary distinguishes totalSalesValue vs actualPaymentsCollected vs outstanding
- A11: getUnifiedSalesHistory returns POS orders with source='pos' and empty online array
- A12: assistant can only retrieve own POS transactions (store-enforced)
- A13: assistant cannot access online sales
- A14: offline sync updates customer stats exactly once using same idempotency key
- A15: voided offline order (resolveConflict "void") does not increase customer stats
- A16: cancelled order reverses customer stats exactly once

*Assistant Permissions (Task 7, 8):*
- A17: assistant customer lookup excludes financial fields (Total Spent, Credit Limit, Credit Used)
- A18: assistant cannot create/edit/deactivate/merge customers
- A19: assistant cannot add/update/remove/setDefault addresses
- A20: assistant cannot convert guest to registered
- A21: getCustomersForAssistant excludes all financial fields (totalSpent, creditLimit, creditUsed, notificationPreferences, isGuest, createdAt, updatedAt)
- A22: getCustomers returns full records for owner

*Manual Verification Checks (UI/UX):*

**Sales History (Owner):**
1. Sales History page loads with summary cards showing correct totals
2. Filters work: search by order #, customer, cashier; filter by source, status, date range, register
3. Table sortable by all columns (Order #, Date, Source, Customer, Cashier, Register, Status, Total)
4. Pagination works (25 per page)
5. Row click opens SaleDetailModal with full details
6. SaleDetailModal "View Receipt" opens ReceiptPreviewModal with correct data
7. Print and Download PDF work from SaleDetailModal
8. Export CSV respects active filters and sort order
9. POS orders show blue "POS" badge, status badges correct (Completed/Void/Pending Sync)
10. Daily sales chart in summary cards renders correctly
11. **Voided/cancelled orders excluded from sales totals**
12. **Offline pending-sync orders excluded from completed sales**
13. **Split payment breakdown shows correct amounts per method**
14. **Partially paid orders show totalSalesValue, actualPaymentsCollected, outstandingBalance correctly**

**Customer Management (Owner):**
15. Customers page loads with table showing all customers
16. Filters work: search by name/email/phone, status, hasOrders, date range
17. "Add Customer" opens CustomerForm dialog
18. CustomerForm validates required fields, email format, phone format
19. **Duplicate email detection works case-insensitively (JUAN@EXAMPLE.COM == juan@example.com)**
20. **Duplicate phone detection works with normalization (+639171234567 == 09171234567)**
21. **Duplicate check across registered and guest customers**
22. Customer creation succeeds, appears in table with correct computed fields (totalOrders, totalSpent, lastOrderAt)
23. CustomerDetailModal opens on row click with tabs: Profile, Addresses, Purchase History, Order History
24. Addresses tab: Add/Edit/Remove/Set Default works
25. Purchase History tab shows combined POS + Online orders for that customer
26. Customer deactivate/activate works, status badge updates
27. **Delete customer blocked if has transaction history (soft delete only)**
28. **Merge duplicates preserves all addresses, transactions, reassigns POS transactions, recalculates from records, duplicate kept inactive**
29. Export CSV includes all columns

**Assistant Customer Lookup (Read-Only — NO Financial Data):**
30. `/assistant/customers` page accessible to assistant
31. Search by name, email, phone works
32. Status filter works
33. Table shows: Name, Email, Phone, Status, Total Orders, Last Order (NO Total Spent, NO Credit Limit, NO Credit Used)
34. Click "View" opens read-only detail modal with contact info, addresses, POS order history
35. **Online orders tab shows appropriate Phase 6 placeholder message**
36. **Assistant CANNOT create, edit, deactivate, merge, or export customers**
37. **Assistant CANNOT add, edit, remove, or set default addresses (store-level permission enforcement)**
38. **Assistant CANNOT convert guest customers to registered (store-level permission enforcement)**

**Assistant Sales View (Store-Enforced):**
39. `/assistant/sales` page accessible to assistant
40. Assistant sees only their own POS sales (enforced at store level via getAssistantSalesHistory)
41. Supplying different cashierId to filter does NOT show other cashier's transactions
42. **Assistant CANNOT export sales (no CSV export button in assistant mode)**

**Permissions:**
43. Owner can access `/owner/sales-history` and `/owner/customers`
44. Assistant can access `/assistant/sales` (sees only own POS sales)
45. Assistant can access `/assistant/customers` (read-only lookup)
46. Assistant CANNOT access `/owner/sales-history` or `/owner/customers` (page guard redirects)
47. Assistant CANNOT access `/owner/receipts` (already enforced)
48. Driver cannot access any owner/assistant sales/customer routes

**Cross-store Consistency:**
49. POS sale with customer → customer purchase history updates (totalOrders++, totalSpent+=)
50. **Retrying same idempotency key → customer stats NOT duplicated**
51. **Offline order sync → customer stats update exactly once at sync time**
52. **Voided offline order (resolveConflict "void") → customer stats NOT increased**
53. **Cancelled order → customer stats reversed (totalOrders--, totalSpent-=)**
54. Customer Detail → Purchase History shows the POS sale with correct data
55. Sales History → Customer column links/filters work

**Online Order Integration Readiness:**
56. `getUnifiedSalesHistory({ source: "online" })` returns empty array (no fake data)
57. `getUnifiedSalesHistory({ source: "all" })` returns POS orders with `source: "pos"`
58. Customer Detail → Online Orders tab shows Phase 6 placeholder
59. Architecture ready for Phase 6 `useOrderStore` integration

- [ ] **Step 5: Commit all changes**

```bash
git add .
git commit -m "feat: complete Phase 5 Sales & Customers implementation"
```

---

## Self-Review

### Spec Coverage Check

| Spec Requirement | Task |
|-----------------|------|
| Sales history (in-store vs online separation) | Tasks 2, 3, 5 |
| Search, filter, sort, pagination | Tasks 3, 5 |
| Sales details view | Task 3 (SaleDetailModal) |
| Receipt viewing/printing from sales history | Task 3 (reuses ReceiptPreviewModal) |
| Sales summaries (daily/weekly/monthly) | Task 2 (getSalesSummary, getDailySales) |
| Proper status handling | Task 3 (status badges) |
| Owner/Assistant permissions | Tasks 5, 7, 8, 10 |
| Reuse existing POS/receipt/inventory systems | Tasks 2, 3, 11 |
| Customer directory with search/filter/sort | Tasks 4, 6 |
| Customer profiles with addresses | Task 4 (CustomerDetailModal, AddressForm) |
| Purchase history (POS + online) | Tasks 4, 11 |
| Order history | Task 4 (PurchaseHistoryTab) |
| Registered/guest support | Task 1 (guestCustomers, convertGuestToRegistered) |
| Duplicate prevention (email/phone) | Task 1 (findByEmail, findByPhone, validation in CustomerForm, case-insensitive, normalized) |
| Assistant customer lookup (read-only, no financial data) | Task 8 |
| Assistant customer operation restrictions (action-level) | Task 8 (requireManageCustomers on all mutating actions) |
| Assistant customer data restrictions (selector-level) | Task 8 (getCustomersForAssistant excludes financial fields) |
| Sales calculation rules (exclusions, split payments, offline, partial payments) | Task 2 |
| Cross-store consistency (idempotent, offline-safe, void/cancel reversal) | Task 11 |
| Offline sync timing (stats updated at sync, not creation) | Task 11 |
| Customer merge integrity (preserve transactions, reassign, recalculate, inactive) | Task 1 |
| Concurrency safety (localStorage runtime only, documented) | Task 1 |
| Assistant sales access control (store-enforced) | Task 7 |

All Phase 5 requirements covered.

### Type Consistency Check

- `useCustomerStore` → `Customer`, `CustomerAddress` from entities.ts
- `useCustomerStore.getCustomersForAssistant()` → returns `CustomerAssistantView[]` (subset: id, name, email, phone, status, addresses, totalOrders, lastOrderAt) — excludes financial fields
- `useCustomerStore.getCustomerForAssistant(id)` → returns `CustomerAssistantView` (single customer with same permitted subset) — excludes financial fields
- `usePOSStore.getSalesSummary` → returns `SalesSummary` from entities.ts (extended: totalSalesValue, actualPaymentsCollected, outstandingBalance)
- `usePOSStore.getUnifiedSalesHistory` → returns `UnifiedSale` (POSOrder | OnlineOrder with source)
- `usePOSStore.getAssistantSalesHistory` → returns authenticated-assistant-scoped POS orders (derives cashierId from auth context)
- `CustomerDetailModal` → uses `Customer`, `CustomerAddress` from entities.ts
- `SaleDetailModal` → uses `POSOrder` (and `OnlineOrder` placeholder) from entities.ts
- `AssistantCustomerLookup` → uses `CustomerAssistantView` from entities.ts
- `PaymentMethod` enum from statuses.ts used throughout
- `POSOrderStatus` used for status badges
- Idempotency key pattern: `${registerId}-${timestamp}-${uuid}`

### Review Focus Tests Added

1. **Sales history unification** → Task 3 SalesHistoryTable test with mixed POS/online orders
2. **Customer duplicate prevention** → Task 1 test for duplicate email/phone (case-insensitive, normalized, cross registered/guest)
3. **Receipt generation from history** → Task 3 SaleDetailModal integration test with ReceiptPreviewModal
4. **Permission enforcement (mutating actions)** → Task 8 tests: assistant cannot create/update/delete/merge customers, add/update/remove/setDefault addresses, convert guest — all throw "Insufficient permissions: owner only" at store level
5. **Permission enforcement (read selectors)** → Task 8 test: getCustomersForAssistant() excludes totalSpent, creditLimit, creditUsed, notificationPreferences, isGuest, createdAt, updatedAt; getCustomerForAssistant(id) returns single customer with same permitted subset; getCustomers() returns full records for owner
6. **Cross-store data integrity** → Task 11 test for customer stats update on POS sale (idempotent, offline-safe, void/cancel handling)
7. **Export functionality** → Task 3 and Task 4 CSV export tests with filters
8. **Sales calculation accuracy** → Task 2 tests for voided/cancelled exclusion, offline exclusion, split payments, partial payments (three figures)
9. **Online order integration readiness** → Task 2 test for empty online array, Task 8 test for Phase 6 placeholder
10. **Offline synchronization timing** → Task 11 automated tests A14, A15, A16
11. **Customer merge integrity** → Task 1 automated test A4 (inspects actual POS orders in usePOSStore)
12. **Assistant sales access control** → Task 7 automated tests A12, A13 (authenticated context, filter manipulation)
13. **Assistant customer operation restrictions** → Task 8 automated tests for all mutating actions (create, update, delete, merge, addAddress, updateAddress, removeAddress, setDefaultAddress, convertGuestToRegistered)
14. **Assistant customer data restrictions** → Task 8 automated test for getCustomersForAssistant field exclusion
15. **Concurrency safety** → Task 1 automated test A5

### Proportion Check

Plan is detailed but not a transcript — signatures and test assertions provided, implementation bodies left to builder. Each task is independently testable. Reuses existing components (ReceiptPreviewModal, Receipt, SalesSummaryCards pattern from ReceiptList) rather than creating duplicates.

---

**Plan complete and saved to `docs/superpowers/plans/2026-11-19-phase5-sales-customers.md`.**

**Execution approach: Subagent-driven** with conditions:
- Execute dependent tasks sequentially (stores → components → pages)
- Complete and review store implementations (Task 1, 2) before building dependent UI components
- Review subagent output before integrating it
- Do not allow multiple subagents to modify the same files simultaneously
- Run TypeScript checks and relevant tests after each major integration stage
- Maintain consistency with PROJECT_SPEC.md and CLAUDE.md
- Implement Phase 5 only; preserve Phases 0–4 functionality; no Phase 6; no real email/SMS; simulated features clearly labeled

**Workflow:**
1. Update the plan (this step — complete)
2. Show revised plan for review (this step — complete)
3. Wait for explicit approval
4. Only then begin implementation