"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  StockMovement,
  StockCountSession,
  StockCountItem,
  LowStockAlert,
  StockAdjustmentJournal,
  AdjustmentJournalStatus,
} from "@/types/entities";
import { generateId } from "@/lib/utils";
import { useProductStore } from "./useProductStore";

// Initial stock movements for demo
const INITIAL_MOVEMENTS: StockMovement[] = [
  {
    id: "mov-1",
    productId: "prod-1",
    productName: "Portland Cement Type 1",
    type: "in",
    quantity: 500,
    previousStock: 0,
    newStock: 500,
    previousReservedStock: 0,
    newReservedStock: 0,
    reason: "Initial stock",
    referenceType: "purchase-order",
    referenceId: "po-init-1",
    performedBy: "user-owner-1",
    performedByName: "Rolando Santos",
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "mov-2",
    productId: "prod-2",
    productName: "Deformed Steel Bar 10mm",
    type: "in",
    quantity: 1800,
    previousStock: 0,
    newStock: 1800,
    previousReservedStock: 0,
    newReservedStock: 0,
    reason: "Initial stock",
    referenceType: "purchase-order",
    referenceId: "po-init-2",
    performedBy: "user-owner-1",
    performedByName: "Rolando Santos",
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
];

const INITIAL_STOCK_COUNTS: StockCountSession[] = [
  {
    id: "count-1",
    name: "Monthly Inventory Count - January",
    status: "completed",
    scheduledAt: "2024-01-20T08:00:00Z",
    startedAt: "2024-01-20T08:30:00Z",
    completedAt: "2024-01-20T12:00:00Z",
    assignedTo: ["user-assistant-1"],
    items: [
      {
        id: "count-item-1",
        productId: "prod-1",
        productName: "Portland Cement Type 1",
        systemStock: 480,
        systemReservedStock: 20,
        countedStock: 478,
        discrepancy: -2,
        status: "adjusted",
        countedBy: "user-assistant-1",
        countedAt: "2024-01-20T10:00:00Z",
      },
    ],
    totalItems: 10,
    countedItems: 10,
    discrepancies: 3,
    adjustmentsApplied: true,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-20T12:00:00Z",
  },
];

const INITIAL_LOW_STOCK_ALERTS: LowStockAlert[] = [
  {
    productId: "prod-9",
    productName: "Safety Hard Hat Yellow",
    sku: "SAFE-HAT-YLW",
    currentStock: 8,
    threshold: 10,
    severity: "warning",
    acknowledged: false,
  },
  {
    productId: "prod-10",
    productName: "Circuit Breaker 30A",
    sku: "CB-30A-2P",
    currentStock: 3,
    threshold: 5,
    severity: "critical",
    acknowledged: false,
  },
];

interface InventoryState {
  // State
  movements: StockMovement[];
  stockCountSessions: StockCountSession[];
  lowStockAlerts: LowStockAlert[];
  adjustmentJournal: StockAdjustmentJournal[];
  // Coordination
  mutationLocks: Record<string, boolean>;        // Per-variation locks: "productId:variationId" -> true
  recoveryLock: boolean;                         // Prevents concurrent recovery runs
  recoveryCompleted: boolean;                    // Tracks if initial recovery has run
  isLoading: boolean;
  error: string | null;
  hydrated: boolean;

  // Actions - Stock Movements
  getMovements: (filters?: {
    productId?: string;
    type?: StockMovement["type"];
    startDate?: string;
    endDate?: string;
    performedBy?: string;
  }) => StockMovement[];
  getMovement: (id: string) => StockMovement | undefined;
  recordStockIn: (data: {
    productId: string;
    variationId?: string;
    quantity: number;
    reason: string;
    referenceId?: string;
    referenceType?: StockMovement["referenceType"];
    performedBy: string;
    performedByName: string;
    notes?: string;
  }) => StockMovement;
  recordStockOut: (data: {
    productId: string;
    variationId?: string;
    quantity: number;
    reason: string;
    referenceId?: string;
    referenceType?: StockMovement["referenceType"];
    performedBy: string;
    performedByName: string;
    notes?: string;
  }) => StockMovement;
  recordAdjustment: (data: {
    productId: string;
    variationId?: string;
    newQuantity: number;
    reason: string;
    referenceId?: string;
    referenceItemId?: string;
    referenceType?: StockMovement["referenceType"];
    performedBy: string;
    performedByName: string;
    notes?: string;
  }) => StockMovement;
  reserveStock: (productId: string, variationId: string | undefined, quantity: number, referenceId: string, referenceType: StockMovement["referenceType"], performedBy: string, performedByName: string) => boolean;
  releaseStock: (productId: string, variationId: string | undefined, quantity: number, referenceId: string, referenceType: StockMovement["referenceType"], performedBy: string, performedByName: string) => boolean;
  confirmReservation: (productId: string, variationId: string | undefined, quantity: number, referenceId: string, referenceType: StockMovement["referenceType"], performedBy: string, performedByName: string) => boolean;

  // Actions - Stock Counting
  getStockCountSessions: () => StockCountSession[];
  getStockCountSession: (id: string) => StockCountSession | undefined;
  createStockCountSession: (data: { name: string; scheduledAt?: string; assignedTo: string[]; productIds?: string[] }) => StockCountSession;
  startStockCount: (sessionId: string) => boolean;
  recordCount: (sessionId: string, itemId: string, countedStock: number, countedBy: string, notes?: string) => boolean;
  completeStockCount: (sessionId: string) => boolean;
  cancelStockCount: (sessionId: string) => boolean;
  applyCountAdjustments: (sessionId: string, performedBy: string, performedByName: string) => { success: number; errors: string[] };
  getDiscrepancyReport: (sessionId: string) => { expected: number; counted: number; discrepancy: number; items: StockCountItem[] } | null;

  // Actions - Low Stock Alerts
  getLowStockAlerts: (filters?: { acknowledged?: boolean; severity?: LowStockAlert["severity"] }) => LowStockAlert[];
  acknowledgeAlert: (productId: string, acknowledgedBy: string) => boolean;
  checkLowStock: () => LowStockAlert[]; // Returns newly triggered alerts
  dismissAlert: (productId: string) => boolean;

  // Actions - Adjustment Journal
  getAdjustmentJournal: (filters?: { adjustmentId?: string; status?: AdjustmentJournalStatus }) => StockAdjustmentJournal[];
  recoverPendingAdjustments: () => { recovered: number; failed: number; conflicted: number };

  // Coordination
  acquireMutationLock: (productId: string, variationId?: string) => boolean;
  releaseMutationLock: (productId: string, variationId?: string) => void;
  waitForProductStoreHydration: () => Promise<void>;

  // Utility
  getProductStockSummary: (productId: string) => { physical: number; reserved: number; available: number; threshold: number } | null;
  getTotalInventoryValue: () => number;
  getStockMovementStats: (startDate: string, endDate: string) => { totalIn: number; totalOut: number; totalAdjustments: number; netChange: number };
}

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set, get) => ({
      // Initial state
      movements: INITIAL_MOVEMENTS,
      stockCountSessions: INITIAL_STOCK_COUNTS,
      lowStockAlerts: INITIAL_LOW_STOCK_ALERTS,
      adjustmentJournal: [],
      mutationLocks: {},
      recoveryLock: false,
      recoveryCompleted: false,
      isLoading: false,
      error: null,
      hydrated: false,

      // Stock Movement actions
      getMovements: (filters) => {
        let movements = get().movements;
        if (filters?.productId) {
          movements = movements.filter((m) => m.productId === filters.productId);
        }
        if (filters?.type) {
          movements = movements.filter((m) => m.type === filters.type);
        }
        if (filters?.startDate) {
          movements = movements.filter((m) => m.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
          movements = movements.filter((m) => m.createdAt <= filters.endDate!);
        }
        if (filters?.performedBy) {
          movements = movements.filter((m) => m.performedBy === filters.performedBy);
        }
        return movements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      getMovement: (id) => get().movements.find((m) => m.id === id),

      recordStockIn: (data) => {
        const product = useProductStore.getState().getProduct(data.productId);
        if (!product) throw new Error("Product not found");

        const variation = data.variationId
          ? product.variations.find((v) => v.id === data.variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) throw new Error("Variation not found");

        const previousStock = variation.stock;
        const newStock = previousStock + data.quantity;
        const variationKey = `${data.productId}:${data.variationId || "default"}`;

        // ACQUIRE MUTATION LOCK
        if (!get().acquireMutationLock(data.productId, data.variationId)) {
          throw new Error(`Could not acquire lock for variation ${variationKey}`);
        }

        try {
          // Update product stock
          useProductStore.getState().updateProductStock(data.productId, data.variationId, data.quantity);

          const movement: StockMovement = {
            id: generateId("mov"),
            productId: data.productId,
            productName: product.name,
            variationId: data.variationId,
            type: "in",
            quantity: data.quantity,
            previousStock,
            newStock,
            previousReservedStock: variation.reservedStock,
            newReservedStock: variation.reservedStock,
            reason: data.reason,
            referenceId: data.referenceId,
            referenceType: data.referenceType,
            performedBy: data.performedBy,
            performedByName: data.performedByName,
            notes: data.notes,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({ movements: [movement, ...state.movements] }));

          // Check low stock after update
          get().checkLowStock();

          return movement;
        } finally {
          // RELEASE MUTATION LOCK
          get().releaseMutationLock(data.productId, data.variationId);
        }
      },

      recordStockOut: (data) => {
        const product = useProductStore.getState().getProduct(data.productId);
        if (!product) throw new Error("Product not found");

        const variation = data.variationId
          ? product.variations.find((v) => v.id === data.variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) throw new Error("Variation not found");

        const availableStock = variation.stock - variation.reservedStock;
        if (availableStock < data.quantity) {
          throw new Error(`Insufficient available stock. Available: ${availableStock} (Physical: ${variation.stock}, Reserved: ${variation.reservedStock})`);
        }

        const previousStock = variation.stock;
        const newStock = previousStock - data.quantity;
        const variationKey = `${data.productId}:${data.variationId || "default"}`;

        // ACQUIRE MUTATION LOCK
        if (!get().acquireMutationLock(data.productId, data.variationId)) {
          throw new Error(`Could not acquire lock for variation ${variationKey}`);
        }

        try {
          // Update product stock
          useProductStore.getState().updateProductStock(data.productId, data.variationId, -data.quantity);

          const movement: StockMovement = {
            id: generateId("mov"),
            productId: data.productId,
            productName: product.name,
            variationId: data.variationId,
            type: "out",
            quantity: -data.quantity,
            previousStock,
            newStock,
            previousReservedStock: variation.reservedStock,
            newReservedStock: variation.reservedStock,
            reason: data.reason,
            referenceId: data.referenceId,
            referenceType: data.referenceType,
            performedBy: data.performedBy,
            performedByName: data.performedByName,
            notes: data.notes,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({ movements: [movement, ...state.movements] }));

          // Check low stock after update
          get().checkLowStock();

          return movement;
        } finally {
          // RELEASE MUTATION LOCK
          get().releaseMutationLock(data.productId, data.variationId);
        }
      },

      recordAdjustment: (data) => {
        const product = useProductStore.getState().getProduct(data.productId);
        if (!product) throw new Error("Product not found");

        const variation = data.variationId
          ? product.variations.find((v) => v.id === data.variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) throw new Error("Variation not found");

        const previousStock = variation.stock;
        const newStock = data.newQuantity;
        const quantity = newStock - previousStock;
        const variationKey = `${data.productId}:${data.variationId || "default"}`;

        // Validation: resulting physical stock cannot be negative
        if (newStock < 0) {
          throw new Error(`Invalid adjustment: resulting stock would be negative (${newStock})`);
        }

        // Validation: resulting physical stock cannot be below reserved stock
        if (newStock < variation.reservedStock) {
          throw new Error(
            `Invalid adjustment: resulting stock (${newStock}) cannot be below reserved stock (${variation.reservedStock})`
          );
        }

        // IDEMPOTENCY CHECK 1: If referenceId and referenceItemId are provided, check for existing movement
        if (data.referenceId && data.referenceItemId) {
          const existingMovement = get().movements.find(
            (m) =>
              m.referenceId === data.referenceId &&
              m.referenceItemId === data.referenceItemId &&
              m.referenceType === data.referenceType &&
              m.type === "adjustment"
          );
          if (existingMovement) {
            // Movement already exists for this reference+item - return existing to prevent duplicate
            return existingMovement;
          }
        }

        // IDEMPOTENCY CHECK 2: Check adjustment journal for this adjustmentId (from referenceItemId)
        const adjustmentId = data.referenceItemId;
        if (adjustmentId) {
          const journalEntry = get().adjustmentJournal.find((j) => j.adjustmentId === adjustmentId);
          if (journalEntry) {
            if (journalEntry.status === "completed") {
              // Journal says completed but movement not found - race recovery: create movement
              const existingMovement = get().movements.find(
                (m) =>
                  m.referenceId === data.referenceId &&
                  m.referenceItemId === data.referenceItemId &&
                  m.referenceType === data.referenceType &&
                  m.type === "adjustment"
              );
              if (existingMovement) {
                return existingMovement;
              }
              // Verify current stock matches expected target before creating movement
              const currentProduct = useProductStore.getState().getProduct(data.productId);
              const currentVariation = currentProduct?.variations.find(
                (v) => (data.variationId && v.id === data.variationId) || (!data.variationId && v.isDefault)
              );
              if (currentVariation && currentVariation.stock === journalEntry.targetStock) {
                const movement: StockMovement = {
                  id: generateId("mov"),
                  productId: data.productId,
                  productName: product.name,
                  variationId: data.variationId,
                  type: "adjustment",
                  quantity: journalEntry.targetStock - journalEntry.previousStock,
                  previousStock: journalEntry.previousStock,
                  newStock: journalEntry.targetStock,
                  previousReservedStock: variation.reservedStock,
                  newReservedStock: variation.reservedStock,
                  reason: data.reason,
                  referenceId: data.referenceId,
                  referenceItemId: data.referenceItemId,
                  referenceType: data.referenceType,
                  performedBy: data.performedBy,
                  performedByName: data.performedByName,
                  notes: data.notes,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };
                set((state) => ({ movements: [movement, ...state.movements] }));
                get().checkLowStock();
                return movement;
              }
              // Stock has diverged - conflict, don't auto-recover
              set((state) => ({
                adjustmentJournal: state.adjustmentJournal.map((j) =>
                  j.adjustmentId === adjustmentId
                    ? {
                        ...j,
                        status: "conflicted" as AdjustmentJournalStatus,
                        conflictDetails: `Stock diverged: expected ${journalEntry.targetStock}, found ${currentVariation?.stock ?? "unknown"}`,
                        updatedAt: new Date().toISOString(),
                      }
                    : j
                ),
              }));
              throw new Error(`Adjustment conflicted: stock was modified by another operation`);
            } else if (journalEntry.status === "pending") {
              // Pending entry from interrupted operation - attempt recovery with lock
              // Acquire mutation lock for this variation
              if (!get().acquireMutationLock(data.productId, data.variationId)) {
                throw new Error(`Could not acquire lock for variation ${variationKey}`);
              }
              try {
                // Re-verify product and variation exist
                const currentProduct = useProductStore.getState().getProduct(data.productId);
                if (!currentProduct) throw new Error("Product not found during recovery");

                const currentVariation = currentProduct.variations.find(
                  (v) => (data.variationId && v.id === data.variationId) || (!data.variationId && v.isDefault)
                );
                if (!currentVariation) throw new Error("Variation not found during recovery");

                // CRITICAL: Check if stock has been modified since journal creation
                // Only proceed if current stock matches the journal's expected previousStock
                // OR if current stock already equals targetStock (idempotent)
                const currentStock = currentVariation.stock;
                if (currentStock !== journalEntry.previousStock && currentStock !== journalEntry.targetStock) {
                  // Stock has been modified by another operation - conflict
                  set((state) => ({
                    adjustmentJournal: state.adjustmentJournal.map((j) =>
                      j.adjustmentId === adjustmentId
                        ? {
                            ...j,
                            status: "conflicted" as AdjustmentJournalStatus,
                            conflictDetails: `Concurrent modification: expected previous=${journalEntry.previousStock}, found ${currentStock}`,
                            updatedAt: new Date().toISOString(),
                          }
                        : j
                    ),
                  }));
                  throw new Error(`Recovery conflicted: stock was modified by another operation (expected ${journalEntry.previousStock}, found ${currentStock})`);
                }

                // If already at target, just create movement and mark completed
                if (currentStock === journalEntry.targetStock) {
                  const movement: StockMovement = {
                    id: generateId("mov"),
                    productId: data.productId,
                    productName: product.name,
                    variationId: data.variationId,
                    type: "adjustment",
                    quantity: journalEntry.targetStock - journalEntry.previousStock,
                    previousStock: journalEntry.previousStock,
                    newStock: journalEntry.targetStock,
                    previousReservedStock: variation.reservedStock,
                    newReservedStock: variation.reservedStock,
                    reason: data.reason,
                    referenceId: data.referenceId,
                    referenceItemId: data.referenceItemId,
                    referenceType: data.referenceType,
                    performedBy: data.performedBy,
                    performedByName: data.performedByName,
                    notes: data.notes,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  };

                  set((state) => ({
                    movements: [movement, ...state.movements],
                    adjustmentJournal: state.adjustmentJournal.map((j) =>
                      j.adjustmentId === adjustmentId ? { ...j, status: "completed" as AdjustmentJournalStatus, updatedAt: new Date().toISOString() } : j
                    ),
                  }));

                  get().checkLowStock();
                  return movement;
                }

                // Apply stock update (set to targetStock)
                const variations = currentProduct.variations.map((v) =>
                  (data.variationId && v.id === data.variationId) || (!data.variationId && v.isDefault)
                    ? { ...v, stock: journalEntry.targetStock }
                    : v
                );
                useProductStore.getState().updateProduct(data.productId, { variations });

                const movement: StockMovement = {
                  id: generateId("mov"),
                  productId: data.productId,
                  productName: product.name,
                  variationId: data.variationId,
                  type: "adjustment",
                  quantity: journalEntry.targetStock - journalEntry.previousStock,
                  previousStock: journalEntry.previousStock,
                  newStock: journalEntry.targetStock,
                  previousReservedStock: variation.reservedStock,
                  newReservedStock: variation.reservedStock,
                  reason: data.reason,
                  referenceId: data.referenceId,
                  referenceItemId: data.referenceItemId,
                  referenceType: data.referenceType,
                  performedBy: data.performedBy,
                  performedByName: data.performedByName,
                  notes: data.notes,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };

                set((state) => ({
                  movements: [movement, ...state.movements],
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.adjustmentId === adjustmentId ? { ...j, status: "completed" as AdjustmentJournalStatus, updatedAt: new Date().toISOString() } : j
                  ),
                }));

                get().checkLowStock();
                return movement;
              } finally {
                get().releaseMutationLock(data.productId, data.variationId);
              }
            } else if (journalEntry.status === "failed" || journalEntry.status === "conflicted") {
              // Previously failed/conflicted - allow retry by removing entry and proceeding
              set((state) => ({
                adjustmentJournal: state.adjustmentJournal.filter((j) => j.adjustmentId !== adjustmentId),
              }));
            }
          }
        }

        // ACQUIRE MUTATION LOCK for this variation
        if (!get().acquireMutationLock(data.productId, data.variationId)) {
          throw new Error(`Could not acquire lock for variation ${variationKey}`);
        }

        try {
          // Write journal entry BEFORE mutating stock (write-ahead)
          if (adjustmentId) {
            const journalEntry: StockAdjustmentJournal = {
              id: generateId("adj-journal"),
              adjustmentId,
              productId: data.productId,
              variationId: data.variationId,
              sessionId: data.referenceId || "",
              itemId: adjustmentId.split("-").pop() || "",
              previousStock,        // Expected stock before this adjustment
              targetStock: newStock,
              status: "pending",
              performedBy: data.performedBy,
              performedByName: data.performedByName,
              reason: data.reason,
              notes: data.notes,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            set((state) => ({ adjustmentJournal: [journalEntry, ...state.adjustmentJournal] }));
          }

          // Update product stock
          const variations = product.variations.map((v) =>
            (data.variationId && v.id === data.variationId) || (!data.variationId && v.isDefault)
              ? { ...v, stock: newStock }
              : v
          );

          useProductStore.getState().updateProduct(data.productId, { variations });

          const movement: StockMovement = {
            id: generateId("mov"),
            productId: data.productId,
            productName: product.name,
            variationId: data.variationId,
            type: "adjustment",
            quantity,
            previousStock,
            newStock,
            previousReservedStock: variation.reservedStock,
            newReservedStock: variation.reservedStock,
            reason: data.reason,
            referenceId: data.referenceId,
            referenceItemId: data.referenceItemId,
            referenceType: data.referenceType,
            performedBy: data.performedBy,
            performedByName: data.performedByName,
            notes: data.notes,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({ movements: [movement, ...state.movements] }));

          // Mark journal entry as completed
          if (adjustmentId) {
            set((state) => ({
              adjustmentJournal: state.adjustmentJournal.map((j) =>
                j.adjustmentId === adjustmentId ? { ...j, status: "completed" as AdjustmentJournalStatus, updatedAt: new Date().toISOString() } : j
              ),
            }));
          }

          // Check low stock after update
          get().checkLowStock();

          return movement;
        } finally {
          // RELEASE MUTATION LOCK
          get().releaseMutationLock(data.productId, data.variationId);
        }
      },

      // Adjustment Journal Actions
      getAdjustmentJournal: (filters) => {
        let journal = get().adjustmentJournal;
        if (filters?.adjustmentId) {
          journal = journal.filter((j) => j.adjustmentId === filters.adjustmentId);
        }
        if (filters?.status) {
          journal = journal.filter((j) => j.status === filters.status);
        }
        return journal.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      recoverPendingAdjustments: () => {
        // Prevent concurrent recovery runs
        if (get().recoveryLock) {
          return { recovered: 0, failed: 0, conflicted: 0 };
        }
        set({ recoveryLock: true });

        try {
          // Wait for product store hydration before attempting recovery
          // This prevents race conditions during app startup
          // Note: We can't await here since this is a sync function, but we check hydrated flag
          const productStore = useProductStore.getState();
          if (!productStore.hydrated) {
            return { recovered: 0, failed: 0, conflicted: 0 };
          }

          const pendingEntries = get().adjustmentJournal.filter((j) => j.status === "pending");
          let recovered = 0;
          let failed = 0;
          let conflicted = 0;

          for (const entry of pendingEntries) {
            // Acquire mutation lock for this variation during recovery
            const variationKey = `${entry.productId}:${entry.variationId || "default"}`;
            if (!get().acquireMutationLock(entry.productId, entry.variationId)) {
              // Could not acquire lock - another operation in progress, skip this entry
              conflicted++;
              continue;
            }

            try {
              const product = useProductStore.getState().getProduct(entry.productId);
              if (!product) {
                set((state) => ({
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id ? { ...j, status: "failed" as AdjustmentJournalStatus, error: "Product not found", updatedAt: new Date().toISOString() } : j
                  ),
                }));
                failed++;
                continue;
              }

              const variation = entry.variationId
                ? product.variations.find((v) => v.id === entry.variationId)
                : product.variations.find((v) => v.isDefault);

              if (!variation) {
                set((state) => ({
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id ? { ...j, status: "failed" as AdjustmentJournalStatus, error: "Variation not found", updatedAt: new Date().toISOString() } : j
                  ),
                }));
                failed++;
                continue;
              }

              // Validation: resulting physical stock cannot be negative
              if (entry.targetStock < 0) {
                set((state) => ({
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id ? { ...j, status: "failed" as AdjustmentJournalStatus, error: `Target stock would be negative (${entry.targetStock})`, updatedAt: new Date().toISOString() } : j
                  ),
                }));
                failed++;
                continue;
              }

              // Validation: resulting physical stock cannot be below reserved stock
              if (entry.targetStock < variation.reservedStock) {
                set((state) => ({
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id ? { ...j, status: "failed" as AdjustmentJournalStatus, error: `Target stock (${entry.targetStock}) below reserved stock (${variation.reservedStock})`, updatedAt: new Date().toISOString() } : j
                  ),
                }));
                failed++;
                continue;
              }

              // CRITICAL: Check if stock has been modified since journal creation
              // Only proceed if current stock matches the journal's expected previousStock
              // OR if current stock already equals targetStock (idempotent)
              const currentStock = variation.stock;
              if (currentStock !== entry.previousStock && currentStock !== entry.targetStock) {
                // Stock has been modified by another operation - conflict
                set((state) => ({
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id
                      ? {
                          ...j,
                          status: "conflicted" as AdjustmentJournalStatus,
                          conflictDetails: `Concurrent modification during recovery: expected previous=${entry.previousStock}, found ${currentStock}`,
                          updatedAt: new Date().toISOString(),
                        }
                      : j
                  ),
                }));
                conflicted++;
                continue;
              }

              // Check if movement already exists (race condition recovery)
              // First check by referenceItemId (new format)
              let existingMovement = get().movements.find(
                (m) =>
                  m.referenceId === entry.sessionId &&
                  m.referenceItemId === entry.adjustmentId &&
                  m.referenceType === "stock-count" &&
                  m.type === "adjustment"
              );

              // LEGACY COMPATIBILITY: If no referenceItemId match, try matching by
              // referenceId + referenceType + productId + variationId + timestamp proximity
              // (within 5 minutes of journal creation)
              if (!existingMovement && entry.adjustmentId) {
                const journalTime = new Date(entry.createdAt).getTime();
                existingMovement = get().movements.find((m) => {
                  if (
                    m.referenceId === entry.sessionId &&
                    m.referenceType === "stock-count" &&
                    m.type === "adjustment" &&
                    m.productId === entry.productId &&
                    m.variationId === entry.variationId
                  ) {
                    const movementTime = new Date(m.createdAt).getTime();
                    return Math.abs(movementTime - journalTime) < 5 * 60 * 1000; // 5 minutes
                  }
                  return false;
                });
              }

              if (existingMovement) {
                // Movement exists, just mark journal completed
                set((state) => ({
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id ? { ...j, status: "completed" as AdjustmentJournalStatus, updatedAt: new Date().toISOString() } : j
                  ),
                }));
                recovered++;
                continue;
              }

              // If already at target, just create movement and mark completed
              if (currentStock === entry.targetStock) {
                const movement: StockMovement = {
                  id: generateId("mov"),
                  productId: entry.productId,
                  productName: product.name,
                  variationId: entry.variationId,
                  type: "adjustment",
                  quantity: entry.targetStock - entry.previousStock,
                  previousStock: entry.previousStock,
                  newStock: entry.targetStock,
                  previousReservedStock: variation.reservedStock,
                  newReservedStock: variation.reservedStock,
                  reason: entry.reason,
                  referenceId: entry.sessionId,
                  referenceItemId: entry.adjustmentId,
                  referenceType: "stock-count",
                  performedBy: entry.performedBy,
                  performedByName: entry.performedByName,
                  notes: entry.notes,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };

                set((state) => ({
                  movements: [movement, ...state.movements],
                  adjustmentJournal: state.adjustmentJournal.map((j) =>
                    j.id === entry.id ? { ...j, status: "completed" as AdjustmentJournalStatus, updatedAt: new Date().toISOString() } : j
                  ),
                }));

                get().checkLowStock();
                recovered++;
                continue;
              }

              // Apply stock update (idempotent: setting to targetStock)
              const variations = product.variations.map((v) =>
                (entry.variationId && v.id === entry.variationId) || (!entry.variationId && v.isDefault)
                  ? { ...v, stock: entry.targetStock }
                  : v
              );
              useProductStore.getState().updateProduct(entry.productId, { variations });

              // Create the missing movement
              const movement: StockMovement = {
                id: generateId("mov"),
                productId: entry.productId,
                productName: product.name,
                variationId: entry.variationId,
                type: "adjustment",
                quantity: entry.targetStock - entry.previousStock,
                previousStock: entry.previousStock,
                newStock: entry.targetStock,
                previousReservedStock: variation.reservedStock,
                newReservedStock: variation.reservedStock,
                reason: entry.reason,
                referenceId: entry.sessionId,
                referenceItemId: entry.adjustmentId,
                referenceType: "stock-count",
                performedBy: entry.performedBy,
                performedByName: entry.performedByName,
                notes: entry.notes,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };

              set((state) => ({
                movements: [movement, ...state.movements],
                adjustmentJournal: state.adjustmentJournal.map((j) =>
                  j.id === entry.id ? { ...j, status: "completed" as AdjustmentJournalStatus, updatedAt: new Date().toISOString() } : j
                ),
              }));

              get().checkLowStock();
              recovered++;
            } catch (e) {
              const errorMsg = e instanceof Error ? e.message : "Recovery failed";
              set((state) => ({
                adjustmentJournal: state.adjustmentJournal.map((j) =>
                  j.id === entry.id ? { ...j, status: "failed" as AdjustmentJournalStatus, error: errorMsg, updatedAt: new Date().toISOString() } : j
                ),
              }));
              failed++;
            } finally {
              // Release mutation lock
              get().releaseMutationLock(entry.productId, entry.variationId);
            }
          }

          return { recovered, failed, conflicted };
        } finally {
          set({ recoveryLock: false });
        }
      },

      // Stock Reservation System
      reserveStock: (productId, variationId, quantity, referenceId, referenceType, performedBy, performedByName) => {
        const product = useProductStore.getState().getProduct(productId);
        if (!product) return false;

        const variation = variationId
          ? product.variations.find((v) => v.id === variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) return false;

        const availableForReservation = variation.stock - variation.reservedStock;
        if (availableForReservation < quantity) {
          return false; // Cannot reserve more than available
        }

        const variationKey = `${productId}:${variationId || "default"}`;

        // ACQUIRE MUTATION LOCK
        if (!get().acquireMutationLock(productId, variationId)) {
          throw new Error(`Could not acquire lock for variation ${variationKey}`);
        }

        try {
          // Update reserved stock in product
          const variations = product.variations.map((v) => {
            if ((variationId && v.id === variationId) || (!variationId && v.isDefault)) {
              return { ...v, reservedStock: v.reservedStock + quantity };
            }
            return v;
          });

          useProductStore.getState().updateProduct(productId, { variations });

          // Record movement
          const movement: StockMovement = {
            id: generateId("mov"),
            productId,
            productName: product.name,
            variationId,
            type: "reservation",
            quantity,
            previousStock: variation.stock,
            newStock: variation.stock,
            previousReservedStock: variation.reservedStock,
            newReservedStock: variation.reservedStock + quantity,
            reason: `Reserved for ${referenceType}: ${referenceId}`,
            referenceId,
            referenceType,
            performedBy,
            performedByName,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({ movements: [movement, ...state.movements] }));
          return true;
        } finally {
          // RELEASE MUTATION LOCK
          get().releaseMutationLock(productId, variationId);
        }
      },

      releaseStock: (productId, variationId, quantity, referenceId, referenceType, performedBy, performedByName) => {
        const product = useProductStore.getState().getProduct(productId);
        if (!product) return false;

        const variation = variationId
          ? product.variations.find((v) => v.id === variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) return false;
        if (variation.reservedStock < quantity) return false;

        const variationKey = `${productId}:${variationId || "default"}`;

        // ACQUIRE MUTATION LOCK
        if (!get().acquireMutationLock(productId, variationId)) {
          throw new Error(`Could not acquire lock for variation ${variationKey}`);
        }

        try {
          // Update reserved stock in product
          const variations = product.variations.map((v) => {
            if ((variationId && v.id === variationId) || (!variationId && v.isDefault)) {
              return { ...v, reservedStock: v.reservedStock - quantity };
            }
            return v;
          });

          useProductStore.getState().updateProduct(productId, { variations });

          // Record movement
          const movement: StockMovement = {
            id: generateId("mov"),
            productId,
            productName: product.name,
            variationId,
            type: "release",
            quantity: -quantity,
            previousStock: variation.stock,
            newStock: variation.stock,
            previousReservedStock: variation.reservedStock,
            newReservedStock: variation.reservedStock - quantity,
            reason: `Released reservation for ${referenceType}: ${referenceId}`,
            referenceId,
            referenceType,
            performedBy,
            performedByName,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({ movements: [movement, ...state.movements] }));
          return true;
        } finally {
          // RELEASE MUTATION LOCK
          get().releaseMutationLock(productId, variationId);
        }
      },

      confirmReservation: (productId, variationId, quantity, referenceId, referenceType, performedBy, performedByName) => {
        const product = useProductStore.getState().getProduct(productId);
        if (!product) return false;

        const variation = variationId
          ? product.variations.find((v) => v.id === variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) return false;
        if (variation.reservedStock < quantity) return false;
        if (variation.stock < quantity) return false;

        const variationKey = `${productId}:${variationId || "default"}`;

        // ACQUIRE MUTATION LOCK
        if (!get().acquireMutationLock(productId, variationId)) {
          throw new Error(`Could not acquire lock for variation ${variationKey}`);
        }

        try {
          // Update both physical and reserved stock
          const variations = product.variations.map((v) => {
            if ((variationId && v.id === variationId) || (!variationId && v.isDefault)) {
              return {
                ...v,
                stock: v.stock - quantity,
                reservedStock: v.reservedStock - quantity,
              };
            }
            return v;
          });

          useProductStore.getState().updateProduct(productId, { variations });

          // Record movement
          const movement: StockMovement = {
            id: generateId("mov"),
            productId,
            productName: product.name,
            variationId,
            type: "in", // Negative adjustment for delivery completion
            quantity: -quantity,
            previousStock: variation.stock,
            newStock: variation.stock - quantity,
            previousReservedStock: variation.reservedStock,
            newReservedStock: variation.reservedStock - quantity,
            reason: `Delivery confirmed for ${referenceType}: ${referenceId}`,
            referenceId,
            referenceType,
            performedBy,
            performedByName,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({ movements: [movement, ...state.movements] }));

          // Check low stock after update
          get().checkLowStock();

          return true;
        } finally {
          // RELEASE MUTATION LOCK
          get().releaseMutationLock(productId, variationId);
        }
      },

      // Stock Counting actions
      getStockCountSessions: () => get().stockCountSessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

      getStockCountSession: (id) => get().stockCountSessions.find((s) => s.id === id),

      createStockCountSession: (data) => {
        const productsToCount = data.productIds || useProductStore.getState().products.map((p) => p.id);

        const items: StockCountItem[] = productsToCount.flatMap((productId) => {
          const product = useProductStore.getState().getProduct(productId);
          if (!product) return [];

          return product.variations.map((v) => ({
            id: generateId("count-item"),
            productId: product.id,
            productName: product.name,
            variationId: v.id,
            variationName: v.name,
            systemStock: v.stock,
            systemReservedStock: v.reservedStock,
            countedStock: 0,
            discrepancy: 0,
            status: "pending" as const,
          }));
        });

        const session: StockCountSession = {
          id: generateId("count"),
          name: data.name,
          status: "draft",
          scheduledAt: data.scheduledAt,
          assignedTo: data.assignedTo,
          items,
          totalItems: items.length,
          countedItems: 0,
          discrepancies: 0,
          adjustmentsApplied: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({ stockCountSessions: [session, ...state.stockCountSessions] }));
        return session;
      },

      startStockCount: (sessionId) => {
        const session = get().getStockCountSession(sessionId);
        if (!session || session.status !== "draft") return false;

        set((state) => ({
          stockCountSessions: state.stockCountSessions.map((s) =>
            s.id === sessionId ? { ...s, status: "in-progress", startedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : s
          ),
        }));
        return true;
      },

      recordCount: (sessionId, itemId: string, countedStock: number, countedBy: string, notes?: string) => {
        const session = get().getStockCountSession(sessionId);
        if (!session || session.status !== "in-progress") return false;

        const itemIndex = session.items.findIndex((i) => i.id === itemId);
        if (itemIndex === -1) return false;

        const item = session.items[itemIndex];
        const discrepancy = countedStock - item.systemStock;

        const updatedItems = [...session.items];
        updatedItems[itemIndex] = {
          ...item,
          countedStock,
          discrepancy,
          status: discrepancy === 0 ? "counted" : "discrepancy",
          countedBy,
          countedAt: new Date().toISOString(),
          notes,
        };

        const countedItems = updatedItems.filter((i) => i.status !== "pending").length;
        const discrepancies = updatedItems.filter((i) => i.discrepancy !== 0).length;

        set((state) => ({
          stockCountSessions: state.stockCountSessions.map((s) =>
            s.id === sessionId ? { ...s, items: updatedItems, countedItems, discrepancies, updatedAt: new Date().toISOString() } : s
          ),
        }));
        return true;
      },

      completeStockCount: (sessionId) => {
        const session = get().getStockCountSession(sessionId);
        if (!session || session.status !== "in-progress") return false;

        set((state) => ({
          stockCountSessions: state.stockCountSessions.map((s) =>
            s.id === sessionId ? { ...s, status: "completed", completedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : s
          ),
        }));
        return true;
      },

      cancelStockCount: (sessionId) => {
        const session = get().getStockCountSession(sessionId);
        if (!session || session.status === "completed") return false;

        set((state) => ({
          stockCountSessions: state.stockCountSessions.map((s) =>
            s.id === sessionId ? { ...s, status: "cancelled", updatedAt: new Date().toISOString() } : s
          ),
        }));
        return true;
      },

      applyCountAdjustments: (sessionId, performedBy, performedByName) => {
        const session = get().getStockCountSession(sessionId);
        if (!session || session.status !== "completed") return { success: 0, errors: ["Session not completed"] };
        // Allow retry for partially applied sessions - don't block on adjustmentsApplied
        // The idempotency check in recordAdjustment will prevent duplicate movements

        const discrepancies = session.items.filter((i) => i.discrepancy !== 0);
        const results: { itemId: string; productName: string; variationName: string; success: boolean; error?: string }[] = [];

        // First pass: validate all adjustments can be applied (check constraints without mutating state)
        const validationErrors: string[] = [];
        const productStore = useProductStore.getState();

        for (const item of discrepancies) {
          const product = productStore.getProduct(item.productId);
          if (!product) {
            validationErrors.push(`${item.productName} (${item.variationName || "default"}): Product not found`);
            continue;
          }

          const variation = item.variationId
            ? product.variations.find((v) => v.id === item.variationId)
            : product.variations.find((v) => v.isDefault);

          if (!variation) {
            validationErrors.push(`${item.productName} (${item.variationName || "default"}): Variation not found`);
            continue;
          }

          // Validation: resulting physical stock cannot be negative
          if (item.countedStock < 0) {
            validationErrors.push(`${item.productName} (${item.variationName || "default"}): Invalid adjustment: resulting stock would be negative (${item.countedStock})`);
            continue;
          }

          // Validation: resulting physical stock cannot be below reserved stock
          if (item.countedStock < variation.reservedStock) {
            validationErrors.push(
              `${item.productName} (${item.variationName || "default"}): Invalid adjustment: resulting stock (${item.countedStock}) cannot be below reserved stock (${variation.reservedStock})`
            );
            continue;
          }
        }

        // If any validation failed, return early without applying any adjustments
        if (validationErrors.length > 0) {
          return { success: 0, errors: validationErrors };
        }

        // Second pass: apply all adjustments (all validations passed)
        let success = 0;
        const applyErrors: string[] = [];
        const updatedItems = [...session.items];

        for (const item of discrepancies) {
          const itemIndex = updatedItems.findIndex((i) => i.id === item.id);
          if (itemIndex === -1) continue;

          // SKIP already-applied items (idempotency for retry)
          if (updatedItems[itemIndex].adjustmentStatus === "applied") {
            success++;
            results.push({ itemId: item.id, productName: item.productName, variationName: item.variationName || "default", success: true });
            continue;
          }

          // Generate stable idempotency key if not present
          const adjustmentId = item.adjustmentId || `${session.id}-${item.id}`;

          try {
            const _movement = useInventoryStore.getState().recordAdjustment({
              productId: item.productId,
              variationId: item.variationId,
              newQuantity: item.countedStock,
              reason: `Stock count adjustment: ${session.name}`,
              referenceId: session.id,
              referenceItemId: adjustmentId,
              referenceType: "stock-count",
              performedBy,
              performedByName,
              notes: item.notes,
            });

            // Update item status to track adjustment
            updatedItems[itemIndex] = {
              ...updatedItems[itemIndex],
              adjustmentId, // persist the idempotency key
              status: "adjusted",
              adjustmentStatus: "applied",
              adjustmentError: undefined,
            };
            success++;
            results.push({ itemId: item.id, productName: item.productName, variationName: item.variationName || "default", success: true });
          } catch (e) {
            const errorMsg = e instanceof Error ? e.message : "Failed";
            updatedItems[itemIndex] = {
              ...updatedItems[itemIndex],
              adjustmentStatus: "failed",
              adjustmentError: errorMsg,
            };
            applyErrors.push(`${item.productName} (${item.variationName || "default"}): ${errorMsg}`);
            results.push({ itemId: item.id, productName: item.productName, variationName: item.variationName || "default", success: false, error: errorMsg });
          }
        }

        // Only mark session as fully applied if ALL discrepancies were successfully adjusted
        const allApplied = success === discrepancies.length && applyErrors.length === 0;

        set((state) => ({
          stockCountSessions: state.stockCountSessions.map((s) =>
            s.id === sessionId
              ? { ...s, items: updatedItems, adjustmentsApplied: allApplied, updatedAt: new Date().toISOString() }
              : s
          ),
        }));

        return { success, errors: applyErrors, results };
      },

      getDiscrepancyReport: (sessionId) => {
        const session = get().getStockCountSession(sessionId);
        if (!session) return null;

        const totalExpected = session.items.reduce((sum, i) => sum + i.systemStock, 0);
        const totalCounted = session.items.reduce((sum, i) => sum + i.countedStock, 0);

        return {
          expected: totalExpected,
          counted: totalCounted,
          discrepancy: totalCounted - totalExpected,
          items: session.items,
        };
      },

      // Low Stock Alerts
      getLowStockAlerts: (filters) => {
        let alerts = get().lowStockAlerts;
        if (filters?.acknowledged !== undefined) {
          alerts = alerts.filter((a) => a.acknowledged === filters.acknowledged);
        }
        if (filters?.severity) {
          alerts = alerts.filter((a) => a.severity === filters.severity);
        }
        return alerts.sort((a, b) => {
          if (a.severity !== b.severity) return a.severity === "critical" ? -1 : 1;
          return a.currentStock - b.currentStock;
        });
      },

      acknowledgeAlert: (productId, acknowledgedBy) => {
        set((state) => ({
          lowStockAlerts: state.lowStockAlerts.map((a) =>
            a.productId === productId ? { ...a, acknowledged: true, acknowledgedBy, acknowledgedAt: new Date().toISOString() } : a
          ),
        }));
        return true;
      },

      checkLowStock: () => {
        const products = useProductStore.getState().products;
        const newAlerts: LowStockAlert[] = [];

        products.forEach((product) => {
          const availableStock = product.availableStock ?? (product.totalStock ?? 0) - (product.totalReservedStock ?? 0);
          const threshold = product.lowStockThreshold;

          if (availableStock <= threshold && threshold > 0) {
            const existingAlert = get().lowStockAlerts.find((a) => a.productId === product.id && !a.acknowledged);
            const severity = availableStock === 0 ? "critical" : availableStock <= threshold * 0.5 ? "critical" : "warning";

            if (!existingAlert) {
              const alert: LowStockAlert = {
                productId: product.id,
                productName: product.name,
                sku: product.sku,
                currentStock: availableStock,
                threshold,
                severity,
                acknowledged: false,
              };
              newAlerts.push(alert);
            } else if (existingAlert.severity !== severity) {
              // Update severity
              set((state) => ({
                lowStockAlerts: state.lowStockAlerts.map((a) =>
                  a.productId === product.id ? { ...a, severity, currentStock: availableStock } : a
                ),
              }));
            } else {
              // Update current stock
              set((state) => ({
                lowStockAlerts: state.lowStockAlerts.map((a) =>
                  a.productId === product.id ? { ...a, currentStock: availableStock } : a
                ),
              }));
            }
          } else {
            // Stock is above threshold, dismiss alert if exists
            const existingAlert = get().lowStockAlerts.find((a) => a.productId === product.id && !a.acknowledged);
            if (existingAlert) {
              set((state) => ({
                lowStockAlerts: state.lowStockAlerts.map((a) =>
                  a.productId === product.id ? { ...a, acknowledged: true, acknowledgedAt: new Date().toISOString() } : a
                ),
              }));
            }
          }
        });

        if (newAlerts.length > 0) {
          set((state) => ({ lowStockAlerts: [...newAlerts, ...state.lowStockAlerts] }));
        }

        return newAlerts;
      },

      dismissAlert: (productId) => {
        set((state) => ({
          lowStockAlerts: state.lowStockAlerts.filter((a) => a.productId !== productId),
        }));
        return true;
      },

      // Utility
      getProductStockSummary: (productId) => {
        const product = useProductStore.getState().getProduct(productId);
        if (!product) return null;

        const totalStock = product.totalStock ?? product.variations.reduce((sum, v) => sum + v.stock, 0);
        const totalReserved = product.totalReservedStock ?? product.variations.reduce((sum, v) => sum + v.reservedStock, 0);

        return {
          physical: totalStock,
          reserved: totalReserved,
          available: totalStock - totalReserved,
          threshold: product.lowStockThreshold,
        };
      },

      getTotalInventoryValue: () => {
        return useProductStore.getState().products.reduce((total, product) => {
          const value = product.variations.reduce((sum, v) => sum + v.stock * (v.cost || v.price * 0.8), 0);
          return total + value;
        }, 0);
      },

      getStockMovementStats: (startDate, endDate) => {
        const movements = get().getMovements({ startDate, endDate });
        const totalIn = movements.filter((m) => m.type === "in").reduce((sum, m) => sum + Math.abs(m.quantity), 0);
        const totalOut = movements.filter((m) => m.type === "out").reduce((sum, m) => sum + Math.abs(m.quantity), 0);
        const totalAdjustments = movements.filter((m) => m.type === "adjustment").reduce((sum, m) => sum + Math.abs(m.quantity), 0);
        const netChange = totalIn - totalOut;

        return { totalIn, totalOut, totalAdjustments, netChange };
      },

      // Coordination - Mutation Locks
      acquireMutationLock: (productId, variationId) => {
        const key = `${productId}:${variationId || "default"}`;
        const locks = get().mutationLocks;
        if (locks[key]) return false; // Already locked
        set((state) => ({
          mutationLocks: { ...state.mutationLocks, [key]: true },
        }));
        return true;
      },

      releaseMutationLock: (productId, variationId) => {
        const key = `${productId}:${variationId || "default"}`;
        set((state) => {
          const next = { ...state.mutationLocks };
          delete next[key];
          return { mutationLocks: next };
        });
      },

      // Coordination - Wait for product store hydration
      waitForProductStoreHydration: () => {
        return new Promise<void>((resolve) => {
          const checkHydrated = () => {
            const productStore = useProductStore.getState();
            if (productStore.hydrated) {
              resolve();
            } else {
              // Check again in next tick
              setTimeout(checkHydrated, 10);
            }
          };
          checkHydrated();
        });
      },
    }),
    {
      name: "rcs-inventory-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        movements: state.movements,
        stockCountSessions: state.stockCountSessions,
        lowStockAlerts: state.lowStockAlerts,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
          // Recover any pending adjustments after BOTH stores are hydrated
          // Use setTimeout to ensure state is fully initialized, then wait for product store
          setTimeout(async () => {
            try {
              // Wait for product store hydration to avoid race conditions
              await state.waitForProductStoreHydration();
              // Mark recovery as completed to prevent duplicate runs
              if (!state.recoveryCompleted) {
                state.recoverPendingAdjustments();
                state.recoveryCompleted = true;
              }
            } catch {
              // Ignore recovery errors during hydration
            }
          }, 0);
        }
      },
    }
  )
);

// Selectors
export const useStockMovements = (filters?: { productId?: string; type?: StockMovement["type"]; startDate?: string; endDate?: string; performedBy?: string }) =>
  useInventoryStore(useShallow((state) => state.getMovements(filters)));
export const useStockCountSessions = () => useInventoryStore(useShallow((state) => state.getStockCountSessions()));
export const useLowStockAlerts = (filters?: { acknowledged?: boolean; severity?: LowStockAlert["severity"] }) =>
  useInventoryStore(useShallow((state) => state.getLowStockAlerts(filters)));
export const useProductStockSummary = (productId: string) => useInventoryStore(useShallow((state) => state.getProductStockSummary(productId)));

export const useInventoryStoreHydrated = () =>
  useInventoryStore(useShallow((state) => state.hydrated));