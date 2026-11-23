"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  Expense,
  ExpenseCategory,
  ExpenseStatus,
  CashFlowEntry,
  CashFlowSummary,
  SupplierPayment,
  PaymentMethod,
  RefundRequest,
  RefundStatus,
} from "@/types/entities";
import { generateId } from "@/lib/utils";

interface FinancialState {
  // Expenses
  expenses: Expense[];
  createExpense: (data: Omit<Expense, "id" | "createdAt" | "updatedAt">) => Expense;
  updateExpense: (id: string, updates: Partial<Expense>) => Expense | null;
  deleteExpense: (id: string) => boolean;
  getExpenses: (filters?: {
    status?: ExpenseStatus;
    category?: ExpenseCategory;
    startDate?: string;
    endDate?: string;
    submittedBy?: string;
  }) => Expense[];
  approveExpense: (id: string, approvedBy: string, approvedByName: string) => boolean;
  rejectExpense: (id: string, rejectedBy: string, reason: string) => boolean;
  payExpense: (id: string, paymentMethod: PaymentMethod, reference: string | undefined, paidBy: string, paidByName: string) => boolean;

  // Supplier Payments
  supplierPayments: SupplierPayment[];
  createSupplierPayment: (data: Omit<SupplierPayment, "id" | "createdAt" | "updatedAt">) => SupplierPayment;
  getSupplierPayments: (filters?: { supplierId?: string; startDate?: string; endDate?: string }) => SupplierPayment[];

  // Cash Flow
  cashFlowEntries: CashFlowEntry[];
  createCashFlowEntry: (data: Omit<CashFlowEntry, "id" | "createdAt" | "updatedAt" | "runningBalance">) => CashFlowEntry;
  getCashFlowSummary: (start: string, end: string) => CashFlowSummary;

  // Refunds
  refundRequests: RefundRequest[];
  createRefundRequest: (data: Omit<RefundRequest, "id" | "createdAt" | "updatedAt">) => RefundRequest;
  updateRefundRequest: (id: string, updates: Partial<RefundRequest>) => RefundRequest | null;
  getRefundRequests: (filters?: { status?: RefundStatus; orderType?: "pos" | "online" }) => RefundRequest[];
  approveRefund: (id: string, approvedBy: string) => boolean;
  rejectRefund: (id: string, rejectedBy: string, reason: string) => boolean;

  // Persistence
  hydrated: boolean;
}

const INITIAL_EXPENSES: Expense[] = [
  {
    id: "exp-1",
    name: "Office Rent - December",
    category: "rent",
    amount: 25000,
    date: "2024-12-01",
    description: "Monthly office rent",
    receiptKeys: [],
    status: "paid",
    isRecurring: true,
    recurringConfig: {
      frequency: "monthly",
      dayOfMonth: 1,
    },
    submittedBy: "user-assistant-1",
    submittedByName: "Maria Assistant",
    approvedBy: "user-owner-1",
    approvedAt: "2024-12-01T08:00:00Z",
    paidAt: "2024-12-01T09:00:00Z",
    paidBy: "user-owner-1",
    paymentMethod: "bank-transfer",
    paymentReference: "TXN-2024-001",
    createdAt: "2024-12-01T08:00:00Z",
    updatedAt: "2024-12-01T09:00:00Z",
  },
  {
    id: "exp-2",
    name: "Fuel for Delivery Trucks",
    category: "fuel",
    amount: 8500,
    date: "2024-12-10",
    description: "Diesel for Truck 1 and Truck 2",
    receiptKeys: ["receipt-fuel-1"],
    status: "approved",
    isRecurring: false,
    submittedBy: "user-driver-1",
    submittedByName: "Juan Reyes",
    approvedBy: "user-owner-1",
    approvedAt: "2024-12-10T10:00:00Z",
    createdAt: "2024-12-10T09:00:00Z",
    updatedAt: "2024-12-10T10:00:00Z",
  },
  {
    id: "exp-3",
    name: "Electric Bill - November",
    category: "utilities",
    amount: 12000,
    date: "2024-11-28",
    description: "Meralco electricity bill",
    receiptKeys: ["receipt-electric-1"],
    status: "paid",
    isRecurring: true,
    recurringConfig: {
      frequency: "monthly",
      dayOfMonth: 28,
    },
    submittedBy: "user-assistant-1",
    submittedByName: "Maria Assistant",
    approvedBy: "user-owner-1",
    approvedAt: "2024-11-28T08:00:00Z",
    paidAt: "2024-11-28T10:00:00Z",
    paidBy: "user-owner-1",
    paymentMethod: "gcash",
    paymentReference: "GCASH-2024-1128",
    createdAt: "2024-11-28T08:00:00Z",
    updatedAt: "2024-11-28T10:00:00Z",
  },
];

