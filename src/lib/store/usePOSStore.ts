"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  POSOrder,
  POSOrderItem,
  POSPayment,
  PaymentMethod,
  POSOrderStatus,
  POSSettings,
  OfflinePOSQueueItem,
  SalesSummary,
} from "@/types/entities";
import { generateId } from "@/lib/utils";
import { useInventoryStore } from "./useInventoryStore";
import { useAuthStore } from "./useAuthStore";
import { useProductStore } from "./useProductStore";
// IndexedDB helpers for offline queue persistence
import {
  queueOfflineOrder as idbQueueOfflineOrder,
  getOfflineQueue as idbGetOfflineQueue,
  updateOfflineOrder as idbUpdateOfflineOrder,
  getOfflineOrderByIdempotencyKey as idbGetOfflineOrderByIdempotencyKey,
} from "@/lib/data/indexeddb";

// Module-level cache for getSalesSummary to return stable references
// This prevents "getServerSnapshot should be cached" errors during SSR
// Uses Map to support multiple filter combinations simultaneously
type SalesSummaryFilters = {
  startDate?: string;
  endDate?: string;
  registerId?: string;
  cashierId?: string;
};

const _salesSummaryCache = new Map<string, { filters: SalesSummaryFilters; result: SalesSummary }>();

function getCacheKey(filters: SalesSummaryFilters): string {
  return JSON.stringify({
    startDate: filters.startDate ?? "",
    endDate: filters.endDate ?? "",
    registerId: filters.registerId ?? "",
    cashierId: filters.cashierId ?? "",
  });
}

// POS Settings default values
const DEFAULT_POS_SETTINGS: POSSettings = {
  defaultDiscountLimit: 10, // percentage
  maxDiscountLimit: 20, // percentage
  requireCustomerForSale: false,
  allowSplitPayments: true,
  autoPrintReceipt: false,
  receiptFooterText: "Thank you for shopping at RCS!",
};

// Tax rate (12% VAT for Philippines)
const TAX_RATE = 0.12;

// Initial cart item structure
export interface CartItem {
  id: string; // temporary cart item id
  productId: string;
  productName: string;
  variationId?: string;
  variationName?: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountType?: "percentage" | "fixed";
  discountValue: number;
  discountAmount: number;
  lineTotal: number;
  notes?: string;
}

// Totals calculation result
interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
}

// Sync status type
type SyncStatus = "idle" | "syncing" | "synced" | "conflict" | "error";

// Conflict resolution options
type ConflictResolution = "force" | "void" | "adjust";

// Unified sale type for combining POS and online orders
export interface UnifiedSale {
  id: string;
  orderNumber: string;
  source: "pos" | "online";
  date: string;
  customerId?: string;
  customerName?: string;
  cashierId?: string;
  cashierName?: string;
  registerId?: string;
  registerName?: string;
  status: string;
  totalAmount: number;
  payments: POSPayment[];
  items: POSOrderItem[];
  isOffline?: boolean;
  idempotencyKey: string;
}

interface POSState {
  // State
  orders: POSOrder[];
  currentCart: CartItem[];
  currentOrderDiscount: { type: "percentage" | "fixed"; value: number };
  offlineQueue: OfflinePOSQueueItem[];
  isOnline: boolean;
  syncStatus: SyncStatus;
  lastSyncAt: string | null;
  posSettings: POSSettings;
  hydrated: boolean;

