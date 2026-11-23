"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  ActivityLog,
  ActivityAction,
  ActivityEntityType,
  UserRole,
} from "@/types/entities";
import { generateId } from "@/lib/utils";

interface ActivityLogState {
  logs: ActivityLog[];
  maxLogs: number; // Limit to prevent localStorage bloat

  // Actions
  addLog: (log: Omit<ActivityLog, "id" | "createdAt" | "updatedAt">) => ActivityLog;
  getLogs: (filters?: {
    userId?: string;
    userRole?: UserRole;
    action?: ActivityAction;
    entityType?: ActivityEntityType;
    entityId?: string;
    severity?: "info" | "warning" | "critical";
    startDate?: string;
    endDate?: string;
    search?: string;
  }) => ActivityLog[];
  getLog: (id: string) => ActivityLog | undefined;
  clearOldLogs: (olderThanDays: number) => number;
  exportLogs: () => ActivityLog[];

  hydrated: boolean;
}

const INITIAL_LOGS: ActivityLog[] = [
  {
    id: "log-1",
    userId: "user-owner-1",
    userName: "Owner Admin",
    userRole: "owner",
    action: "created",
    entityType: "product",
    entityId: "prod-1",
    entityName: "Portland Cement 40kg",
    description: "Created product: Portland Cement 40kg",
    beforeValues: {},
    afterValues: { name: "Portland Cement 40kg", basePrice: 280, categoryId: "cat-1" },
    severity: "info",
    createdAt: "2024-12-01T08:00:00Z",
    updatedAt: "2024-12-01T08:00:00Z",
  },
  {
    id: "log-2",
    userId: "user-owner-1",
    userName: "Owner Admin",
    userRole: "owner",
    action: "updated",
    entityType: "product",
    entityId: "prod-1",
    entityName: "Portland Cement 40kg",
    description: "Updated price: ₱280 → ₱295",
    beforeValues: { basePrice: 280 },
    afterValues: { basePrice: 295 },
    severity: "info",
    createdAt: "2024-12-10T10:00:00Z",
    updatedAt: "2024-12-10T10:00:00Z",
  },
  {
    id: "log-3",
    userId: "user-assistant-1",
    userName: "Maria Assistant",
    userRole: "assistant",
    action: "stock-in",
    entityType: "inventory",
    entityId: "mov-1",
    entityName: "Stock In - Portland Cement 40kg",
    description: "Stock in: 50 units of Portland Cement 40kg",
    beforeValues: { stock: 100 },
    afterValues: { stock: 150 },
    severity: "info",
    createdAt: "2024-12-12T09:00:00Z",
    updatedAt: "2024-12-12T09:00:00Z",
  },
  {
    id: "log-4",
    userId: "user-owner-1",
    userName: "Owner Admin",
    userRole: "owner",
    action: "approved",
    entityType: "online-order",
    entityId: "ORD-2024-045",
    entityName: "Order ORD-2024-045",
    description: "Approved online order ORD-2024-045",
    beforeValues: { status: "pending" },
    afterValues: { status: "approved", approvedBy: "user-owner-1", approvedAt: "2024-12-14T08:00:00Z" },
    severity: "info",
    createdAt: "2024-12-14T08:00:00Z",
    updatedAt: "2024-12-14T08:00:00Z",
  },
  {
    id: "log-5",
    userId: "user-driver-1",
    userName: "Juan Reyes",
    userRole: "driver",
    action: "delivered",
    entityType: "delivery",
    entityId: "DEL-2024-014",
    entityName: "Delivery DEL-2024-014",
    description: "Completed delivery DEL-2024-014 to Juan Dela Cruz",
    beforeValues: { status: "on-delivery" },
    afterValues: { status: "delivered", completedAt: "2024-12-14T11:30:00Z" },
    severity: "info",
    createdAt: "2024-12-14T11:30:00Z",
    updatedAt: "2024-12-14T11:30:00Z",
  },
  {
    id: "log-6",
    userId: "user-owner-1",
    userName: "Owner Admin",
    userRole: "owner",
    action: "created",
    entityType: "expense",
    entityId: "exp-1",
    entityName: "Office Rent - December",
    description: "Created and paid expense: Office Rent - December (₱25,000)",
    beforeValues: {},
    afterValues: { name: "Office Rent - December", amount: 25000, status: "paid" },
    severity: "info",
    createdAt: "2024-12-01T09:00:00Z",
    updatedAt: "2024-12-01T09:00:00Z",
  },
  {
    id: "log-7",
    userId: "user-owner-1",
    userName: "Owner Admin",
    userRole: "owner",
    action: "updated",
    entityType: "user",
    entityId: "user-assistant-1",
    entityName: "Maria Assistant",
    description: "Updated permissions for Maria Assistant",
    beforeValues: { permissions: ["view_products", "process_pos"] },
    afterValues: { permissions: ["view_products", "process_pos", "record_stock_in", "record_stock_out"] },
    severity: "warning",
    createdAt: "2024-12-05T14:00:00Z",
    updatedAt: "2024-12-05T14:00:00Z",
  },
  {
    id: "log-8",
    userId: "user-assistant-1",
    userName: "Maria Assistant",
    userRole: "assistant",
    action: "refunded",
    entityType: "receipt",
    entityId: "ref-1",
    entityName: "Refund Request for ORD-2024-045",
    description: "Submitted refund request for Order ORD-2024-045 (₱1,200)",
    beforeValues: {},
    afterValues: { orderId: "ORD-2024-045", amount: 1200, reason: "Wrong item delivered" },
    severity: "info",
    createdAt: "2024-12-12T10:00:00Z",
    updatedAt: "2024-12-12T10:00:00Z",
  },
];

