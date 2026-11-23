"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  Supplier,
  PurchaseOrder,
  PartialDelivery,
  SupplierPayment,
  PurchaseOrderStatus,
  SupplierPaymentStatus,
} from "@/types/entities";
import { generateId } from "@/lib/utils";
import { useProductStore } from "./useProductStore";
import { useInventoryStore } from "./useInventoryStore";

// Initial mock suppliers
const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: "sup-1",
    name: "Cement Philippines Inc.",
    code: "CPI-001",
    description: "Major cement supplier in Metro Manila",
    address: "Km 18 East Service Road, Bicutan",
    city: "Parañaque",
    province: "Metro Manila",
    postalCode: "1700",
    contacts: [
      { name: "Roberto Santos", role: "Sales Manager", phone: "+63 917 111 2222", email: "roberto@cementph.com", isPrimary: true },
      { name: "Maria Lopez", role: "Account Executive", phone: "+63 918 333 4444", email: "maria@cementph.com", isPrimary: false },
    ],
    paymentTerms: "Net 30",
    taxId: "000-123-456-000",
    status: "active",
    rating: 5,
    notes: "Reliable delivery, good quality cement",
    totalPurchases: 1250000,
    totalPayable: 450000,
    productCount: 3,
    createdAt: "2024-01-10T08:00:00Z",
    updatedAt: "2024-01-10T08:00:00Z",
  },
  {
    id: "sup-2",
    name: "Steel Center Philippines",
    code: "SCP-002",
    description: "Steel bars, wires, and structural steel",
    address: "123 Industrial Valley Complex",
    city: "Marikina",
    province: "Metro Manila",
    postalCode: "1800",
    contacts: [
      { name: "Carlos Mendoza", role: "Branch Manager", phone: "+63 917 555 6666", email: "carlos@steelcenter.ph", isPrimary: true },
    ],
    paymentTerms: "Net 15",
    taxId: "000-234-567-000",
    status: "active",
    rating: 4,
    notes: "Good steel quality, sometimes delayed delivery",
    totalPurchases: 890000,
    totalPayable: 120000,
    productCount: 2,
    createdAt: "2024-01-12T08:00:00Z",
    updatedAt: "2024-01-12T08:00:00Z",
  },
  {
    id: "sup-3",
    name: "CHB Manufacturing Corp",
    code: "CHB-003",
    description: "Concrete hollow blocks and pavers",
    address: "Block 5 Lot 10, Cavite Export Processing Zone",
    city: "Rosario",
    province: "Cavite",
    postalCode: "4106",
    contacts: [
      { name: "Ana Reyes", role: "Owner", phone: "+63 919 777 8888", email: "ana@chbmfg.com", isPrimary: true },
    ],
    paymentTerms: "COD",
    taxId: "000-345-678-000",
    status: "active",
    rating: 4,
    notes: "Local manufacturer, competitive prices",
    totalPurchases: 320000,
    totalPayable: 0,
    productCount: 1,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "sup-4",
    name: "PVC Pipe Industries",
    code: "PPI-004",
    description: "PVC pipes, fittings, and plumbing supplies",
    address: "99 Commerce Avenue, Bagumbayan",
    city: "Quezon City",
    province: "Metro Manila",
    postalCode: "1110",
    contacts: [
      { name: "Pedro Garcia", role: "Sales Director", phone: "+63 920 999 0000", email: "pedro@pvcpipe.ph", isPrimary: true },
      { name: "Lisa Tan", role: "Customer Service", phone: "+63 921 111 2222", email: "lisa@pvcpipe.ph", isPrimary: false },
    ],
    paymentTerms: "Net 30",
    taxId: "000-456-789-000",
    status: "active",
    rating: 5,
    notes: "Wide range of PVC products",
    totalPurchases: 180000,
    totalPayable: 35000,
    productCount: 4,
    createdAt: "2024-01-18T08:00:00Z",
    updatedAt: "2024-01-18T08:00:00Z",
  },
  {
    id: "sup-5",
    name: "Roofing Solutions Inc.",
    code: "RSI-005",
    description: "GI roofing sheets, gutters, and accessories",
    address: "456 Industrial Park, Brgy. San Isidro",
    city: "San Pedro",
    province: "Laguna",
    postalCode: "4023",
    contacts: [
      { name: "Jun Cruz", role: "General Manager", phone: "+63 922 333 4444", email: "jun@roofsol.ph", isPrimary: true },
    ],
    paymentTerms: "Net 45",
    taxId: "000-567-890-000",
    status: "active",
    rating: 4,
    notes: "Pre-painted roofing specialist",
    totalPurchases: 560000,
    totalPayable: 200000,
    productCount: 3,
    createdAt: "2024-01-20T08:00:00Z",
    updatedAt: "2024-01-20T08:00:00Z",
  },
  {
    id: "sup-6",
    name: "Paint & Chemical Supply",
    code: "PCS-006",
    description: "Paints, solvents, and construction chemicals",
    address: "789 Aurora Boulevard",
    city: "Quezon City",
    province: "Metro Manila",
    postalCode: "1112",
    contacts: [
      { name: "Elena Vasquez", role: "Sales Head", phone: "+63 923 555 6666", email: "elena@paintchem.ph", isPrimary: true },
    ],
    paymentTerms: "Net 30",
    taxId: "000-678-901-000",
    status: "active",
    rating: 3,
    notes: "Good paint selection, minimum order quantities apply",
    totalPurchases: 150000,
    totalPayable: 25000,
    productCount: 2,
    createdAt: "2024-01-22T08:00:00Z",
    updatedAt: "2024-01-22T08:00:00Z",
  },
  {
    id: "sup-7",
    name: "Lumber & Plywood Depot",
    code: "LPD-007",
    description: "Marine plywood, lumber, and formwork materials",
    address: "Timberland Highway, Brgy. San Jose",
    city: "Antipolo",
    province: "Rizal",
    postalCode: "1870",
    contacts: [
      { name: "Manuel Santos", role: "Owner", phone: "+63 924 777 8888", email: "manuel@lumberdepot.ph", isPrimary: true },
    ],
    paymentTerms: "Net 15",
    taxId: "000-789-012-000",
    status: "active",
    rating: 4,
    notes: "Direct from mill, good marine plywood",
    totalPurchases: 420000,
    totalPayable: 80000,
    productCount: 2,
    createdAt: "2024-01-25T08:00:00Z",
    updatedAt: "2024-01-25T08:00:00Z",
  },
  {
    id: "sup-8",
    name: "Electrical Wholesale Corp",
    code: "EWC-008",
    description: "Wires, cables, breakers, and electrical supplies",
    address: "101 EDSA Corner Boni Avenue",
    city: "Mandaluyong",
    province: "Metro Manila",
    postalCode: "1550",
    contacts: [
      { name: "Diana Ong", role: "Procurement Manager", phone: "+63 925 999 0000", email: "diana@ewcorp.ph", isPrimary: true },
      { name: "Ricardo Lim", role: "Technical Support", phone: "+63 926 111 2222", email: "ricardo@ewcorp.ph", isPrimary: false },
    ],
    paymentTerms: "Net 30",
    taxId: "000-890-123-000",
    status: "active",
    rating: 5,
    notes: "Authorized distributor for major brands",
    totalPurchases: 280000,
    totalPayable: 45000,
    productCount: 3,
    createdAt: "2024-01-28T08:00:00Z",
    updatedAt: "2024-01-28T08:00:00Z",
  },
  {
    id: "sup-9",
    name: "Safety Gear Philippines",
    code: "SGP-009",
    description: "PPE, safety equipment, and tools",
    address: "202 C-5 Road Extension",
    city: "Taguig",
    province: "Metro Manila",
    postalCode: "1630",
    contacts: [
      { name: "Victor Tan", role: "Sales Manager", phone: "+63 927 333 4444", email: "victor@safetygear.ph", isPrimary: true },
    ],
    paymentTerms: "Net 15",
    taxId: "000-901-234-000",
    status: "active",
    rating: 4,
    notes: "ANSI certified products",
    totalPurchases: 95000,
    totalPayable: 15000,
    productCount: 2,
    createdAt: "2024-02-01T08:00:00Z",
    updatedAt: "2024-02-01T08:00:00Z",
  },
  {
    id: "sup-10",
    name: "Fastener & Hardware Supply",
    code: "FHS-010",
    description: "Nails, screws, bolts, and construction hardware",
    address: "303 Blumentritt Road",
    city: "Manila",
    province: "Metro Manila",
    postalCode: "1008",
    contacts: [
      { name: "Grace Yu", role: "Owner", phone: "+63 928 555 6666", email: "grace@fastenerhw.ph", isPrimary: true },
    ],
    paymentTerms: "COD",
    taxId: "000-012-345-000",
    status: "active",
    rating: 3,
    notes: "Small orders welcome, cash only",
    totalPurchases: 45000,
    totalPayable: 0,
    productCount: 5,
    createdAt: "2024-02-05T08:00:00Z",
    updatedAt: "2024-02-05T08:00:00Z",
  },
];