  // Cart actions
  addToCart: (product: {
    productId: string;
    productName: string;
    variationId?: string;
    variationName?: string;
    sku: string;
    unitPrice: number;
    quantity?: number;
    discountType?: "percentage" | "fixed";
    discountValue?: number;
    notes?: string;
  }) => CartItem;
  updateCartItemQuantity: (cartItemId: string, quantity: number) => void;
  updateCartItemDiscount: (cartItemId: string, discountType: "percentage" | "fixed", discountValue: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  setOrderDiscount: (type: "percentage" | "fixed", value: number) => void;

  // Calculation
  calculateTotals: (cart?: CartItem[], orderDiscount?: { type: "percentage" | "fixed"; value: number }) => OrderTotals;

  // Validation
  validateStock: (cart?: CartItem[]) => { valid: boolean; errors: string[] };

  // Order processing
  processPayment: (data: {
    registerId: string;
    registerName: string;
    customerId?: string;
    customerName?: string;
    payments: Omit<POSPayment, "id">[];
    isOffline?: boolean;
    idempotencyKey?: string;
  }) => { success: boolean; order?: POSOrder; error?: string; conflict?: boolean };

  // Offline queue
  queueOfflineOrder: (order: POSOrder) => Promise<void>;
  syncOfflineQueue: () => Promise<{ synced: number; conflicts: number; failed: number }>;
  loadOfflineQueueFromIDB: () => Promise<void>;

  // Conflict resolution
  resolveConflict: (queueItemId: string, resolution: ConflictResolution, adjustedQuantities?: Record<string, number>) => Promise<{ success: boolean; error?: string }>;

  // Selectors
  getOrders: (filters?: {
    registerId?: string;
    cashierId?: string;
    status?: POSOrderStatus;
    startDate?: string;
    endDate?: string;
    customerId?: string;
    isOffline?: boolean;
  }) => POSOrder[];
  getOrder: (id: string) => POSOrder | undefined;
  getOrderByNumber: (orderNumber: string) => POSOrder | undefined;

  // Sales summary selectors (Phase 5)
  getSalesSummary: (filters?: { startDate?: string; endDate?: string; registerId?: string; cashierId?: string }) => SalesSummary;
  getUnifiedSalesHistory: (filters?: { startDate?: string; endDate?: string; source?: "pos" | "online" | "all"; status?: POSOrderStatus }) => UnifiedSale[];
  getDailySales: (startDate: string, endDate: string) => { date: string; inStoreSales: number; onlineSales: number; totalSales: number; count: number }[];
  getAssistantSalesHistory: (filters?: { startDate?: string; endDate?: string; status?: POSOrderStatus }) => UnifiedSale[];

  // Customer reassignment (for merge/guest conversion)
  reassignCustomerOrders: (oldCustomerId: string, newCustomerId: string) => void;

  // Idempotency check
  isIdempotencyKeyUsed: (key: string) => boolean;

  // Settings
  updatePOSSettings: (settings: Partial<POSSettings>) => void;

  // Online/offline
  setOnlineStatus: (online: boolean) => void;

  // Internal
  setSyncStatus: (status: SyncStatus) => void;
}

export const usePOSStore = create<POSState>()(
  persist(
    (set, get) => ({
      // Initial state
      orders: [],
      currentCart: [],
      currentOrderDiscount: { type: "percentage", value: 0 },
      offlineQueue: [],
      isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
      syncStatus: "idle",
      lastSyncAt: null,
      posSettings: DEFAULT_POS_SETTINGS,
      hydrated: false,

      // Cart actions
      addToCart: (productData) => {
        const { currentCart } = get();

        // Check if item already exists in cart (same product + variation)
        const existingIndex = currentCart.findIndex(
          (item) => item.productId === productData.productId && item.variationId === productData.variationId
        );

        const quantity = productData.quantity ?? 1;
        const discountType = productData.discountType ?? "percentage";
        const discountValue = productData.discountValue ?? 0;
        const discountAmount = discountType === "percentage"
          ? (productData.unitPrice * quantity * discountValue) / 100
          : Math.min(discountValue, productData.unitPrice * quantity);
        const lineTotal = productData.unitPrice * quantity - discountAmount;

        const newCartItem: CartItem = {
          id: generateId("cart"),
          productId: productData.productId,
          productName: productData.productName,
          variationId: productData.variationId,
          variationName: productData.variationName,
          sku: productData.sku,
          quantity,
          unitPrice: productData.unitPrice,
          discountType,
          discountValue,
          discountAmount,
          lineTotal,
          notes: productData.notes,
        };

        if (existingIndex >= 0) {
          // Update existing item
          const existingItem = currentCart[existingIndex];
          const newQuantity = existingItem.quantity + quantity;
          const newDiscountAmount = discountType === "percentage"
            ? (existingItem.unitPrice * newQuantity * discountValue) / 100
            : Math.min(discountValue, existingItem.unitPrice * newQuantity);
          const newLineTotal = existingItem.unitPrice * newQuantity - newDiscountAmount;

          set((state) => ({
            currentCart: state.currentCart.map((item, index) =>
              index === existingIndex
                ? { ...item, quantity: newQuantity, discountAmount: newDiscountAmount, lineTotal: newLineTotal }
                : item
            ),
          }));
          return { ...existingItem, quantity: newQuantity, discountAmount: newDiscountAmount, lineTotal: newLineTotal };
        } else {
          // Add new item
          set((state) => ({ currentCart: [...state.currentCart, newCartItem] }));
          return newCartItem;
        }
      },

      updateCartItemQuantity: (cartItemId, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(cartItemId);
          return;
        }
        set((state) => ({
          currentCart: state.currentCart.map((item) => {
            if (item.id !== cartItemId) return item;
            const discountAmount = item.discountType === "percentage"
              ? (item.unitPrice * quantity * item.discountValue) / 100
              : Math.min(item.discountValue, item.unitPrice * quantity);
            const lineTotal = item.unitPrice * quantity - discountAmount;
            return { ...item, quantity, discountAmount, lineTotal };
          }),
        }));
      },

      updateCartItemDiscount: (cartItemId, discountType, discountValue) => {
        set((state) => ({
          currentCart: state.currentCart.map((item) => {
            if (item.id !== cartItemId) return item;
            const discountAmount = discountType === "percentage"
              ? (item.unitPrice * item.quantity * discountValue) / 100
              : Math.min(discountValue, item.unitPrice * item.quantity);
            const lineTotal = item.unitPrice * item.quantity - discountAmount;
            return { ...item, discountType, discountValue, discountAmount, lineTotal };
          }),
        }));
      },

      removeFromCart: (cartItemId) => {
        set((state) => ({
          currentCart: state.currentCart.filter((item) => item.id !== cartItemId),
        }));
      },

      clearCart: () => {
        set({ currentCart: [], currentOrderDiscount: { type: "percentage", value: 0 } });
      },

      setOrderDiscount: (type, value) => {
        set({ currentOrderDiscount: { type, value } });
      },

      // Calculation
      calculateTotals: (cart, orderDiscount) => {
        const items = cart ?? get().currentCart;
        const discount = orderDiscount ?? get().currentOrderDiscount;

        const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const itemDiscountTotal = items.reduce((sum, item) => sum + item.discountAmount, 0);

        let orderDiscountAmount = 0;
        if (discount.value > 0) {
          orderDiscountAmount = discount.type === "percentage"
            ? (subtotal * discount.value) / 100
            : Math.min(discount.value, subtotal);
        }

        const discountAmount = itemDiscountTotal + orderDiscountAmount;
        const taxableAmount = subtotal - discountAmount;
        const taxAmount = taxableAmount * TAX_RATE;
        const totalAmount = taxableAmount + taxAmount;

        return {
          subtotal,
          discountAmount,
          taxAmount,
          totalAmount,
        };
      },

      // Validation
      validateStock: (cart) => {
        const items = cart ?? get().currentCart;
        const errors: string[] = [];

        for (const item of items) {
          const product = useProductStore.getState().getProduct(item.productId);
          if (!product) {
            errors.push(`${item.productName}: Product not found`);
            continue;
          }

          const variation = item.variationId
            ? product.variations.find((v) => v.id === item.variationId)
            : product.variations.find((v) => v.isDefault);

          if (!variation) {
            errors.push(`${item.productName}: Variation not found`);
            continue;
          }

          const availableStock = variation.stock - variation.reservedStock;
          if (availableStock < item.quantity) {
            errors.push(`${item.productName} (${variation.name || "default"}): Insufficient stock. Available: ${availableStock}, Requested: ${item.quantity}`);
          }
        }

        return { valid: errors.length === 0, errors };
      },

      // Order processing
      processPayment: (data) => {
        const { registerId, registerName, customerId, customerName, payments, isOffline = false, idempotencyKey } = data;
        const { currentCart, currentOrderDiscount, orders } = get();
        const { currentUser } = useAuthStore.getState();

        if (currentCart.length === 0) {
          return { success: false, error: "Cart is empty" };
        }

        if (!currentUser) {
          return { success: false, error: "No authenticated user" };
        }

        // Generate idempotency key if not provided
        const key = idempotencyKey ?? `${registerId}-${Date.now()}-${generateId()}`;

        // Check idempotency - prevent duplicate processing
        const existingOrder = orders.find((o) => o.idempotencyKey === key);
        if (existingOrder) {
          return { success: false, error: "Order with this idempotency key already exists", conflict: false };
        }

        // Validate stock
        const validation = get().validateStock(currentCart);
        if (!validation.valid) {
          return { success: false, error: validation.errors.join("; ") };
        }

        // Calculate totals
        const { subtotal, discountAmount, taxAmount, totalAmount } = get().calculateTotals(currentCart, currentOrderDiscount);

        // Calculate paid amount and change
        const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0);
        const changeAmount = Math.max(0, paidAmount - totalAmount);

        // Build POS order items
        const orderItems: POSOrderItem[] = currentCart.map((item) => ({
          id: generateId("item"),
          productId: item.productId,
          productName: item.productName,
          variationId: item.variationId,
          variationName: item.variationName,
          sku: item.sku,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountType: item.discountType,
          discountValue: item.discountValue,
          discountAmount: item.discountAmount,
          lineTotal: item.lineTotal,
          notes: item.notes,
        }));

        // Build payments with IDs
        const orderPayments: POSPayment[] = payments.map((p) => ({
          id: generateId("pay"),
          method: p.method,
          amount: p.amount,
          referenceNumber: p.referenceNumber,
          notes: p.notes,
        }));

        // Create the order
        const now = new Date().toISOString();
        const orderNumber = `POS-${now.slice(0, 10).replace(/-/g, "")}-${generateId("ord").slice(-6).toUpperCase()}`;

        const order: POSOrder = {
          id: generateId("pos"),
          orderNumber,
          registerId,
          registerName,
          cashierId: currentUser.id,
          cashierName: currentUser.name,
          customerId,
          customerName,
          items: orderItems,
          status: isOffline ? "pending-sync" : "completed",
          subtotal,
          discountAmount,
          discountType: currentOrderDiscount.value > 0 ? currentOrderDiscount.type : undefined,
          discountValue: currentOrderDiscount.value > 0 ? currentOrderDiscount.value : 0,
          taxAmount,
          totalAmount,
          payments: orderPayments,
          paidAmount,
          changeAmount,
          isOffline,
          syncedAt: isOffline ? undefined : now,
          idempotencyKey: key,
          createdAt: now,
          updatedAt: now,
        };

        try {
          // Record stock out for each item - ONLY for online orders
          // Offline orders will deduct stock during sync (syncOfflineQueue or resolveConflict)
          if (!isOffline) {
            for (const item of orderItems) {
              useInventoryStore.getState().recordStockOut({
                productId: item.productId,
                variationId: item.variationId,
                quantity: item.quantity,
                reason: `POS Sale: ${orderNumber}`,
                referenceId: order.id,
                referenceType: "pos-order",
                performedBy: currentUser.id,
                performedByName: currentUser.name,
              });
            }
          }

          // Record sale in cash register (placeholder - will integrate with CashRegisterStore when created)
          // useCashRegisterStore.getState().recordSale(registerId, order);

          // Add to orders
          set((state) => ({ orders: [order, ...state.orders] }));
          // Invalidate sales summary cache
          _salesSummaryCache.clear();

          // Clear cart
          get().clearCart();

          // If offline, queue for sync
          const { isOnline } = get();
          if (isOffline || !isOnline) {
            get().queueOfflineOrder(order);
          }

          return { success: true, order };
        } catch (error) {
          return { success: false, error: error instanceof Error ? error.message : "Failed to process payment" };
        }
      },

      // Offline queue
      queueOfflineOrder: async (order) => {
        // Check idempotency - prevent duplicate queuing
        const idempotencyKey = order.idempotencyKey;
        if (idempotencyKey) {
          const existing = await idbGetOfflineOrderByIdempotencyKey(idempotencyKey);
          if (existing) {
            // Already queued, don't add duplicate
            return;
          }
        }

        const queueItem: OfflinePOSQueueItem = {
          id: generateId("queue"),
          order,
          queuedAt: new Date().toISOString(),
          retryCount: 0,
          status: "pending",
        };

        set((state) => ({ offlineQueue: [...state.offlineQueue, queueItem] }));

        // Persist to IndexedDB
        await idbQueueOfflineOrder(queueItem);
      },

      // Load offline queue from IndexedDB on initialization
      loadOfflineQueueFromIDB: async () => {
        try {
          const queue = await idbGetOfflineQueue();
          set({ offlineQueue: queue });
        } catch (error) {
          console.error("Failed to load offline queue from IndexedDB:", error);
        }
      },

      syncOfflineQueue: async () => {
        const { offlineQueue, isOnline } = get();

        if (!isOnline) {
          return { synced: 0, conflicts: 0, failed: 0 };
        }

        set({ syncStatus: "syncing" });

        let synced = 0;
        let conflicts = 0;
        let failed = 0;

        for (const queueItem of offlineQueue) {
          if (queueItem.status === "synced" || queueItem.status === "syncing") continue;

          try {
            // Update status to syncing in memory and IndexedDB
            const syncingItem = { ...queueItem, status: "syncing" as const, lastAttemptAt: new Date().toISOString() };
            set((state) => ({
              offlineQueue: state.offlineQueue.map((item) => item.id === queueItem.id ? syncingItem : item),
            }));
            await idbUpdateOfflineOrder(queueItem.id, { status: "syncing", lastAttemptAt: syncingItem.lastAttemptAt });

            // Check for conflicts - compare current stock with order quantities
            const conflictData: Record<string, number> = {};
            let hasConflict = false;

            for (const item of queueItem.order.items) {
              const product = useProductStore.getState().getProduct(item.productId);
              if (!product) continue;

              const variation = item.variationId
                ? product.variations.find((v) => v.id === item.variationId)
                : product.variations.find((v) => v.isDefault);

              if (!variation) continue;

              const availableStock = variation.stock - variation.reservedStock;
              if (availableStock < item.quantity) {
                hasConflict = true;
                conflictData[item.sku] = availableStock;
              }
            }

            if (hasConflict) {
              const conflictItem = {
                ...queueItem,
                status: "conflict" as const,
                conflictData: {
                  serverStock: conflictData,
                  offlineQuantities: Object.fromEntries(
                    queueItem.order.items.map((i) => [i.sku, i.quantity])
                  ),
                },
                retryCount: queueItem.retryCount + 1,
              };
              set((state) => ({
                offlineQueue: state.offlineQueue.map((item) => item.id === queueItem.id ? conflictItem : item),
              }));
              await idbUpdateOfflineOrder(queueItem.id, {
                status: "conflict",
                conflictData: conflictItem.conflictData,
                retryCount: conflictItem.retryCount,
              });
              conflicts++;
              continue;
            }

            // No conflict - process the order
            for (const item of queueItem.order.items) {
              useInventoryStore.getState().recordStockOut({
                productId: item.productId,
                variationId: item.variationId,
                quantity: item.quantity,
                reason: `POS Sale (offline sync): ${queueItem.order.orderNumber}`,
                referenceId: queueItem.order.id,
                referenceType: "pos-order",
                performedBy: queueItem.order.cashierId,
                performedByName: queueItem.order.cashierName,
              });
            }

            // Update order status
            const syncedOrder: POSOrder = {
              ...queueItem.order,
              status: "completed",
              isOffline: false,
              syncedAt: new Date().toISOString(),
            };

            set((state) => ({
              orders: [syncedOrder, ...state.orders.filter((o) => o.id !== queueItem.order.id)],
              offlineQueue: state.offlineQueue.map((item) =>
                item.id === queueItem.id ? { ...item, status: "synced" } : item
              ),
            }));
            // Invalidate sales summary cache
            _salesSummaryCache.clear();
            // Update IndexedDB - mark as synced
            await idbUpdateOfflineOrder(queueItem.id, { status: "synced" });

            synced++;
          } catch {
            const failedItem = {
              ...queueItem,
              status: "failed" as const,
              retryCount: queueItem.retryCount + 1,
              lastAttemptAt: new Date().toISOString(),
            };
            set((state) => ({
              offlineQueue: state.offlineQueue.map((item) => item.id === queueItem.id ? failedItem : item),
            }));
            await idbUpdateOfflineOrder(queueItem.id, {
              status: "failed",
              retryCount: failedItem.retryCount,
              lastAttemptAt: failedItem.lastAttemptAt,
            });
            failed++;
          }
        }

        set({ syncStatus: conflicts > 0 ? "conflict" : "synced", lastSyncAt: new Date().toISOString() });
        return { synced, conflicts, failed };
      },

      // Conflict resolution
      resolveConflict: async (queueItemId, resolution, adjustedQuantities) => {
        const queueItem = get().offlineQueue.find((item) => item.id === queueItemId);
        if (!queueItem || queueItem.status !== "conflict") {
          return { success: false, error: "Queue item not found or not in conflict state" };
        }

        try {
          let resolvedOrder: POSOrder;

          switch (resolution) {
            case "force":
              // Force the order through with original quantities
              for (const item of queueItem.order.items) {
                useInventoryStore.getState().recordStockOut({
                  productId: item.productId,
                  variationId: item.variationId,
                  quantity: item.quantity,
                  reason: `POS Sale (conflict resolved - force): ${queueItem.order.orderNumber}`,
                  referenceId: queueItem.order.id,
                  referenceType: "pos-order",
                  performedBy: queueItem.order.cashierId,
                  performedByName: queueItem.order.cashierName,
                });
              }
              resolvedOrder = {
                ...queueItem.order,
                status: "completed",
                isOffline: false,
                syncedAt: new Date().toISOString(),
                conflictResolved: true,
                conflictResolution: "force",
              };
              break;

            case "void":
              // Void the order - don't process, mark as voided
              resolvedOrder = {
                ...queueItem.order,
                status: "voided",
                isOffline: false,
                syncedAt: new Date().toISOString(),
                conflictResolved: true,
                conflictResolution: "void",
              };
              break;

            case "adjust":
              // Adjust quantities based on available stock
              if (!adjustedQuantities) {
                return { success: false, error: "Adjusted quantities required for 'adjust' resolution" };
              }

              const adjustedItems: POSOrderItem[] = queueItem.order.items.map((item) => {
                const adjustedQty = adjustedQuantities[item.sku] ?? 0;
                if (adjustedQty <= 0) return null;

                const discountAmount = item.discountType === "percentage"
                  ? (item.unitPrice * adjustedQty * item.discountValue) / 100
                  : Math.min(item.discountValue, item.unitPrice * adjustedQty);
                const lineTotal = item.unitPrice * adjustedQty - discountAmount;

                if (adjustedQty > 0) {
                  useInventoryStore.getState().recordStockOut({
                    productId: item.productId,
                    variationId: item.variationId,
                    quantity: adjustedQty,
                    reason: `POS Sale (conflict resolved - adjust): ${queueItem.order.orderNumber}`,
                    referenceId: queueItem.order.id,
                    referenceType: "pos-order",
                    performedBy: queueItem.order.cashierId,
                    performedByName: queueItem.order.cashierName,
                  });
                }

                return {
                  ...item,
                  quantity: adjustedQty,
                  discountAmount,
                  lineTotal,
                };
              }).filter(Boolean) as POSOrderItem[];

              // Recalculate totals for adjusted order
              const subtotal = adjustedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
              const itemDiscountTotal = adjustedItems.reduce((sum, item) => sum + item.discountAmount, 0);
              const orderDiscount = queueItem.order.discountValue > 0 ? queueItem.order.discountValue : 0;
              const orderDiscountType = queueItem.order.discountType ?? "percentage";
              const orderDiscountAmount = orderDiscount > 0
                ? orderDiscountType === "percentage"
                  ? (subtotal * orderDiscount) / 100
                  : Math.min(orderDiscount, subtotal)
                : 0;
              const discountAmount = itemDiscountTotal + orderDiscountAmount;
              const taxableAmount = subtotal - discountAmount;
              const taxAmount = taxableAmount * TAX_RATE;
              const totalAmount = taxableAmount + taxAmount;

              resolvedOrder = {
                ...queueItem.order,
                items: adjustedItems,
                status: "completed",
                isOffline: false,
                syncedAt: new Date().toISOString(),
                subtotal,
                discountAmount,
                taxAmount,
                totalAmount,
                conflictResolved: true,
                conflictResolution: "adjust",
                originalServerStock: queueItem.conflictData?.serverStock,
              };
              break;

            default:
              return { success: false, error: "Invalid resolution type" };
          }

          set((state) => ({
            orders: [resolvedOrder, ...state.orders.filter((o) => o.id !== queueItem.order.id)],
            offlineQueue: state.offlineQueue.map((item) =>
              item.id === queueItemId ? { ...item, status: "synced" } : item
            ),
          }));
          // Invalidate sales summary cache
          _salesSummaryCache.clear();
          // Update IndexedDB - mark as synced
          await idbUpdateOfflineOrder(queueItemId, { status: "synced" });

          return { success: true };
        } catch (error) {
          return { success: false, error: error instanceof Error ? error.message : "Failed to resolve conflict" };
        }
      },

      // Selectors
      getOrders: (filters) => {
        let orders = get().orders;

        if (filters?.registerId) {
          orders = orders.filter((o) => o.registerId === filters.registerId);
        }
        if (filters?.cashierId) {
          orders = orders.filter((o) => o.cashierId === filters.cashierId);
        }
        if (filters?.status) {
          orders = orders.filter((o) => o.status === filters.status);
        }
        if (filters?.startDate) {
          orders = orders.filter((o) => o.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
          orders = orders.filter((o) => o.createdAt <= filters.endDate!);
        }
        if (filters?.customerId) {
          orders = orders.filter((o) => o.customerId === filters.customerId);
        }
        if (filters?.isOffline !== undefined) {
          orders = orders.filter((o) => o.isOffline === filters.isOffline);
        }

        return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      getOrder: (id) => get().orders.find((o) => o.id === id),

      getOrderByNumber: (orderNumber) => get().orders.find((o) => o.orderNumber === orderNumber),

      // Sales summary selectors (Phase 5)
      getSalesSummary: (filters) => {
        const { orders } = get();
        const startDate = filters?.startDate;
        const endDate = filters?.endDate;
        const registerId = filters?.registerId;
        const cashierId = filters?.cashierId;

        const filterObj = { startDate, endDate, registerId, cashierId };
        const cacheKey = getCacheKey(filterObj);

        // Return cached result if filters match (stable reference for useShallow/SSR)
        const cached = _salesSummaryCache.get(cacheKey);
        if (cached) {
          return cached.result;
        }

        // Filter eligible orders: completed, non-offline, within date range
        const eligibleOrders = orders.filter((o) => {
          // Only completed non-offline orders count toward sales figures
          if (o.status !== "completed" || o.isOffline) return false;

          // Register filter
          if (registerId && o.registerId !== registerId) return false;

          // Cashier filter
          if (cashierId && o.cashierId !== cashierId) return false;

          // Date range filtering - inclusive local calendar dates
          if (startDate || endDate) {
            const orderDate = o.createdAt.split('T')[0]; // YYYY-MM-DD local date
            if (startDate && orderDate < startDate) return false;
            if (endDate && orderDate > endDate) return false;
          }

          return true;
        });

        // Calculate totals
        const totalSalesValue = eligibleOrders.reduce((sum, o) => sum + o.totalAmount, 0);
        const actualPaymentsCollected = eligibleOrders.reduce((sum, o) => sum + o.paidAmount, 0);
        const outstandingBalance = totalSalesValue - actualPaymentsCollected;

        const transactionCount = eligibleOrders.length;
        const averageTransaction = transactionCount > 0 ? totalSalesValue / transactionCount : 0;

        // Payment method breakdown for split payments
        const paymentMethodBreakdown: Record<PaymentMethod, number> = {
          cash: 0,
          gcash: 0,
          maya: 0,
          "bank-transfer": 0,
          cod: 0,
          cop: 0,
          card: 0,
          check: 0,
          other: 0,
        };

        for (const order of eligibleOrders) {
          for (const payment of order.payments) {
            paymentMethodBreakdown[payment.method] = (paymentMethodBreakdown[payment.method] || 0) + payment.amount;
          }
        }

        // Top products by revenue
        const productRevenue: Record<string, { productId: string; name: string; quantity: number; revenue: number }> = {};
        for (const order of eligibleOrders) {
          for (const item of order.items) {
            const key = item.productId;
            if (!productRevenue[key]) {
              productRevenue[key] = { productId: item.productId, name: item.productName, quantity: 0, revenue: 0 };
            }
            productRevenue[key].quantity += item.quantity;
            productRevenue[key].revenue += item.lineTotal;
          }
        }
        const topProducts = Object.values(productRevenue)
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 10);

        const result = {
          totalSalesValue,
          actualPaymentsCollected,
          outstandingBalance,
          totalSales: totalSalesValue, // Legacy alias
          inStoreSales: totalSalesValue, // POS only in Phase 5
          onlineSales: 0, // Phase 6 ready
          transactionCount,
          averageTransaction,
          paymentMethodBreakdown,
          topProducts,
          refundAmount: 0, // Phase 8
          refundCount: 0, // Phase 8
        };

        // Cache the result (module-level Map, not Zustand state - avoids SSR issues)
        _salesSummaryCache.set(cacheKey, { filters: filterObj, result });

        return result;
      },

      getUnifiedSalesHistory: (filters) => {
        const { orders } = get();
        const source = filters?.source ?? "all";
        const startDate = filters?.startDate;
        const endDate = filters?.endDate;
        const status = filters?.status;

        let filteredOrders = orders;

        // Date range filtering - inclusive local calendar dates
        if (startDate || endDate) {
          filteredOrders = filteredOrders.filter((o) => {
            const orderDate = o.createdAt.split('T')[0];
            if (startDate && orderDate < startDate) return false;
            if (endDate && orderDate > endDate) return false;
            return true;
          });
        }

        if (status) {
          filteredOrders = filteredOrders.filter((o) => o.status === status);
        }

        // Convert to UnifiedSale format
        const unified: UnifiedSale[] = filteredOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          source: "pos",
          date: o.createdAt,
          customerId: o.customerId,
          customerName: o.customerName,
          cashierId: o.cashierId,
          cashierName: o.cashierName,
          registerId: o.registerId,
          registerName: o.registerName,
          status: o.status,
          totalAmount: o.totalAmount,
          payments: o.payments,
          items: o.items,
          isOffline: o.isOffline,
          idempotencyKey: o.idempotencyKey,
        }));

        // Filter by source if specified
        if (source === "pos") {
          return unified; // All are POS in Phase 5
        }
        if (source === "online") {
          return []; // Empty for Phase 5 - Phase 6 ready
        }
        return unified;
      },

