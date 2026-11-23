"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  CashRegister,
  CashTransaction,
  POSOrder,
} from "@/types/entities";
import { generateId } from "@/lib/utils";

interface CashRegisterState {
  // State
  registers: CashRegister[];
  hydrated: boolean;

  // Actions - Register lifecycle
  createRegister: (data: { registerNumber: string; name: string; location?: string }) => CashRegister;
  openRegister: (registerId: string, openingCash: number, openedBy: string, openedByName: string) => CashRegister | null;
  closeRegister: (registerId: string, closingCash: number, closedBy: string, closedByName: string) => CashRegister | null;

  // Actions - Cash operations
  addCash: (registerId: string, amount: number, description: string, performedBy: string, performedByName: string, referenceId?: string, referenceType?: "pos-order" | "expense" | "manual") => CashTransaction | null;
  withdrawCash: (registerId: string, amount: number, description: string, performedBy: string, performedByName: string, referenceId?: string, referenceType?: "pos-order" | "expense" | "manual") => CashTransaction | null;

  // Actions - Sales/Refunds integration
  recordSale: (registerId: string, order: POSOrder) => void;
  recordRefund: (registerId: string, amount: number, description: string, performedBy: string, performedByName: string, referenceId: string) => void;

  // Selectors
  getRegister: (id: string) => CashRegister | undefined;
  getOpenRegister: () => CashRegister | null;
  getRegisterHistory: (registerId: string, filters?: { startDate?: string; endDate?: string; type?: CashTransaction["type"] }) => CashTransaction[];
  getDiscrepancy: (registerId: string) => number;
}

