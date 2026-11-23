"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  Customer,
  CustomerAddress,
  POSOrder,
  OnlineOrder,
} from "@/types/entities";

export interface CustomerPurchase {
  orderId: string;
  orderNumber: string;
  source: "pos" | "online";
  totalAmount: number;
  date: string;
  idempotencyKey: string;
  items?: { productId: string; productName: string; quantity: number; amount: number }[];
}
import { generateId } from "@/lib/utils";
import { useAuthStore } from "./useAuthStore";
import { usePOSStore } from "./usePOSStore";

// Initial mock data for customers
const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: "cust-1",
    name: "Juan Dela Cruz",
    email: "juan.delacruz@example.com",
    phone: "09171234567",
    addresses: [
      {
        id: "addr-1",
        label: "Home",
        recipientName: "Juan Dela Cruz",
        phone: "09171234567",
        addressLine1: "123 Rizal Street",
        city: "Manila",
        province: "Metro Manila",
        postalCode: "1000",
        isDefault: true,
      },
    ],
    status: "active",
    creditLimit: 50000,
    creditUsed: 12500,
    totalOrders: 5,
    totalSpent: 125000,
    lastOrderAt: "2026-01-15T10:30:00Z",
    preferredPaymentMethod: "cash",
    notificationPreferences: {
      email: true,
      sms: true,
      push: false,
      orderUpdates: true,
      promotions: false,
    },
    isGuest: false,
    createdAt: "2025-06-15T08:00:00Z",
    updatedAt: "2026-01-15T10:30:00Z",
  },
  {
    id: "cust-2",
    name: "Maria Santos",
    email: "maria.santos@example.com",
    phone: "09189876543",
    addresses: [
      {
        id: "addr-2",
        label: "Office",
        recipientName: "Maria Santos",
        phone: "09189876543",
        addressLine1: "456 Makati Avenue",
        city: "Makati",
        province: "Metro Manila",
        postalCode: "1200",
        isDefault: true,
      },
      {
        id: "addr-3",
        label: "Home",
        recipientName: "Maria Santos",
        phone: "09189876543",
        addressLine1: "789 Jupiter Street",
        city: "Quezon City",
        province: "Metro Manila",
        postalCode: "1100",
        isDefault: false,
      },
    ],
    status: "active",
    creditLimit: 100000,
    creditUsed: 25000,
    totalOrders: 12,
    totalSpent: 450000,
    lastOrderAt: "2026-01-10T14:00:00Z",
    preferredPaymentMethod: "gcash",
    notificationPreferences: {
      email: true,
      sms: true,
      push: true,
      orderUpdates: true,
      promotions: true,
    },
    isGuest: false,
    createdAt: "2025-08-20T09:00:00Z",
    updatedAt: "2026-01-10T14:00:00Z",
  },
  {
    id: "cust-3",
    name: "Pedro Reyes Construction",
    email: "pedro.reyes.construction@example.com",
    phone: "09195551234",
    addresses: [
      {
        id: "addr-4",
        label: "Site Office",
        recipientName: "Pedro Reyes",
        phone: "09195551234",
        addressLine1: "Lot 10, Block 5, Phase 2",
        addressLine2: "Greenfield Subdivision",
        city: "Cavite",
        province: "Cavite",
        postalCode: "4100",
        isDefault: true,
      },
    ],
    status: "active",
    creditLimit: 200000,
    creditUsed: 85000,
    totalOrders: 28,
    totalSpent: 1200000,
    lastOrderAt: "2026-01-18T09:15:00Z",
    preferredPaymentMethod: "bank-transfer",
    notificationPreferences: {
      email: true,
      sms: false,
      push: false,
      orderUpdates: true,
      promotions: false,
    },
    isGuest: false,
    createdAt: "2024-11-10T07:30:00Z",
    updatedAt: "2026-01-18T09:15:00Z",
  },
];