// Initial mock purchase orders
const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: "po-1",
    poNumber: "PO-2024-001",
    supplierId: "sup-1",
    supplierName: "Cement Philippines Inc.",
    status: "received",
    items: [
      { id: "poi-1", productId: "prod-1", productName: "Portland Cement Type 1", variationId: "var-1-1", variationName: "40kg Bag", sku: "CEM-PT1-40", quantity: 500, receivedQuantity: 500, unitPrice: 240, totalPrice: 120000, notes: "" },
    ],
    subtotal: 120000,
    taxAmount: 14400,
    discountAmount: 0,
    totalAmount: 134400,
    paidAmount: 134400,
    balanceAmount: 0,
    paymentStatus: "paid",
    expectedDeliveryDate: "2024-01-20",
    actualDeliveryDate: "2024-01-20",
    deliveryAddress: "RCS Warehouse, Km 18 East Service Road, Parañaque",
    notes: "Monthly cement restock",
    approvedBy: "user-owner-1",
    approvedAt: "2024-01-15T09:00:00Z",
    partialDeliveries: [
      {
        id: "pd-1",
        deliveryDate: "2024-01-20",
        receivedBy: "user-assistant-1",
        items: [{ productId: "prod-1", quantity: 500 }],
        notes: "Complete delivery received",
        photos: [],
      },
    ],
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-20T10:00:00Z",
  },
  {
    id: "po-2",
    poNumber: "PO-2024-002",
    supplierId: "sup-2",
    supplierName: "Steel Center Philippines",
    status: "partially-received",
    items: [
      { id: "poi-2", productId: "prod-2", productName: "Deformed Steel Bar 10mm", variationId: "var-2-1", variationName: "10mm x 6m", sku: "STEEL-DB10-6m", quantity: 1000, receivedQuantity: 600, unitPrice: 155, totalPrice: 155000, notes: "" },
      { id: "poi-3", productId: "prod-2", productName: "Deformed Steel Bar 10mm", variationId: "var-2-2", variationName: "10mm x 12m", sku: "STEEL-DB10-12m", quantity: 500, receivedQuantity: 0, unitPrice: 300, totalPrice: 150000, notes: "" },
    ],
    subtotal: 305000,
    taxAmount: 36600,
    discountAmount: 5000,
    totalAmount: 336600,
    paidAmount: 100000,
    balanceAmount: 236600,
    paymentStatus: "partially-paid",
    expectedDeliveryDate: "2024-01-25",
    actualDeliveryDate: undefined,
    deliveryAddress: "RCS Warehouse, Km 18 East Service Road, Parañaque",
    notes: "Steel bars for Q1 projects",
    approvedBy: "user-owner-1",
    approvedAt: "2024-01-16T09:00:00Z",
    partialDeliveries: [
      {
        id: "pd-2",
        deliveryDate: "2024-01-22",
        receivedBy: "user-assistant-1",
        items: [{ productId: "prod-2", quantity: 600 }],
        notes: "Partial delivery - 6m bars only",
        photos: [],
      },
    ],
    createdAt: "2024-01-16T08:00:00Z",
    updatedAt: "2024-01-22T14:00:00Z",
  },
  {
    id: "po-3",
    poNumber: "PO-2024-003",
    supplierId: "sup-3",
    supplierName: "CHB Manufacturing Corp",
    status: "sent",
    items: [
      { id: "poi-4", productId: "prod-3", productName: "CHB 4\" Hollow Blocks", variationId: "var-3-1", variationName: "4\" x 8\" x 16\"", sku: "CHB-4-100", quantity: 5000, receivedQuantity: 0, unitPrice: 11, totalPrice: 55000, notes: "" },
    ],
    subtotal: 55000,
    taxAmount: 6600,
    discountAmount: 0,
    totalAmount: 61600,
    paidAmount: 0,
    balanceAmount: 61600,
    paymentStatus: "unpaid",
    expectedDeliveryDate: "2024-02-01",
    actualDeliveryDate: undefined,
    deliveryAddress: "RCS Warehouse, Km 18 East Service Road, Parañaque",
    notes: "Blocks for housing project",
    approvedBy: "user-owner-1",
    approvedAt: "2024-01-28T09:00:00Z",
    partialDeliveries: [],
    createdAt: "2024-01-28T08:00:00Z",
    updatedAt: "2024-01-28T09:00:00Z",
  },
  {
    id: "po-4",
    poNumber: "PO-2024-004",
    supplierId: "sup-4",
    supplierName: "PVC Pipe Industries",
    status: "draft",
    items: [
      { id: "poi-5", productId: "prod-4", productName: "PVC Pipe 1/2\" x 3m", variationId: "var-4-1", variationName: "1/2\" x 3m", sku: "PVC-12-3m", quantity: 500, receivedQuantity: 0, unitPrice: 65, totalPrice: 32500, notes: "" },
      { id: "poi-6", productId: "prod-4", productName: "PVC Pipe 1/2\" x 3m", variationId: "var-4-2", variationName: "3/4\" x 3m", sku: "PVC-34-3m", quantity: 300, receivedQuantity: 0, unitPrice: 90, totalPrice: 27000, notes: "" },
    ],
    subtotal: 59500,
    taxAmount: 7140,
    discountAmount: 0,
    totalAmount: 66640,
    paidAmount: 0,
    balanceAmount: 66640,
    paymentStatus: "unpaid",
    expectedDeliveryDate: "2024-02-10",
    actualDeliveryDate: undefined,
    deliveryAddress: "RCS Warehouse, Km 18 East Service Road, Parañaque",
    notes: "Plumbing supplies for new projects",
    approvedBy: undefined,
    approvedAt: undefined,
    partialDeliveries: [],
    createdAt: "2024-01-30T08:00:00Z",
    updatedAt: "2024-01-30T08:00:00Z",
  },
  {
    id: "po-5",
    poNumber: "PO-2024-005",
    supplierId: "sup-5",
    supplierName: "Roofing Solutions Inc.",
    status: "cancelled",
    items: [
      { id: "poi-7", productId: "prod-5", productName: "GI Roofing Sheet 0.4mm", variationId: "var-5-1", variationName: "0.4mm x 2.4m (Red)", sku: "GI-ROOF-04-2.4m-R", quantity: 200, receivedQuantity: 0, unitPrice: 350, totalPrice: 70000, notes: "" },
    ],
    subtotal: 70000,
    taxAmount: 8400,
    discountAmount: 0,
    totalAmount: 78400,
    paidAmount: 0,
    balanceAmount: 78400,
    paymentStatus: "unpaid",
    expectedDeliveryDate: "2024-02-05",
    actualDeliveryDate: undefined,
    deliveryAddress: "RCS Warehouse, Km 18 East Service Road, Parañaque",
    notes: "Cancelled - project postponed",
    approvedBy: "user-owner-1",
    approvedAt: "2024-01-25T09:00:00Z",
    partialDeliveries: [],
    createdAt: "2024-01-25T08:00:00Z",
    updatedAt: "2024-01-28T16:00:00Z",
  },
];