const INITIAL_SUPPLIER_PAYMENTS: SupplierPayment[] = [
  {
    id: "sp-1",
    supplierId: "sup-1",
    supplierName: "SteelMaster Philippines",
    purchaseOrderId: "po-1",
    poNumber: "PO-2024-001",
    amount: 150000,
    method: "bank-transfer",
    referenceNumber: "BPI-20241201-001",
    paymentDate: "2024-12-01",
    notes: "Partial payment for PO-2024-001",
    recordedBy: "user-owner-1",
    recordedByName: "Owner Admin",
    createdAt: "2024-12-01T10:00:00Z",
    updatedAt: "2024-12-01T10:00:00Z",
  },
  {
    id: "sp-2",
    supplierId: "sup-2",
    supplierName: "CementCo Supply",
    purchaseOrderId: "po-2",
    poNumber: "PO-2024-002",
    amount: 85000,
    method: "check",
    referenceNumber: "CHK-20241205-002",
    paymentDate: "2024-12-05",
    notes: "Full payment for PO-2024-002",
    recordedBy: "user-owner-1",
    recordedByName: "Owner Admin",
    createdAt: "2024-12-05T10:00:00Z",
    updatedAt: "2024-12-05T10:00:00Z",
  },
];

const INITIAL_CASH_FLOW: CashFlowEntry[] = [
  {
    id: "cf-1",
    date: "2024-12-01",
    type: "income",
    category: "POS Sales",
    subcategory: "In-store",
    amount: 45000,
    paymentMethod: "cash",
    referenceType: "pos-order",
    description: "Daily POS sales",
    runningBalance: 125000,
    createdAt: "2024-12-01T18:00:00Z",
    updatedAt: "2024-12-01T18:00:00Z",
  },
  {
    id: "cf-2",
    date: "2024-12-01",
    type: "income",
    category: "Online Orders",
    subcategory: "Delivered",
    amount: 28000,
    paymentMethod: "gcash",
    referenceType: "online-order",
    description: "Online order deliveries completed",
    runningBalance: 153000,
    createdAt: "2024-12-01T18:00:00Z",
    updatedAt: "2024-12-01T18:00:00Z",
  },
  {
    id: "cf-3",
    date: "2024-12-01",
    type: "expense",
    category: "Rent",
    amount: 25000,
    paymentMethod: "bank-transfer",
    referenceType: "expense",
    referenceId: "exp-1",
    description: "Office rent payment",
    runningBalance: 128000,
    createdAt: "2024-12-01T09:00:00Z",
    updatedAt: "2024-12-01T09:00:00Z",
  },
  {
    id: "cf-4",
    date: "2024-12-10",
    type: "income",
    category: "POS Sales",
    subcategory: "In-store",
    amount: 52000,
    paymentMethod: "cash",
    referenceType: "pos-order",
    description: "Daily POS sales",
    runningBalance: 180000,
    createdAt: "2024-12-10T18:00:00Z",
    updatedAt: "2024-12-10T18:00:00Z",
  },
  {
    id: "cf-5",
    date: "2024-12-10",
    type: "expense",
    category: "Fuel",
    amount: 8500,
    paymentMethod: "cash",
    referenceType: "expense",
    referenceId: "exp-2",
    description: "Fuel for delivery trucks",
    runningBalance: 171500,
    createdAt: "2024-12-10T10:00:00Z",
    updatedAt: "2024-12-10T10:00:00Z",
  },
];

const INITIAL_REFUNDS: RefundRequest[] = [
  {
    id: "ref-1",
    orderId: "ORD-2024-045",
    orderNumber: "ORD-2024-045",
    orderType: "online",
    customerId: "cust-1",
    customerName: "Maria Santos",
    requestedBy: "user-assistant-1",
    requestedByName: "Maria Assistant",
    reason: "Wrong item delivered",
    amount: 1200,
    items: [
      { productId: "prod-1", productName: "Portland Cement 40kg", quantity: 2, amount: 1200 },
    ],
    status: "pending",
    createdAt: "2024-12-12T10:00:00Z",
    updatedAt: "2024-12-12T10:00:00Z",
  },
];