export const useActivityLogStore = create<ActivityLogState>()(
  persist(
    (set, get) => ({
      logs: INITIAL_LOGS,
      maxLogs: 5000,

      addLog: (data) => {
        const log: ActivityLog = {
          ...data,
          id: generateId("log"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => {
          const newLogs = [log, ...state.logs];
          // Trim if exceeding max
          if (newLogs.length > state.maxLogs) {
            return { logs: newLogs.slice(0, state.maxLogs) };
          }
          return { logs: newLogs };
        });
        return log;
      },

      getLogs: (filters) => {
        let logs = get().logs;
        if (filters?.userId) logs = logs.filter((l) => l.userId === filters.userId);
        if (filters?.userRole) logs = logs.filter((l) => l.userRole === filters.userRole);
        if (filters?.action) logs = logs.filter((l) => l.action === filters.action);
        if (filters?.entityType) logs = logs.filter((l) => l.entityType === filters.entityType);
        if (filters?.entityId) logs = logs.filter((l) => l.entityId === filters.entityId);
        if (filters?.severity) logs = logs.filter((l) => l.severity === filters.severity);
        if (filters?.startDate) logs = logs.filter((l) => l.createdAt >= filters.startDate!);
        if (filters?.endDate) logs = logs.filter((l) => l.createdAt <= filters.endDate!);
        if (filters?.search) {
          const q = filters.search.toLowerCase();
          logs = logs.filter(
            (l) =>
              l.entityName.toLowerCase().includes(q) ||
              l.description.toLowerCase().includes(q) ||
              l.userName.toLowerCase().includes(q) ||
              l.action.toLowerCase().includes(q)
          );
        }
        return logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      getLog: (id) => get().logs.find((l) => l.id === id),

      clearOldLogs: (olderThanDays) => {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - olderThanDays);
        const cutoffStr = cutoff.toISOString();
        let removed = 0;
        set((state) => {
          const filtered = state.logs.filter((l) => l.createdAt >= cutoffStr);
          removed = state.logs.length - filtered.length;
          return { logs: filtered };
        });
        return removed;
      },

      exportLogs: () => get().logs,

      hydrated: false,
    }),
    {
      name: "rcs-activity-log-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        logs: state.logs,
        maxLogs: state.maxLogs,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    }
  )
);

// Selectors
export const useActivityLogs = (filters?: {
  userId?: string;
  userRole?: UserRole;
  action?: ActivityAction;
  entityType?: ActivityEntityType;
  entityId?: string;
  severity?: "info" | "warning" | "critical";
  startDate?: string;
  endDate?: string;
  search?: string;
}) => useActivityLogStore(useShallow((state) => state.getLogs(filters)));

export const useActivityLog = (id: string) =>
  useActivityLogStore(useShallow((state) => state.getLog(id)));

export const useActivityLogStoreHydrated = () =>
  useActivityLogStore(useShallow((state) => state.hydrated));