// Initial mock supplier payments
const INITIAL_SUPPLIER_PAYMENTS: SupplierPayment[] = [
  {
    id: "sp-1",
    supplierId: "sup-1",
    supplierName: "Cement Philippines Inc.",
    purchaseOrderId: "po-1",
    poNumber: "PO-2024-001",
    amount: 134400,
    method: "bank-transfer",
    referenceNumber: "BTR-20240120-001",
    paymentDate: "2024-01-20",
    notes: "Full payment for PO-2024-001",
    recordedBy: "user-owner-1",
    recordedByName: "Rolando Santos",
    createdAt: "2024-01-20T10:30:00Z",
    updatedAt: "2024-01-20T10:30:00Z",
  },
  {
    id: "sp-2",
    supplierId: "sup-2",
    supplierName: "Steel Center Philippines",
    purchaseOrderId: "po-2",
    poNumber: "PO-2024-002",
    amount: 100000,
    method: "check",
    referenceNumber: "CHK-20240122-001",
    paymentDate: "2024-01-22",
    notes: "Partial payment for PO-2024-002",
    recordedBy: "user-owner-1",
    recordedByName: "Rolando Santos",
    createdAt: "2024-01-22T14:30:00Z",
    updatedAt: "2024-01-22T14:30:00Z",
  },
  {
    id: "sp-3",
    supplierId: "sup-3",
    supplierName: "CHB Manufacturing Corp",
    purchaseOrderId: undefined,
    poNumber: undefined,
    amount: 50000,
    method: "cash",
    referenceNumber: "CASH-20240125-001",
    paymentDate: "2024-01-25",
    notes: "Advance payment for upcoming orders",
    recordedBy: "user-owner-1",
    recordedByName: "Rolando Santos",
    createdAt: "2024-01-25T11:00:00Z",
    updatedAt: "2024-01-25T11:00:00Z",
  },
];