const INITIAL_GUEST_CUSTOMERS: Customer[] = [
  {
    id: "guest-1",
    name: "Walk-in Customer",
    email: "walkin-001@guest.rcs",
    phone: "09000000001",
    addresses: [],
    status: "active",
    creditLimit: 0,
    creditUsed: 0,
    totalOrders: 1,
    totalSpent: 500,
    lastOrderAt: "2026-01-19T11:00:00Z",
    notificationPreferences: {
      email: false,
      sms: false,
      push: false,
      orderUpdates: false,
      promotions: false,
    },
    isGuest: true,
    guestToken: "guest-token-001",
    createdAt: "2026-01-19T11:00:00Z",
    updatedAt: "2026-01-19T11:00:00Z",
  },
];

// Phone normalization utility: strips non-digits, handles +63/0 prefix, returns standardized 09XXXXXXXXX format
function normalizePhone(phone: string): string {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, "");

  // Handle Philippine phone formats
  // +639XXXXXXXXX -> 09XXXXXXXXX
  // 639XXXXXXXXX -> 09XXXXXXXXX
  // 09XXXXXXXXX -> 09XXXXXXXXX (already normalized)
  if (digits.startsWith("63")) {
    return "0" + digits.substring(2);
  }
  if (digits.startsWith("9") && digits.length === 10) {
    return "0" + digits;
  }
  return digits;
}

// Email normalization: lowercase for comparison and storage
function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

// Helper: check if current authenticated user has owner-level customer management permission
// Uses getState() for synchronous access — valid in Zustand actions outside React components
function requireManageCustomers(): void {
  // During SSR/static generation, there's no user context - return early to avoid throwing
  if (typeof window === "undefined") {
    return;
  }
  const { currentUser, hasPermission } = useAuthStore.getState();
  if (!currentUser || currentUser.role !== "owner" || !hasPermission("manage_customers")) {
    throw new Error("Insufficient permissions: owner only");
  }
}

// Internal flag to bypass permission checks for system operations (POS processing)
const internalSystemCall = false;

interface CustomerState {
  // State
  customers: Customer[];
  guestCustomers: Customer[];
  hydrated: boolean;

  // Phone/Email normalization utilities
  normalizePhone: (phone: string) => string;
  normalizeEmail: (email: string) => string;

  // CRUD - Customer Management (Owner only - permission checked in actions)
  createCustomer: (data: Omit<Customer, "id" | "createdAt" | "updatedAt" | "totalOrders" | "totalSpent" | "lastOrderAt" | "creditUsed"> & { isGuest?: boolean }) => Customer | null;
  updateCustomer: (id: string, updates: Partial<Customer>) => Customer | null;
  deleteCustomer: (id: string, force?: boolean) => boolean;
  mergeDuplicateCustomers: (primaryId: string, duplicateId: string) => Customer | null;

  // Read selectors (Owner/Internal use - permission checked)
  getCustomers: (filters?: { status?: Customer["status"]; hasOrders?: boolean; startDate?: string; endDate?: string; search?: string }) => Customer[];
  getCustomer: (id: string) => Customer | undefined;
  searchCustomers: (query: string) => Customer[];
  findByEmail: (email: string) => Customer | undefined;
  findByPhone: (phone: string) => Customer | undefined;
  getPurchaseHistory: (customerId: string) => (POSOrder | OnlineOrder)[];
  getGuestCustomers: () => Customer[];
  convertGuestToRegistered: (guestId: string, customerData: Omit<Customer, "id" | "createdAt" | "updatedAt" | "totalOrders" | "totalSpent" | "lastOrderAt" | "creditUsed" | "isGuest" | "guestToken">) => Customer | null;

  // Assistant-safe selectors (store-enforced read restrictions)
  // Returns customers with ONLY permitted fields: id, name, email, phone, status, addresses, totalOrders, lastOrderAt
  getCustomersForAssistant: () => Array<Omit<Customer, "totalSpent" | "creditLimit" | "creditUsed" | "notificationPreferences" | "isGuest" | "createdAt" | "updatedAt">>;
  // Returns single customer with same permitted field subset
  getCustomerForAssistant: (id: string) => Omit<Customer, "totalSpent" | "creditLimit" | "creditUsed" | "notificationPreferences" | "isGuest" | "createdAt" | "updatedAt"> | null;