      getDailySales: (startDate, endDate) => {
        const { orders } = get();

        // Filter eligible orders
        const eligibleOrders = orders.filter((o) => {
          if (o.status !== "completed" || o.isOffline) return false;
          const orderDate = o.createdAt.split('T')[0];
          if (orderDate < startDate) return false;
          if (orderDate > endDate) return false;
          return true;
        });

        // Group by date
        const dailyMap: Record<string, { inStoreSales: number; count: number }> = {};
        for (const order of eligibleOrders) {
          const date = order.createdAt.split('T')[0];
          if (!dailyMap[date]) {
            dailyMap[date] = { inStoreSales: 0, count: 0 };
          }
          dailyMap[date].inStoreSales += order.totalAmount;
          dailyMap[date].count += 1;
        }

        // Convert to array
        return Object.entries(dailyMap)
          .map(([date, data]) => ({
            date,
            inStoreSales: data.inStoreSales,
            onlineSales: 0, // Phase 6 ready
            totalSales: data.inStoreSales,
            count: data.count,
          }))
          .sort((a, b) => a.date.localeCompare(b.date));
      },

      getAssistantSalesHistory: (filters) => {
        const { currentUser } = useAuthStore.getState();

        // Returns empty array if no authenticated user or not an assistant
        if (!currentUser || currentUser.role !== "assistant") {
          return [];
        }

        const cashierId = currentUser.id;
        const startDate = filters?.startDate;
        const endDate = filters?.endDate;
        const status = filters?.status;

        let filteredOrders = get().orders.filter((o) => o.cashierId === cashierId);

        // Date range filtering - inclusive local calendar dates
        if (startDate || endDate) {
          filteredOrders = filteredOrders.filter((o) => {
            const orderDate = o.createdAt.split('T')[0];
            if (startDate && orderDate < startDate) return false;
            if (endDate && orderDate > endDate) return false;
            return true;
          });
        }

        if (status) {
          filteredOrders = filteredOrders.filter((o) => o.status === status);
        }

        // Convert to UnifiedSale format
        return filteredOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          source: "pos",
          date: o.createdAt,
          customerId: o.customerId,
          customerName: o.customerName,
          cashierId: o.cashierId,
          cashierName: o.cashierName,
          registerId: o.registerId,
          registerName: o.registerName,
          status: o.status,
          totalAmount: o.totalAmount,
          payments: o.payments,
          items: o.items,
          isOffline: o.isOffline,
          idempotencyKey: o.idempotencyKey,
        }));
      },

      // Customer reassignment (for merge/guest conversion)
      reassignCustomerOrders: (oldCustomerId, newCustomerId) => {
        set((state) => ({
          orders: state.orders.map((order) =>
            order.customerId === oldCustomerId
              ? { ...order, customerId: newCustomerId, updatedAt: new Date().toISOString() }
              : order
          ),
        }));
        // Invalidate sales summary cache
        _salesSummaryCache.clear();
      },

      // Idempotency check
      isIdempotencyKeyUsed: (key) => {
        return get().orders.some((o) => o.idempotencyKey === key);
      },

      // Settings
      updatePOSSettings: (settings) => {
        set((state) => ({ posSettings: { ...state.posSettings, ...settings } }));
      },

      // Online/offline
      setOnlineStatus: (online) => {
        set({ isOnline: online });
        if (online) {
          // Auto-sync when coming online
          get().syncOfflineQueue();
        }
      },

      // Internal
      setSyncStatus: (status) => {
        set({ syncStatus: status });
      },
    }),
    {
      name: "rcs-pos-storage",
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
            clear: () => {},
            key: () => null,
            length: 0,
          } as Storage;
        }
        return localStorage;
      }),
      partialize: (state) => ({
        orders: state.orders,
        currentCart: state.currentCart,
        currentOrderDiscount: state.currentOrderDiscount,
        // offlineQueue is now persisted in IndexedDB, not localStorage
        posSettings: state.posSettings,
        lastSyncAt: state.lastSyncAt,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
          // Update online status on rehydration
          state.isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
          // Load offline queue from IndexedDB
          state.loadOfflineQueueFromIDB?.();
        }
      },
      // Skip hydration on server
      skipHydration: true,
    }
  )
);