interface SupplierState {
  // State
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  supplierPayments: SupplierPayment[];
  isLoading: boolean;
  error: string | null;
  hydrated: boolean;

  // Actions - Suppliers
  getSuppliers: (filters?: { status?: Supplier["status"]; search?: string }) => Supplier[];
  getSupplier: (id: string) => Supplier | undefined;
  getSupplierByCode: (code: string) => Supplier | undefined;
  createSupplier: (supplier: Omit<Supplier, "id" | "createdAt" | "updatedAt" | "totalPurchases" | "totalPayable" | "productCount">) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Supplier | null;
  deleteSupplier: (id: string) => boolean; // Archive (set status to inactive)
  getSuppliersForProduct: (productId: string) => Supplier[];

  // Actions - Purchase Orders
  getPurchaseOrders: (filters?: { status?: PurchaseOrderStatus | PurchaseOrderStatus[]; supplierId?: string; startDate?: string; endDate?: string }) => PurchaseOrder[];
  getPurchaseOrder: (id: string) => PurchaseOrder | undefined;
  getPurchaseOrderByNumber: (poNumber: string) => PurchaseOrder | undefined;
  createPurchaseOrder: (po: Omit<PurchaseOrder, "id" | "createdAt" | "updatedAt" | "poNumber" | "partialDeliveries">) => PurchaseOrder;
  updatePurchaseOrder: (id: string, updates: Partial<PurchaseOrder>) => PurchaseOrder | null;
  deletePurchaseOrder: (id: string) => boolean; // Only if draft
  sendPurchaseOrder: (id: string) => boolean;
  cancelPurchaseOrder: (id: string) => boolean;
  receivePurchaseOrderItems: (data: {
    purchaseOrderId: string;
    items: { productId: string; quantity: number; variationId?: string }[];
    deliveryDate: string;
    receivedBy: string;
    receivedByName: string;
    notes?: string;
    photos?: string[];
  }) => PartialDelivery;
  approvePurchaseOrder: (id: string, approvedBy: string, approvedByName: string) => boolean;