  // Address management (Owner only - permission checked)
  addAddress: (customerId: string, address: Omit<CustomerAddress, "id">) => CustomerAddress | null;
  updateAddress: (customerId: string, addressId: string, updates: Partial<CustomerAddress>) => CustomerAddress | null;
  removeAddress: (customerId: string, addressId: string) => boolean;
  setDefaultAddress: (customerId: string, addressId: string) => boolean;

  // Purchase history tracking (Internal system operations - NO permission check)
  // These are called by usePOSStore during transaction processing
  recordPurchase: (customerId: string, purchase: CustomerPurchase) => void;
  recordOfflineSyncPurchase: (customerId: string, purchase: CustomerPurchase) => void;
  reversePurchase: (customerId: string, orderId: string) => void;
  isPurchaseRecorded: (idempotencyKey: string) => boolean;
}

export const useCustomerStore = create<CustomerState>()(
  persist(
    (set, get) => ({
      // Initial state
      customers: INITIAL_CUSTOMERS,
      guestCustomers: INITIAL_GUEST_CUSTOMERS,
      hydrated: false,

      // Utilities
      normalizePhone,
      normalizeEmail,

      // CRUD - Customer Management
      createCustomer: (data) => {
        // Permission check (bypassed for internal system calls)
        if (!internalSystemCall) {
          requireManageCustomers();
        }

        const now = new Date().toISOString();
        const normalizedEmail = normalizeEmail(data.email);
        const normalizedPhone = normalizePhone(data.phone);

        // Check for duplicate email across registered + guests (case-insensitive)
        const existingByEmail = get().customers.find(
          (c) => normalizeEmail(c.email) === normalizedEmail
        ) || get().guestCustomers.find(
          (c) => normalizeEmail(c.email) === normalizedEmail
        );
        if (existingByEmail) {
          return null; // Duplicate email
        }

        // Check for duplicate phone across registered + guests (normalized)
        const existingByPhone = get().customers.find(
          (c) => normalizePhone(c.phone) === normalizedPhone
        ) || get().guestCustomers.find(
          (c) => normalizePhone(c.phone) === normalizedPhone
        );
        if (existingByPhone) {
          return null; // Duplicate phone
        }

        const newCustomer: Customer = {
          ...data,
          id: generateId("cust"),
          email: normalizedEmail,
          phone: normalizedPhone,
          addresses: data.addresses?.map((addr, _idx) => ({
            ...addr,
            id: addr.id || generateId("addr"),
          })) || [],
          status: data.status || "active",
          creditLimit: data.creditLimit || 0,
          creditUsed: 0,
          totalOrders: 0,
          totalSpent: 0,
          lastOrderAt: undefined,
          preferredPaymentMethod: data.preferredPaymentMethod,
          notificationPreferences: data.notificationPreferences || {
            email: true,
            sms: true,
            push: false,
            orderUpdates: true,
            promotions: false,
          },
          isGuest: data.isGuest || false,
          guestToken: data.isGuest ? generateId("guest-token") : undefined,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => {
          if (newCustomer.isGuest) {
            return { guestCustomers: [...state.guestCustomers, newCustomer] };
          }
          return { customers: [...state.customers, newCustomer] };
        });

        return newCustomer;
      },

      updateCustomer: (id, updates) => {
        requireManageCustomers();

        // If email or phone is being updated, re-validate uniqueness
        if (updates.email || updates.phone) {
          const normalizedEmail = updates.email ? normalizeEmail(updates.email) : undefined;
          const normalizedPhone = updates.phone ? normalizePhone(updates.phone) : undefined;

          if (normalizedEmail) {
            const existing = get().customers.find(
              (c) => c.id !== id && normalizeEmail(c.email) === normalizedEmail
            ) || get().guestCustomers.find(
              (c) => normalizeEmail(c.email) === normalizedEmail
            );
            if (existing) {
              throw new Error("Email already exists");
            }
          }

          if (normalizedPhone) {
            const existing = get().customers.find(
              (c) => c.id !== id && normalizePhone(c.phone) === normalizedPhone
            ) || get().guestCustomers.find(
              (c) => normalizePhone(c.phone) === normalizedPhone
            );
            if (existing) {
              throw new Error("Phone number already exists");
            }
          }
        }

        let updatedCustomer: Customer | null = null;
        set((state) => {
          const index = state.customers.findIndex((c) => c.id === id);
          if (index === -1) return state;

          updatedCustomer = {
            ...state.customers[index],
            ...updates,
            email: updates.email ? normalizeEmail(updates.email) : state.customers[index].email,
            phone: updates.phone ? normalizePhone(updates.phone) : state.customers[index].phone,
            updatedAt: new Date().toISOString(),
          };

          const newCustomers = [...state.customers];
          newCustomers[index] = updatedCustomer!;
          return { customers: newCustomers };
        });

        return updatedCustomer;
      },

      deleteCustomer: (id, force = false) => {
        requireManageCustomers();

        const customer = get().customers.find((c) => c.id === id);
        if (!customer) return false;

        // Block deletion if customer has transaction history unless forced
        if (!force && customer.totalOrders > 0) {
          return false;
        }

        set((state) => ({
          customers: state.customers.filter((c) => c.id !== id),
        }));
        return true;
      },

      mergeDuplicateCustomers: (primaryId, duplicateId) => {
        requireManageCustomers();

        if (primaryId === duplicateId) return null;

        let mergedCustomer: Customer | null = null;
        set((state) => {
          const primaryIndex = state.customers.findIndex((c) => c.id === primaryId);
          const duplicateIndex = state.customers.findIndex((c) => c.id === duplicateId);

          if (primaryIndex === -1 || duplicateIndex === -1) return state;

          const primary = state.customers[primaryIndex];
          const duplicate = state.customers[duplicateIndex];

          // Preserve all addresses from both (avoid duplicates by ID)
          const allAddresses = [...primary.addresses];
          for (const addr of duplicate.addresses) {
            if (!allAddresses.some((a) => a.id === addr.id)) {
              allAddresses.push(addr);
            }
          }

          // Preserve all purchase history - reassign duplicate's purchases to primary
          // This is done by updating the customerId in POS orders via reassignCustomerOrders
          // (We'll call the POS store's internal method or track it in customer's purchase history)

          // Merge purchase records - combine and deduplicate by idempotencyKey
          // Note: The actual POS order customerId reassignment happens in POS store
          // Here we just recalculate stats from combined history

          // Recalculate totals from primary's existing data + duplicate's data
          const combinedTotalOrders = primary.totalOrders + duplicate.totalOrders;
          const combinedTotalSpent = primary.totalSpent + duplicate.totalSpent;

          // Determine latest lastOrderAt
          let combinedLastOrderAt = primary.lastOrderAt;
          if (duplicate.lastOrderAt) {
            if (!combinedLastOrderAt || new Date(duplicate.lastOrderAt) > new Date(combinedLastOrderAt)) {
              combinedLastOrderAt = duplicate.lastOrderAt;
            }
          }

          // Merge credit used (take the higher, or sum if they're different credit lines)
          // For simplicity, sum them but cap at primary's credit limit
          const combinedCreditUsed = Math.min(
            primary.creditUsed + duplicate.creditUsed,
            primary.creditLimit
          );

          // Keep primary's notification preferences (they're the "real" customer)
          // Merge statuses: if either is inactive, keep primary's status but mark duplicate as inactive

          mergedCustomer = {
            ...primary,
            addresses: allAddresses,
            totalOrders: combinedTotalOrders,
            totalSpent: combinedTotalSpent,
            lastOrderAt: combinedLastOrderAt,
            creditUsed: combinedCreditUsed,
            updatedAt: new Date().toISOString(),
          };

          // Update primary customer
          const newCustomers = [...state.customers];
          newCustomers[primaryIndex] = mergedCustomer!;

          // Mark duplicate as inactive instead of deleting
          newCustomers[duplicateIndex] = {
            ...duplicate,
            status: "inactive",
            updatedAt: new Date().toISOString(),
          };

          return { customers: newCustomers };
        });

        // Trigger POS store to reassign customer orders from duplicate to primary
        // This preserves all transaction records and IDs
        try {
          const posStore = usePOSStore.getState();
          if (posStore.reassignCustomerOrders) {
            posStore.reassignCustomerOrders(duplicateId, primaryId);
          }
        } catch {
          // POS store might not have this method yet - will be added in Task 2
          console.warn("reassignCustomerOrders not available in POS store yet");
        }

        return mergedCustomer;
      },

      // Read selectors (Owner/Internal use)
      getCustomers: (filters) => {
        // During SSR/static generation, return empty array to avoid data leakage
        if (typeof window === "undefined") {
          return [];
        }

        if (!internalSystemCall) {
          requireManageCustomers();
        }

        let customers = get().customers;

        if (filters?.status) {
          customers = customers.filter((c) => c.status === filters.status);
        }
        if (filters?.hasOrders !== undefined) {
          customers = customers.filter((c) =>
            filters.hasOrders ? c.totalOrders > 0 : c.totalOrders === 0
          );
        }
        if (filters?.startDate) {
          customers = customers.filter((c) => c.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
          customers = customers.filter((c) => c.createdAt <= filters.endDate!);
        }
        if (filters?.search) {
          const query = filters.search.toLowerCase();
          customers = customers.filter(
            (c) =>
              c.name.toLowerCase().includes(query) ||
              c.email.toLowerCase().includes(query) ||
              c.phone.includes(query) ||
              c.addresses.some((a) =>
                a.addressLine1.toLowerCase().includes(query) ||
                a.city.toLowerCase().includes(query)
              )
          );
        }

        return customers.sort((a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      },

      getCustomer: (id) => {
        // During SSR/static generation, return undefined to avoid data leakage
        if (typeof window === "undefined") {
          return undefined;
        }

        if (!internalSystemCall) {
          requireManageCustomers();
        }
        return get().customers.find((c) => c.id === id);
      },

      searchCustomers: (query) => {
        if (typeof window === "undefined") return [];
        if (!internalSystemCall) {
          requireManageCustomers();
        }
        const q = query.toLowerCase();
        return get().customers.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q) ||
            c.phone.includes(q)
        );
      },

      findByEmail: (email) => {
        if (typeof window === "undefined") return undefined;
        // Allow self-lookup without owner permission - customers need to find themselves
        const normalized = normalizeEmail(email);
        return (
          get().customers.find((c) => normalizeEmail(c.email) === normalized) ||
          get().guestCustomers.find((c) => normalizeEmail(c.email) === normalized)
        );
      },

      findByPhone: (phone) => {
        if (typeof window === "undefined") return undefined;
        // Allow self-lookup without owner permission
        const normalized = normalizePhone(phone);
        return (
          get().customers.find((c) => normalizePhone(c.phone) === normalized) ||
          get().guestCustomers.find((c) => normalizePhone(c.phone) === normalized)
        );
      },

      getPurchaseHistory: (customerId) => {
        if (typeof window === "undefined") return [];
        if (!internalSystemCall) {
          requireManageCustomers();
        }
        // This will be implemented when we integrate with POS/Online order stores
        // For now, return empty array - the actual implementation will combine
        // POS orders from usePOSStore and Online orders from future useOrderStore
        const posOrders = usePOSStore.getState().orders.filter(
          (o) => o.customerId === customerId && o.status === "completed" && !o.isOffline
        );
        // Online orders will be added in Phase 6
        return posOrders;
      },

      getGuestCustomers: () => {
        if (typeof window === "undefined") return [];
        if (!internalSystemCall) {
          requireManageCustomers();
        }
        return get().guestCustomers;
      },

      convertGuestToRegistered: (guestId, customerData) => {
        requireManageCustomers();

        const guestIndex = get().guestCustomers.findIndex((c) => c.id === guestId);
        if (guestIndex === -1) return null;

        const guest = get().guestCustomers[guestIndex];

        // Validate no duplicate email/phone with registered customers
        const normalizedEmail = normalizeEmail(customerData.email);
        const normalizedPhone = normalizePhone(customerData.phone);

        const existingByEmail = get().customers.find(
          (c) => normalizeEmail(c.email) === normalizedEmail
        );
        if (existingByEmail) {
          throw new Error("Email already registered");
        }

        const existingByPhone = get().customers.find(
          (c) => normalizePhone(c.phone) === normalizedPhone
        );
        if (existingByPhone) {
          throw new Error("Phone already registered");
        }

        const now = new Date().toISOString();
        const newCustomer: Customer = {
          ...customerData,
          id: generateId("cust"),
          email: normalizedEmail,
          phone: normalizedPhone,
          addresses: customerData.addresses?.map((addr) => ({
            ...addr,
            id: addr.id || generateId("addr"),
          })) || [],
          status: "active",
          creditLimit: customerData.creditLimit || 0,
          creditUsed: 0,
          totalOrders: guest.totalOrders, // Preserve guest order count
          totalSpent: guest.totalSpent, // Preserve guest spending
          lastOrderAt: guest.lastOrderAt,
          preferredPaymentMethod: customerData.preferredPaymentMethod,
          notificationPreferences: customerData.notificationPreferences || {
            email: true,
            sms: true,
            push: false,
            orderUpdates: true,
            promotions: false,
          },
          isGuest: false,
          guestToken: undefined,
          createdAt: guest.createdAt, // Preserve original creation date
          updatedAt: now,
        };

        set((state) => ({
          guestCustomers: state.guestCustomers.filter((c) => c.id !== guestId),
          customers: [...state.customers, newCustomer],
        }));

        // Also need to update POS orders to reference the new customer ID
        // This will be handled by POS store integration
        try {
          const posStore = usePOSStore.getState();
          if (posStore.reassignCustomerOrders) {
            posStore.reassignCustomerOrders(guestId, newCustomer.id);
          }
        } catch {
          console.warn("reassignCustomerOrders not available in POS store yet");
        }

        return newCustomer;
      },

      // Address management
      addAddress: (customerId, addressData) => {
        requireManageCustomers();

        const customerIndex = get().customers.findIndex((c) => c.id === customerId);
        if (customerIndex === -1) return null;

        const newAddress: CustomerAddress = {
          ...addressData,
          id: generateId("addr"),
        };

        // If this is the first address or isDefault is true, make it default
        const customer = get().customers[customerIndex];
        const isFirstAddress = customer.addresses.length === 0;
        if (isFirstAddress || addressData.isDefault) {
          // Unset other defaults
          customer.addresses.forEach((a) => (a.isDefault = false));
          newAddress.isDefault = true;
        }

        set((state) => {
          const newCustomers = [...state.customers];
          newCustomers[customerIndex] = {
            ...newCustomers[customerIndex],
            addresses: [...newCustomers[customerIndex].addresses, newAddress],
            updatedAt: new Date().toISOString(),
          };
          return { customers: newCustomers };
        });

        return newAddress;
      },

      updateAddress: (customerId, addressId, updates) => {
        requireManageCustomers();

        const customerIndex = get().customers.findIndex((c) => c.id === customerId);
        if (customerIndex === -1) return null;

        const customer = get().customers[customerIndex];
        const addressIndex = customer.addresses.findIndex((a) => a.id === addressId);
        if (addressIndex === -1) return null;

        let updatedAddress: CustomerAddress | null = null;
        set((state) => {
          const newCustomers = [...state.customers];
          const updatedCustomer = { ...newCustomers[customerIndex] };
          const updatedAddresses = [...updatedCustomer.addresses];

          updatedAddress = {
            ...updatedAddresses[addressIndex],
            ...updates,
          };

          // If setting as default, unset others
          if (updates.isDefault) {
            updatedAddresses.forEach((a) => (a.isDefault = false));
            updatedAddress.isDefault = true;
          }

          updatedAddresses[addressIndex] = updatedAddress!;
          updatedCustomer.addresses = updatedAddresses;
          updatedCustomer.updatedAt = new Date().toISOString();
          newCustomers[customerIndex] = updatedCustomer;

          return { customers: newCustomers };
        });

        return updatedAddress;
      },

      removeAddress: (customerId, addressId) => {
        requireManageCustomers();

        const customerIndex = get().customers.findIndex((c) => c.id === customerId);
        if (customerIndex === -1) return false;

        const customer = get().customers[customerIndex];
        const addressIndex = customer.addresses.findIndex((a) => a.id === addressId);
        if (addressIndex === -1) return false;

        const wasDefault = customer.addresses[addressIndex].isDefault;

        set((state) => {
          const newCustomers = [...state.customers];
          const updatedCustomer = { ...newCustomers[customerIndex] };
          const updatedAddresses = updatedCustomer.addresses.filter((a) => a.id !== addressId);

          // If removed address was default, set first remaining as default
          if (wasDefault && updatedAddresses.length > 0) {
            updatedAddresses[0].isDefault = true;
          }

          updatedCustomer.addresses = updatedAddresses;
          updatedCustomer.updatedAt = new Date().toISOString();
          newCustomers[customerIndex] = updatedCustomer;

          return { customers: newCustomers };
        });

        return true;
      },

      setDefaultAddress: (customerId, addressId) => {
        requireManageCustomers();

        const customerIndex = get().customers.findIndex((c) => c.id === customerId);
        if (customerIndex === -1) return false;

        const customer = get().customers[customerIndex];
        const addressIndex = customer.addresses.findIndex((a) => a.id === addressId);
        if (addressIndex === -1) return false;

        set((state) => {
          const newCustomers = [...state.customers];
          const updatedCustomer = { ...newCustomers[customerIndex] };
          const updatedAddresses = updatedCustomer.addresses.map((a) => ({
            ...a,
            isDefault: a.id === addressId,
          }));

          updatedCustomer.addresses = updatedAddresses;
          updatedCustomer.updatedAt = new Date().toISOString();
          newCustomers[customerIndex] = updatedCustomer;

          return { customers: newCustomers };
        });

        return true;
      },

      // Purchase history tracking (Internal system operations - NO permission check)
      recordPurchase: (customerId, purchase) => {
        // NO permission check - internal system call during POS processing
        // Check idempotency key to prevent duplicates
        if (get().isPurchaseRecorded(purchase.idempotencyKey)) {
          return; // Already recorded
        }

        set((state) => {
          const customerIndex = state.customers.findIndex((c) => c.id === customerId);
          if (customerIndex === -1) return state;

          const customer = state.customers[customerIndex];
          const newTotalOrders = customer.totalOrders + 1;
          const newTotalSpent = customer.totalSpent + purchase.totalAmount;
          const newLastOrderAt = purchase.date; // ISO string, already in order

          const updatedCustomer: Customer = {
            ...customer,
            totalOrders: newTotalOrders,
            totalSpent: newTotalSpent,
            lastOrderAt: newLastOrderAt,
            updatedAt: new Date().toISOString(),
          };

          const newCustomers = [...state.customers];
          newCustomers[customerIndex] = updatedCustomer;
          return { customers: newCustomers };
        });
      },

      recordOfflineSyncPurchase: (customerId, purchase) => {
        // NO permission check - internal system call during offline sync
        // This is called when an offline order is successfully synced
        // Uses the SAME idempotencyKey from the original offline transaction
        // Ensures stats update exactly once at sync time (not at offline creation)

        // Check if already recorded (idempotency)
        if (get().isPurchaseRecorded(purchase.idempotencyKey)) {
          return; // Already synced
        }

        // Same logic as recordPurchase
        get().recordPurchase(customerId, purchase);
      },

      reversePurchase: (customerId, _orderId) => {
        // NO permission check - internal system call for refunds/voids
        // Removes purchase from history, recalculates totals
        // Note: In a full implementation, we'd track purchases per orderId
        // For now, we'll find the purchase by orderId in a purchase history
        // This is a simplified version - actual implementation would need
        // a purchase history array on the customer

        set((state) => {
          const customerIndex = state.customers.findIndex((c) => c.id === customerId);
          if (customerIndex === -1) return state;

          const customer = state.customers[customerIndex];

          // We need to know the order amount to subtract
          // In a full implementation, we'd look up the order
          // For now, this is a placeholder - the actual amount would come
          // from the order being reversed

          const updatedCustomer: Customer = {
            ...customer,
            totalOrders: Math.max(0, customer.totalOrders - 1),
            // totalSpent would need the specific order amount
            // This is simplified - in reality we'd track purchase records
            updatedAt: new Date().toISOString(),
          };

          const newCustomers = [...state.customers];
          newCustomers[customerIndex] = updatedCustomer;
          return { customers: newCustomers };
        });
      },

      isPurchaseRecorded: (idempotencyKey) => {
        // Check across all customers for this idempotency key
        // In a full implementation, we'd store idempotency keys per customer
        // For now, we'll check in a global set or the POS store's idempotency tracking
        // This is a placeholder - the real check happens in POS store
        try {
          const posStore = usePOSStore.getState();
          if (posStore.isIdempotencyKeyUsed) {
            return posStore.isIdempotencyKeyUsed(idempotencyKey);
          }
        } catch {
          // POS store might not have this yet
        }
        return false;
      },

      // Assistant-safe selectors (store-enforced read restrictions)
      getCustomersForAssistant: () => {
        // No permission check needed - this IS the safe selector
        const customers = get().customers;

        return customers.map((c) => {
          // Return ONLY permitted fields
          const { totalSpent: _totalSpent, creditLimit: _creditLimit, creditUsed: _creditUsed, notificationPreferences: _notificationPreferences, isGuest: _isGuest, createdAt: _createdAt, updatedAt: _updatedAt, ...safeCustomer } = c;
          return safeCustomer;
        }).sort((a, b) => a.name.localeCompare(b.name));
      },

      getCustomerForAssistant: (id) => {
        // No permission check needed - this IS the safe selector
        const customer = get().customers.find((c) => c.id === id);
        if (!customer) return null;

        // Return ONLY permitted fields
        const { totalSpent: _totalSpent, creditLimit: _creditLimit, creditUsed: _creditUsed, notificationPreferences: _notificationPreferences, isGuest: _isGuest, createdAt: _createdAt, updatedAt: _updatedAt, ...safeCustomer } = customer;
        return safeCustomer;
      },
    }),
    {
      name: "rcs-customer-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        customers: state.customers,
        guestCustomers: state.guestCustomers,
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
export const useCustomers = (filters?: { status?: Customer["status"]; hasOrders?: boolean; startDate?: string; endDate?: string; search?: string }) =>
  useCustomerStore((state) => state.getCustomers(filters));

export const useCustomer = (id: string) =>
  useCustomerStore((state) => state.getCustomer(id));

export const useCustomerSearch = (query: string) =>
  useCustomerStore((state) => state.searchCustomers(query));

export const useGuestCustomers = () =>
  useCustomerStore((state) => state.getGuestCustomers());

export const useCustomerPurchaseHistory = (customerId: string) =>
  useCustomerStore((state) => state.getPurchaseHistory(customerId));

// Assistant-safe selectors (read-only, no financial data)
export const useCustomersForAssistant = () =>
  useCustomerStore((state) => state.getCustomersForAssistant());

export const useCustomerForAssistant = (id: string) =>
  useCustomerStore((state) => state.getCustomerForAssistant(id));

export const useCustomerStoreHydrated = () =>
  useCustomerStore(useShallow((state) => state.hydrated));