// Selectors
export const usePOSOrders = (filters?: {
  registerId?: string;
  cashierId?: string;
  status?: POSOrderStatus;
  startDate?: string;
  endDate?: string;
  customerId?: string;
  isOffline?: boolean;
}) =>
  usePOSStore(useShallow((state) => state.getOrders(filters)));

export const usePOSOrder = (id: string) =>
  usePOSStore(useShallow((state) => state.getOrder(id)));

export const usePOSOrderByNumber = (orderNumber: string) =>
  usePOSStore(useShallow((state) => state.getOrderByNumber(orderNumber)));

export const useCurrentCart = () =>
  usePOSStore(useShallow((state) => state.currentCart));

export const useCurrentOrderDiscount = () =>
  usePOSStore(useShallow((state) => state.currentOrderDiscount));

export const usePOSSettings = () =>
  usePOSStore(useShallow((state) => state.posSettings));

export const useOfflineQueue = () =>
  usePOSStore(useShallow((state) => state.offlineQueue));

export const useSyncStatus = () =>
  usePOSStore(useShallow((state) => ({ isOnline: state.isOnline, syncStatus: state.syncStatus, lastSyncAt: state.lastSyncAt })));

export const useCartTotals = () =>
  usePOSStore(useShallow((state) => state.calculateTotals()));

export const usePOSStoreHydrated = () =>
  usePOSStore(useShallow((state) => state.hydrated));

// Sales summary selectors (Phase 5)
export const useSalesSummary = (filters?: { startDate?: string; endDate?: string; registerId?: string; cashierId?: string }) =>
  usePOSStore(useShallow((state) => state.getSalesSummary(filters)));

export const useUnifiedSalesHistory = () =>
  usePOSStore(useShallow((state) => state.getUnifiedSalesHistory));

export const useDailySales = () =>
  usePOSStore(useShallow((state) => state.getDailySales));

export const useAssistantSalesHistory = () =>
  usePOSStore(useShallow((state) => state.getAssistantSalesHistory));