export const useCashRegisterStore = create<CashRegisterState>()(
  persist(
    (set, get) => ({
      // Initial state
      registers: [],
      hydrated: false,

      // Register lifecycle
      createRegister: (data) => {
        const newRegister: CashRegister = {
          id: generateId("reg"),
          registerNumber: data.registerNumber,
          name: data.name,
          location: data.location,
          isActive: true,
          openingCash: 0,
          currentCash: 0,
          expectedCash: 0,
          cashAdditions: [],
          cashWithdrawals: [],
          sales: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ registers: [...state.registers, newRegister] }));
        return newRegister;
      },

      openRegister: (registerId, openingCash, openedBy, openedByName) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register) return null;
        if (register.openedAt && !register.closedAt) return null; // Already open

        const now = new Date().toISOString();
        const openingTransaction: CashTransaction = {
          id: generateId("txn"),
          registerId,
          type: "addition",
          amount: openingCash,
          description: "Opening cash float",
          performedBy: openedBy,
          performedByName: openedByName,
          referenceType: "manual",
          createdAt: now,
          updatedAt: now,
        };

        const updatedRegister: CashRegister = {
          ...register,
          openingCash,
          currentCash: openingCash,
          expectedCash: openingCash,
          cashAdditions: [openingTransaction],
          cashWithdrawals: [],
          sales: [],
          openedAt: now,
          openedBy,
          closedAt: undefined,
          closedBy: undefined,
          closingCash: undefined,
          discrepancy: undefined,
          updatedAt: now,
        };

        set((state) => ({
          registers: state.registers.map((r) => (r.id === registerId ? updatedRegister : r)),
        }));
        return updatedRegister;
      },

      closeRegister: (registerId, closingCash, closedBy, closedByName) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register) return null;
        if (!register.openedAt || register.closedAt) return null; // Not open or already closed

        const now = new Date().toISOString();
        const expectedCash = register.expectedCash;
        const discrepancy = closingCash - expectedCash;

        const closingTransaction: CashTransaction = {
          id: generateId("txn"),
          registerId,
          type: "addition", // Closing count is recorded as addition for audit trail
          amount: closingCash,
          description: `Closing cash count (expected: ${formatCurrency(expectedCash)}, discrepancy: ${formatCurrency(discrepancy)})`,
          performedBy: closedBy,
          performedByName: closedByName,
          referenceType: "manual",
          createdAt: now,
          updatedAt: now,
        };

        const updatedRegister: CashRegister = {
          ...register,
          closingCash,
          currentCash: closingCash,
          discrepancy,
          cashAdditions: [...register.cashAdditions, closingTransaction],
          closedAt: now,
          closedBy,
          updatedAt: now,
        };

        set((state) => ({
          registers: state.registers.map((r) => (r.id === registerId ? updatedRegister : r)),
        }));
        return updatedRegister;
      },

      // Cash operations
      addCash: (registerId, amount, description, performedBy, performedByName, referenceId, referenceType) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register || !register.openedAt || register.closedAt) return null;

        const now = new Date().toISOString();
        const transaction: CashTransaction = {
          id: generateId("txn"),
          registerId,
          type: "addition",
          amount,
          description,
          referenceId,
          referenceType,
          performedBy,
          performedByName,
          createdAt: now,
          updatedAt: now,
        };

        const updatedRegister: CashRegister = {
          ...register,
          currentCash: register.currentCash + amount,
          expectedCash: register.expectedCash + amount,
          cashAdditions: [...register.cashAdditions, transaction],
          updatedAt: now,
        };

        set((state) => ({
          registers: state.registers.map((r) => (r.id === registerId ? updatedRegister : r)),
        }));
        return transaction;
      },

      withdrawCash: (registerId, amount, description, performedBy, performedByName, referenceId, referenceType) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register || !register.openedAt || register.closedAt) return null;
        if (register.currentCash < amount) return null; // Insufficient cash

        const now = new Date().toISOString();
        const transaction: CashTransaction = {
          id: generateId("txn"),
          registerId,
          type: "withdrawal",
          amount,
          description,
          referenceId,
          referenceType,
          performedBy,
          performedByName,
          createdAt: now,
          updatedAt: now,
        };

        const updatedRegister: CashRegister = {
          ...register,
          currentCash: register.currentCash - amount,
          expectedCash: register.expectedCash - amount,
          cashWithdrawals: [...register.cashWithdrawals, transaction],
          updatedAt: now,
        };

        set((state) => ({
          registers: state.registers.map((r) => (r.id === registerId ? updatedRegister : r)),
        }));
        return transaction;
      },

      // Sales integration
      recordSale: (registerId, order) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register || !register.openedAt || register.closedAt) return;

        const now = new Date().toISOString();

        // Separate cash and non-cash payments
        const cashPayments = order.payments.filter((p) => p.method === "cash");
        const nonCashPayments = order.payments.filter((p) => p.method !== "cash");

        const cashTotal = cashPayments.reduce((sum, p) => sum + p.amount, 0);

        // Create cash transaction for cash portion
        const transactions: CashTransaction[] = [];

        if (cashTotal > 0) {
          transactions.push({
            id: generateId("txn"),
            registerId,
            type: "sale",
            amount: cashTotal,
            description: `POS Sale: ${order.orderNumber} (cash)`,
            referenceId: order.id,
            referenceType: "pos-order",
            performedBy: order.cashierId,
            performedByName: order.cashierName,
            createdAt: order.createdAt,
            updatedAt: now,
          });
        }

        // Create transactions for non-cash payments (tracked but don't affect physical cash)
        for (const payment of nonCashPayments) {
          transactions.push({
            id: generateId("txn"),
            registerId,
            type: "sale",
            amount: payment.amount,
            description: `POS Sale: ${order.orderNumber} (${payment.method})`,
            referenceId: order.id,
            referenceType: "pos-order",
            performedBy: order.cashierId,
            performedByName: order.cashierName,
            createdAt: order.createdAt,
            updatedAt: now,
          });
        }

        const updatedRegister: CashRegister = {
          ...register,
          currentCash: register.currentCash + cashTotal,
          expectedCash: register.expectedCash + cashTotal,
          cashAdditions: [...register.cashAdditions, ...transactions],
          sales: [order, ...register.sales],
          updatedAt: now,
        };

        set((state) => ({
          registers: state.registers.map((r) => (r.id === registerId ? updatedRegister : r)),
        }));
      },

      recordRefund: (registerId, amount, description, performedBy, performedByName, referenceId) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register || !register.openedAt || register.closedAt) return;

        const now = new Date().toISOString();
        const transaction: CashTransaction = {
          id: generateId("txn"),
          registerId,
          type: "refund",
          amount,
          description,
          referenceId,
          referenceType: "pos-order",
          performedBy,
          performedByName,
          createdAt: now,
          updatedAt: now,
        };

        const updatedRegister: CashRegister = {
          ...register,
          currentCash: register.currentCash - amount,
          expectedCash: register.expectedCash - amount,
          cashWithdrawals: [...register.cashWithdrawals, transaction], // Refunds tracked as withdrawals for cash balance
          updatedAt: now,
        };

        set((state) => ({
          registers: state.registers.map((r) => (r.id === registerId ? updatedRegister : r)),
        }));
      },

      // Selectors
      getRegister: (id) => get().registers.find((r) => r.id === id),

      getOpenRegister: () => get().registers.find((r) => r.openedAt && !r.closedAt) || null,

      getRegisterHistory: (registerId, filters) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register) return [];

        let transactions = [
          ...register.cashAdditions,
          ...register.cashWithdrawals,
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        if (filters?.startDate) {
          transactions = transactions.filter((t) => t.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
          transactions = transactions.filter((t) => t.createdAt <= filters.endDate!);
        }
        if (filters?.type) {
          transactions = transactions.filter((t) => t.type === filters.type);
        }

        return transactions;
      },

      getDiscrepancy: (registerId) => {
        const register = get().registers.find((r) => r.id === registerId);
        if (!register) return 0;
        if (register.closingCash !== undefined) {
          return register.closingCash - register.expectedCash;
        }
        return register.currentCash - register.expectedCash;
      },
    }),
    {
      name: "rcs-cash-register-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        registers: state.registers,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
        }
      },
    }
  )
);

// Import formatCurrency for use in closeRegister
import { formatCurrency } from "@/lib/utils";

// Selectors
export const useCashRegisters = () =>
  useCashRegisterStore(useShallow((state) => state.registers));

export const useCashRegister = (id: string) =>
  useCashRegisterStore(useShallow((state) => state.getRegister(id)));

export const useOpenCashRegister = () =>
  useCashRegisterStore(useShallow((state) => state.getOpenRegister()));

export const useCashRegisterHistory = (registerId: string, filters?: { startDate?: string; endDate?: string; type?: CashTransaction["type"] }) =>
  useCashRegisterStore(useShallow((state) => state.getRegisterHistory(registerId, filters)));

export const useCashDiscrepancy = (registerId: string) =>
  useCashRegisterStore(useShallow((state) => state.getDiscrepancy(registerId)));

export const useCashRegisterStoreHydrated = () =>
  useCashRegisterStore(useShallow((state) => state.hydrated));