export const useFinancialStore = create<FinancialState>()(
  persist(
    (set, get) => ({
      // Initial state
      expenses: INITIAL_EXPENSES,
      supplierPayments: INITIAL_SUPPLIER_PAYMENTS,
      cashFlowEntries: INITIAL_CASH_FLOW,
      refundRequests: INITIAL_REFUNDS,
      hydrated: false,

      // Expenses
      createExpense: (data) => {
        const expense: Expense = {
          ...data,
          id: generateId("exp"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ expenses: [expense, ...state.expenses] }));
        // Create cash flow entry
        get().createCashFlowEntry({
          date: expense.date,
          type: "expense",
          category: expense.category,
          amount: expense.amount,
          paymentMethod: expense.paymentMethod || "cash",
          referenceType: "expense",
          referenceId: expense.id,
          description: expense.name,
        });
        return expense;
      },

      updateExpense: (id, updates) => {
        let updatedExpense: Expense | null = null;
        set((state) => ({
          expenses: state.expenses.map((e) => {
            if (e.id === id) {
              updatedExpense = { ...e, ...updates, updatedAt: new Date().toISOString() };
              return updatedExpense;
            }
            return e;
          }),
        }));
        return updatedExpense;
      },

      deleteExpense: (id) => {
        const expense = get().expenses.find((e) => e.id === id);
        if (!expense || expense.status === "paid") return false;
        set((state) => ({ expenses: state.expenses.filter((e) => e.id !== id) }));
        return true;
      },

      getExpenses: (filters) => {
        let expenses = get().expenses;
        if (filters?.status) expenses = expenses.filter((e) => e.status === filters.status);
        if (filters?.category) expenses = expenses.filter((e) => e.category === filters.category);
        if (filters?.startDate) expenses = expenses.filter((e) => e.date >= filters.startDate!);
        if (filters?.endDate) expenses = expenses.filter((e) => e.date <= filters.endDate!);
        if (filters?.submittedBy) expenses = expenses.filter((e) => e.submittedBy === filters.submittedBy);
        return expenses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      },

      approveExpense: (id, approvedBy, approvedByName) => {
        const expense = get().expenses.find((e) => e.id === id);
        if (!expense || expense.status !== "submitted") return false;
        get().updateExpense(id, { status: "approved", approvedBy, approvedByName, approvedAt: new Date().toISOString() });
        return true;
      },

      rejectExpense: (id, rejectedBy, reason) => {
        const expense = get().expenses.find((e) => e.id === id);
        if (!expense || expense.status !== "submitted") return false;
        get().updateExpense(id, { status: "rejected", rejectedBy, rejectionReason: reason, rejectedAt: new Date().toISOString() });
        return true;
      },

      payExpense: (id, paymentMethod, reference, paidBy, paidByName) => {
        const expense = get().expenses.find((e) => e.id === id);
        if (!expense || expense.status !== "approved") return false;
        get().updateExpense(id, { status: "paid", paymentMethod, paymentReference: reference, paidAt: new Date().toISOString(), paidBy, paidByName });
        return true;
      },

      // Supplier Payments
      createSupplierPayment: (data) => {
        const payment: SupplierPayment = {
          ...data,
          id: generateId("sp"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ supplierPayments: [payment, ...state.supplierPayments] }));
        // Create cash flow entry
        get().createCashFlowEntry({
          date: payment.paymentDate,
          type: "expense",
          category: "Supplier Payment",
          amount: payment.amount,
          paymentMethod: payment.method,
          referenceType: "supplier-payment",
          referenceId: payment.id,
          description: `Payment to ${payment.supplierName} (${payment.poNumber})`,
        });
        return payment;
      },

      getSupplierPayments: (filters) => {
        let payments = get().supplierPayments;
        if (filters?.supplierId) payments = payments.filter((p) => p.supplierId === filters.supplierId);
        if (filters?.startDate) payments = payments.filter((p) => p.paymentDate >= filters.startDate!);
        if (filters?.endDate) payments = payments.filter((p) => p.paymentDate <= filters.endDate!);
        return payments.sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
      },

      // Cash Flow
      createCashFlowEntry: (data) => {
        const entries = get().cashFlowEntries;
        const lastEntry = entries[entries.length - 1];
        const lastBalance = lastEntry?.runningBalance || 0;
        const newBalance = data.type === "income" ? lastBalance + data.amount : lastBalance - data.amount;

        const entry: CashFlowEntry = {
          ...data,
          id: generateId("cf"),
          runningBalance: newBalance,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ cashFlowEntries: [...state.cashFlowEntries, entry] }));
        return entry;
      },

      getCashFlowSummary: (start: string, end: string) => {
        const entries = get().cashFlowEntries.filter(
          (e) => e.date >= start && e.date <= end
        );

        const totalIncome = entries.filter((e) => e.type === "income").reduce((sum, e) => sum + e.amount, 0);
        const totalExpense = entries.filter((e) => e.type === "expense").reduce((sum, e) => sum + e.amount, 0);
        const openingBalance = get().cashFlowEntries.find((e) => e.date < start)?.runningBalance || 0;
        const closingBalance = openingBalance + totalIncome - totalExpense;

        const incomeByCategory: Record<string, number> = {};
        const expenseByCategory: Record<string, number> = {};
        const incomeByMethod: Record<PaymentMethod, number> = {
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

        const dailyBreakdown: { date: string; income: number; expense: number; balance: number }[] = [];

        entries.forEach((e) => {
          if (e.type === "income") {
            incomeByCategory[e.category] = (incomeByCategory[e.category] || 0) + e.amount;
            incomeByMethod[e.paymentMethod] = (incomeByMethod[e.paymentMethod] || 0) + e.amount;
          } else {
            expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + e.amount;
          }
        });

        // Group by date
        const dateMap = new Map<string, { income: number; expense: number; balance: number }>();
        const sortedEntries = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        let runningBal = openingBalance;
        sortedEntries.forEach((e) => {
          if (!dateMap.has(e.date)) {
            dateMap.set(e.date, { income: 0, expense: 0, balance: runningBal });
          }
          const day = dateMap.get(e.date)!;
          if (e.type === "income") day.income += e.amount;
          else day.expense += e.amount;
          runningBal = e.type === "income" ? runningBal + e.amount : runningBal - e.amount;
          day.balance = runningBal;
        });

        dateMap.forEach((v, k) => dailyBreakdown.push({ date: k, ...v }));

        return {
          period: { start, end },
          totalIncome,
          totalExpense,
          netCashFlow: totalIncome - totalExpense,
          openingBalance,
          closingBalance,
          incomeByCategory,
          expenseByCategory,
          incomeByMethod,
          dailyBreakdown,
        };
      },

      // Refunds
      createRefundRequest: (data) => {
        const refund: RefundRequest = {
          ...data,
          id: generateId("ref"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ refundRequests: [refund, ...state.refundRequests] }));
        return refund;
      },

      updateRefundRequest: (id, updates) => {
        let updatedRefund: RefundRequest | null = null;
        set((state) => ({
          refundRequests: state.refundRequests.map((r) => {
            if (r.id === id) {
              updatedRefund = { ...r, ...updates, updatedAt: new Date().toISOString() };
              return updatedRefund;
            }
            return r;
          }),
        }));
        return updatedRefund;
      },

      getRefundRequests: (filters) => {
        let refunds = get().refundRequests;
        if (filters?.status) refunds = refunds.filter((r) => r.status === filters.status);
        if (filters?.orderType) refunds = refunds.filter((r) => r.orderType === filters.orderType);
        return refunds.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      approveRefund: (id, approvedBy) => {
        const refund = get().refundRequests.find((r) => r.id === id);
        if (!refund || refund.status !== "pending") return false;
        get().updateRefundRequest(id, { status: "approved", approvedBy, approvedAt: new Date().toISOString() });
        // Create cash flow entry for refund
        get().createCashFlowEntry({
          date: new Date().toISOString().split("T")[0],
          type: "expense",
          category: "Refund",
          amount: refund.amount,
          paymentMethod: "cash",
          referenceType: "other",
          referenceId: refund.id,
          description: `Refund for ${refund.orderNumber} - ${refund.reason}`,
        });
        return true;
      },

      rejectRefund: (id, rejectedBy, reason) => {
        const refund = get().refundRequests.find((r) => r.id === id);
        if (!refund || refund.status !== "pending") return false;
        get().updateRefundRequest(id, { status: "rejected", rejectedBy, rejectionReason: reason, rejectedAt: new Date().toISOString() });
        return true;
      },
    }),
    {
      name: "rcs-financial-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        expenses: state.expenses,
        supplierPayments: state.supplierPayments,
        cashFlowEntries: state.cashFlowEntries,
        refundRequests: state.refundRequests,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    }
  )
);

// Selectors
export const useExpenses = (filters?: { status?: ExpenseStatus; category?: ExpenseCategory; startDate?: string; endDate?: string; submittedBy?: string }) =>
  useFinancialStore(useShallow((state) => state.getExpenses(filters)));
export const useExpense = (id: string) => useFinancialStore(useShallow((state) => state.expenses.find((e) => e.id === id)));
export const useSupplierPayments = (filters?: { supplierId?: string; startDate?: string; endDate?: string }) =>
  useFinancialStore(useShallow((state) => state.getSupplierPayments(filters)));
export const useCashFlowSummary = () =>
  useFinancialStore(useShallow((state) => state.getCashFlowSummary));
export const useRefundRequests = (filters?: { status?: RefundStatus; orderType?: "pos" | "online" }) =>
  useFinancialStore(useShallow((state) => state.getRefundRequests(filters)));
export const useFinancialStoreHydrated = () =>
  useFinancialStore(useShallow((state) => state.hydrated));