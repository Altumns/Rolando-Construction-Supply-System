"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  StockMovement,
  StockCountSession,
  StockCountItem,
  LowStockAlert,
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
      },

      releaseStock: (productId, variationId, quantity, referenceId, referenceType, performedBy, performedByName) => {
        const product = useProductStore.getState().getProduct(productId);
        if (!product) return false;

        const variation = variationId
          ? product.variations.find((v) => v.id === variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) return false;
        if (variation.reservedStock < quantity) return false;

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

        const discrepancies = session.items.filter((i) => i.discrepancy !== 0);
        let success = 0;
        const errors: string[] = [];

        discrepancies.forEach((item) => {
          try {
            useInventoryStore.getState().recordAdjustment({
              productId: item.productId,
              variationId: item.variationId,
              newQuantity: item.countedStock,
              reason: `Stock count adjustment: ${session.name}`,
              referenceId: session.id,
              referenceType: "stock-count",
              performedBy,
              performedByName,
              notes: item.notes,
            });
            success++;
          } catch (e) {
            errors.push(`${item.productName} (${item.variationName || "default"}): ${e instanceof Error ? e.message : "Failed"}`);
          }
        });

        return { success, errors };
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