  // Actions - Supplier Payments
  getSupplierPayments: (filters?: { supplierId?: string; purchaseOrderId?: string; startDate?: string; endDate?: string }) => SupplierPayment[];
  getSupplierPayment: (id: string) => SupplierPayment | undefined;
  recordSupplierPayment: (payment: Omit<SupplierPayment, "id" | "createdAt" | "updatedAt">) => SupplierPayment;
  updateSupplierPayment: (id: string, updates: Partial<SupplierPayment>) => SupplierPayment | null;
  deleteSupplierPayment: (id: string) => boolean;

  // Utility - Recalculation
  recalculateSupplierTotals: (supplierId: string) => void;
  recalculatePurchaseOrderTotals: (poId: string) => void;
  recalculatePurchaseOrderPaymentStatus: (poId: string) => void;
  getSupplierBalance: (supplierId: string) => { totalPurchases: number; totalPaid: number; balance: number } | null;
  getPurchaseOrderBalance: (poId: string) => { totalAmount: number; paidAmount: number; balance: number };
}

export const useSupplierStore = create<SupplierState>()(
  persist(
    (set, get) => ({
      // Initial state
      suppliers: INITIAL_SUPPLIERS,
      purchaseOrders: INITIAL_PURCHASE_ORDERS,
      supplierPayments: INITIAL_SUPPLIER_PAYMENTS,
      isLoading: false,
      error: null,
      hydrated: false,

      // Supplier actions
      getSuppliers: (filters) => {
        let suppliers = get().suppliers;
        if (filters?.status) {
          suppliers = suppliers.filter((s) => s.status === filters.status);
        }
        if (filters?.search) {
          const q = filters.search.toLowerCase();
          suppliers = suppliers.filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              s.code.toLowerCase().includes(q) ||
              s.description?.toLowerCase().includes(q) ||
              s.contacts.some((c) => c.name.toLowerCase().includes(q))
          );
        }
        return suppliers.sort((a, b) => a.name.localeCompare(b.name));
      },

      getSupplier: (id) => get().suppliers.find((s) => s.id === id),

      getSupplierByCode: (code) => get().suppliers.find((s) => s.code === code),

      createSupplier: (supplierData) => {
        const now = new Date().toISOString();
        const newSupplier: Supplier = {
          ...supplierData,
          id: generateId("sup"),
          createdAt: now,
          updatedAt: now,
          totalPurchases: 0,
          totalPayable: 0,
          productCount: 0,
        };
        set((state) => ({ suppliers: [...state.suppliers, newSupplier] }));
        return newSupplier;
      },

      updateSupplier: (id, updates) => {
        let updatedSupplier: Supplier | null = null;
        set((state) => {
          const index = state.suppliers.findIndex((s) => s.id === id);
          if (index === -1) return state;
          updatedSupplier = { ...state.suppliers[index], ...updates, updatedAt: new Date().toISOString() };
          const newSuppliers = [...state.suppliers];
          newSuppliers[index] = updatedSupplier!;
          return { suppliers: newSuppliers };
        });
        return updatedSupplier;
      },

      deleteSupplier: (id) => {
        // Archive instead of delete - set status to inactive
        const supplier = get().suppliers.find((s) => s.id === id);
        if (!supplier) return false;
        get().updateSupplier(id, { status: "inactive" });
        return true;
      },

      getSuppliersForProduct: (productId) => {
        const product = useProductStore.getState().getProduct(productId);
        if (!product) return [];
        return get().suppliers.filter((s) => product.supplierIds.includes(s.id));
      },

      // Purchase Order actions
      getPurchaseOrders: (filters) => {
        let pos = get().purchaseOrders;
        if (filters?.status) {
          const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
          pos = pos.filter((p) => statuses.includes(p.status));
        }
        if (filters?.supplierId) {
          pos = pos.filter((p) => p.supplierId === filters.supplierId);
        }
        if (filters?.startDate) {
          pos = pos.filter((p) => p.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
          pos = pos.filter((p) => p.createdAt <= filters.endDate!);
        }
        return pos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      getPurchaseOrder: (id) => get().purchaseOrders.find((p) => p.id === id),

      getPurchaseOrderByNumber: (poNumber) => get().purchaseOrders.find((p) => p.poNumber === poNumber),

      createPurchaseOrder: (poData) => {
        const now = new Date().toISOString();
        // Generate PO number: PO-YYYY-NNNN
        const year = new Date().getFullYear();
        const existingCount = get().purchaseOrders.filter((p) => p.createdAt.startsWith(year.toString())).length;
        const poNumber = `PO-${year}-${String(existingCount + 1).padStart(4, "0")}`;

        const newPO: PurchaseOrder = {
          ...poData,
          id: generateId("po"),
          poNumber,
          createdAt: now,
          updatedAt: now,
          partialDeliveries: [],
        };

        // Calculate totals
        const subtotal = newPO.items.reduce((sum, item) => sum + item.totalPrice, 0);
        const taxAmount = subtotal * 0.12; // 12% VAT
        const totalAmount = subtotal + taxAmount - newPO.discountAmount;

        get().updatePurchaseOrder(newPO.id, {
          subtotal,
          taxAmount,
          totalAmount,
          paidAmount: 0,
          balanceAmount: totalAmount,
          paymentStatus: "unpaid",
        });

        set((state) => ({ purchaseOrders: [newPO, ...state.purchaseOrders] }));
        return newPO;
      },

      updatePurchaseOrder: (id, updates) => {
        let updatedPO: PurchaseOrder | null = null;
        set((state) => {
          const index = state.purchaseOrders.findIndex((p) => p.id === id);
          if (index === -1) return state;
          updatedPO = { ...state.purchaseOrders[index], ...updates, updatedAt: new Date().toISOString() };
          const newPOs = [...state.purchaseOrders];
          newPOs[index] = updatedPO!;
          return { purchaseOrders: newPOs };
        });
        return updatedPO;
      },

      deletePurchaseOrder: (id) => {
        const po = get().purchaseOrders.find((p) => p.id === id);
        if (!po) return false;
        if (po.status !== "draft") return false; // Only allow deletion of draft POs
        set((state) => ({ purchaseOrders: state.purchaseOrders.filter((p) => p.id !== id) }));
        return true;
      },

      sendPurchaseOrder: (id) => {
        const po = get().purchaseOrders.find((p) => p.id === id);
        if (!po || po.status !== "draft") return false;
        get().updatePurchaseOrder(id, { status: "sent" });
        return true;
      },

      cancelPurchaseOrder: (id) => {
        const po = get().purchaseOrders.find((p) => p.id === id);
        if (!po) return false;
        if (po.status === "received" || po.status === "cancelled") return false;
        get().updatePurchaseOrder(id, { status: "cancelled" });
        return true;
      },

      approvePurchaseOrder: (id, approvedBy, _approvedByName) => {
        const po = get().purchaseOrders.find((p) => p.id === id);
        if (!po || po.status !== "draft") return false;
        get().updatePurchaseOrder(id, {
          status: "sent",
          approvedBy,
          approvedAt: new Date().toISOString(),
        });
        return true;
      },

      receivePurchaseOrderItems: (data) => {
        const po = get().purchaseOrders.find((p) => p.id === data.purchaseOrderId);
        if (!po) throw new Error("Purchase order not found");
        if (po.status === "cancelled") throw new Error("Cannot receive items for cancelled PO");
        if (po.status === "received") throw new Error("PO already fully received");

        // Validate quantities
        for (const item of data.items) {
          const poItem = po.items.find((i) => i.productId === item.productId && i.variationId === item.variationId);
          if (!poItem) throw new Error(`Product not found in PO: ${item.productId}`);
          if (poItem.receivedQuantity + item.quantity > poItem.quantity) {
            throw new Error(`Cannot receive more than ordered for ${poItem.productName}`);
          }
        }

        // Update received quantities
        const updatedItems = po.items.map((poItem) => {
          const receivedItem = data.items.find(
            (i) => i.productId === poItem.productId && i.variationId === poItem.variationId
          );
          if (receivedItem) {
            return { ...poItem, receivedQuantity: poItem.receivedQuantity + receivedItem.quantity };
          }
          return poItem;
        });

        // Calculate total received across all items
        const totalReceived = updatedItems.reduce((sum, i) => sum + i.receivedQuantity, 0);
        const totalOrdered = updatedItems.reduce((sum, i) => sum + i.quantity, 0);

        // Determine new status
        let newStatus: PurchaseOrderStatus = po.status;
        if (totalReceived >= totalOrdered) {
          newStatus = "received";
        } else if (totalReceived > 0) {
          newStatus = "partially-received";
        }

        // Create partial delivery record
        const partialDelivery: PartialDelivery = {
          id: generateId("pd"),
          deliveryDate: data.deliveryDate,
          receivedBy: data.receivedBy,
          items: data.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          notes: data.notes,
          photos: data.photos || [],
        };

        // Update PO
        get().updatePurchaseOrder(data.purchaseOrderId, {
          items: updatedItems,
          status: newStatus,
          actualDeliveryDate: newStatus === "received" ? data.deliveryDate : po.actualDeliveryDate,
          partialDeliveries: [...po.partialDeliveries, partialDelivery],
        });

        // Update inventory - record stock in for each received item
        for (const item of data.items) {
          const product = useProductStore.getState().getProduct(item.productId);
          if (product) {
            const variation = item.variationId
              ? product.variations.find((v) => v.id === item.variationId)
              : product.variations.find((v) => v.isDefault);
            if (variation) {
              useInventoryStore.getState().recordStockIn({
                productId: item.productId,
                variationId: item.variationId,
                quantity: item.quantity,
                reason: `Received from PO: ${po.poNumber}`,
                referenceId: po.id,
                referenceType: "purchase-order",
                performedBy: data.receivedBy,
                performedByName: data.receivedByName,
                notes: `Partial delivery: ${data.notes || "N/A"}`,
              });
            }
          }
        }

        // Recalculate PO totals and payment status
        get().recalculatePurchaseOrderTotals(data.purchaseOrderId);
        get().recalculatePurchaseOrderPaymentStatus(data.purchaseOrderId);

        // Update supplier totals
        get().recalculateSupplierTotals(po.supplierId);

        return partialDelivery;
      },

      // Supplier Payment actions
      getSupplierPayments: (filters) => {
        let payments = get().supplierPayments;
        if (filters?.supplierId) {
          payments = payments.filter((p) => p.supplierId === filters.supplierId);
        }
        if (filters?.purchaseOrderId) {
          payments = payments.filter((p) => p.purchaseOrderId === filters.purchaseOrderId);
        }
        if (filters?.startDate) {
          payments = payments.filter((p) => p.paymentDate >= filters.startDate!);
        }
        if (filters?.endDate) {
          payments = payments.filter((p) => p.paymentDate <= filters.endDate!);
        }
        return payments.sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
      },

      getSupplierPayment: (id) => get().supplierPayments.find((p) => p.id === id),

      recordSupplierPayment: (paymentData) => {
        const newPayment: SupplierPayment = {
          ...paymentData,
          id: generateId("sp"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({ supplierPayments: [newPayment, ...state.supplierPayments] }));

        // Update purchase order if linked
        if (newPayment.purchaseOrderId) {
          get().recalculatePurchaseOrderPaymentStatus(newPayment.purchaseOrderId);
        }

        // Update supplier totals
        get().recalculateSupplierTotals(newPayment.supplierId);

        return newPayment;
      },

      updateSupplierPayment: (id, updates) => {
        let updatedPayment: SupplierPayment | null = null;
        set((state) => {
          const index = state.supplierPayments.findIndex((p) => p.id === id);
          if (index === -1) return state;
          updatedPayment = { ...state.supplierPayments[index], ...updates, updatedAt: new Date().toISOString() };
          const newPayments = [...state.supplierPayments];
          newPayments[index] = updatedPayment!;
          return { supplierPayments: newPayments };
        });
        return updatedPayment;
      },

      deleteSupplierPayment: (id) => {
        const payment = get().supplierPayments.find((p) => p.id === id);
        if (!payment) return false;

        const supplierId = payment.supplierId;
        const poId = payment.purchaseOrderId;

        set((state) => ({ supplierPayments: state.supplierPayments.filter((p) => p.id !== id) }));

        // Recalculate
        if (poId) get().recalculatePurchaseOrderPaymentStatus(poId);
        get().recalculateSupplierTotals(supplierId);

        return true;
      },

      // Utility - Recalculation
      recalculateSupplierTotals: (supplierId) => {
        const supplier = get().suppliers.find((s) => s.id === supplierId);
        if (!supplier) return;

        const supplierPOs = get().purchaseOrders.filter((p) => p.supplierId === supplierId && p.status !== "cancelled");
        const totalPurchases = supplierPOs.reduce((sum, p) => sum + p.totalAmount, 0);

        const supplierPayments = get().supplierPayments.filter((p) => p.supplierId === supplierId);
        const totalPaid = supplierPayments.reduce((sum, p) => sum + p.amount, 0);

        const productCount = new Set(
          supplierPOs.flatMap((p) => p.items.map((i) => i.productId))
        ).size;

        get().updateSupplier(supplierId, {
          totalPurchases,
          totalPayable: totalPurchases - totalPaid,
          productCount,
        });
      },

      recalculatePurchaseOrderTotals: (poId) => {
        const po = get().purchaseOrders.find((p) => p.id === poId);
        if (!po) return;

        const subtotal = po.items.reduce((sum, item) => sum + item.totalPrice, 0);
        const taxAmount = subtotal * 0.12; // 12% VAT
        const totalAmount = subtotal + taxAmount - po.discountAmount;

        get().updatePurchaseOrder(poId, { subtotal, taxAmount, totalAmount });
      },

      recalculatePurchaseOrderPaymentStatus: (poId) => {
        const po = get().purchaseOrders.find((p) => p.id === poId);
        if (!po) return;

        const payments = get().supplierPayments.filter((p) => p.purchaseOrderId === poId);
        const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0);
        const balanceAmount = po.totalAmount - paidAmount;

        let paymentStatus: SupplierPaymentStatus = "unpaid";
        if (paidAmount >= po.totalAmount) {
          paymentStatus = "paid";
        } else if (paidAmount > 0) {
          paymentStatus = "partially-paid";
        }

        get().updatePurchaseOrder(poId, { paidAmount, balanceAmount, paymentStatus });
      },

      getSupplierBalance: (supplierId) => {
        const supplier = get().suppliers.find((s) => s.id === supplierId);
        if (!supplier) return null;

        const payments = get().supplierPayments.filter((p) => p.supplierId === supplierId);
        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
        const totalPurchases = supplier.totalPurchases ?? 0;

        return {
          totalPurchases,
          totalPaid,
          balance: totalPurchases - totalPaid,
        };
      },

      getPurchaseOrderBalance: (poId) => {
        const po = get().purchaseOrders.find((p) => p.id === poId);
        if (!po) return { totalAmount: 0, paidAmount: 0, balance: 0 };

        return {
          totalAmount: po.totalAmount,
          paidAmount: po.paidAmount,
          balance: po.balanceAmount,
        };
      },
    }),
    {
      name: "rcs-supplier-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        suppliers: state.suppliers,
        purchaseOrders: state.purchaseOrders,
        supplierPayments: state.supplierPayments,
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
export const useSuppliers = (filters?: { status?: Supplier["status"]; search?: string }) =>
  useSupplierStore(useShallow((state) => state.getSuppliers(filters)));

export const useSupplier = (id: string) =>
  useSupplierStore(useShallow((state) => state.getSupplier(id)));

export const usePurchaseOrders = (filters?: { status?: PurchaseOrderStatus | PurchaseOrderStatus[]; supplierId?: string; startDate?: string; endDate?: string }) =>
  useSupplierStore(useShallow((state) => state.getPurchaseOrders(filters)));

export const usePurchaseOrder = (id: string) =>
  useSupplierStore(useShallow((state) => state.getPurchaseOrder(id)));

export const useSupplierPayments = (filters?: { supplierId?: string; purchaseOrderId?: string; startDate?: string; endDate?: string }) =>
  useSupplierStore(useShallow((state) => state.getSupplierPayments(filters)));

export const useSupplierBalance = (supplierId: string) =>
  useSupplierStore(useShallow((state) => state.getSupplierBalance(supplierId)));

export const usePurchaseOrderBalance = (poId: string) =>
  useSupplierStore(useShallow((state) => state.getPurchaseOrderBalance(poId)));

export const useSupplierStoreHydrated = () =>
  useSupplierStore(useShallow((state) => state.hydrated));