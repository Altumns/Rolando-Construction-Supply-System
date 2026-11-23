"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  OnlineOrder,
  OnlineOrderItem,
  OnlineOrderStatus,
  PaymentMethod,
} from "@/types/entities";
import { generateId } from "@/lib/utils";
import { useProductStore } from "./useProductStore";
import { useInventoryStore } from "./useInventoryStore";
import { useCustomerStore } from "./useCustomerStore";
import { usePOSStore } from "./usePOSStore";

interface OrderState {
  // State
  orders: OnlineOrder[];
  hydrated: boolean;

  // Actions - Order Management
  createOrder: (data: {
    customerId?: string;
    guestEmail?: string;
    guestPhone?: string;
    items: Omit<OnlineOrderItem, "id" | "reservedQuantity" | "deliveredQuantity" | "lineTotal">[];
    shippingAddress: OnlineOrder["shippingAddress"];
    billingAddress?: OnlineOrder["billingAddress"];
    paymentMethod: PaymentMethod;
    paymentReference?: string;
    deliveryDate?: string;
    deliveryTimeSlot?: string;
    notes?: string;
  }) => OnlineOrder | null;

  getOrder: (id: string) => OnlineOrder | undefined;
  getOrderByNumber: (orderNumber: string) => OnlineOrder | undefined;
  getOrderByGuestToken: (guestToken: string) => OnlineOrder | undefined;
  getOrders: (filters?: {
    customerId?: string;
    status?: OnlineOrderStatus;
    startDate?: string;
    endDate?: string;
    guestToken?: string;
  }) => OnlineOrder[];

  // Order Workflow Actions
  approveOrder: (orderId: string, approvedBy: string, approvedByName: string, adjustments?: { itemId: string; quantity: number }[]) => boolean;
  rejectOrder: (orderId: string, rejectedBy: string, rejectedByName: string, reason: string) => boolean;
  adjustOrder: (orderId: string, adjustedBy: string, adjustedByName: string, adjustments: { itemId: string; quantity: number }[]) => boolean;
  expireOrder: (orderId: string) => boolean;
  cancelOrder: (orderId: string, cancelledBy: string, cancelledByName: string, reason: string) => boolean;

  // Delivery workflow
  setDeliveryId: (orderId: string, deliveryId: string) => boolean;
  updateOrderStatus: (orderId: string, status: OnlineOrderStatus) => boolean;

  // Payment
  updatePaymentStatus: (orderId: string, paymentStatus: OnlineOrder["paymentStatus"], reference?: string) => boolean;

  // Stock reservation helpers
  reserveStockForOrder: (order: OnlineOrder, referenceId: string) => boolean;
  releaseStockForOrder: (order: OnlineOrder, referenceId: string) => boolean;
  confirmDeliveryForOrder: (order: OnlineOrder, referenceId: string) => boolean;

  // Customer purchase history integration
  recordCustomerPurchase: (order: OnlineOrder) => void;

  // Selectors
  getOrdersByCustomer: (customerId: string) => OnlineOrder[];
  getPendingOrders: () => OnlineOrder[];
  getOrdersRequiringApproval: () => OnlineOrder[];
  getOrdersByStatus: (status: OnlineOrderStatus) => OnlineOrder[];
  getOrdersForDelivery: () => OnlineOrder[]; // Approved, Preparing, Ready
  getExpiringOrders: (hours?: number) => OnlineOrder[];
}

const ORDER_STORAGE_KEY = "rcs-order-storage";

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      // Initial state
      orders: [],
      hydrated: false,

      // Create order
      createOrder: (data) => {
        const { items, shippingAddress, billingAddress, paymentMethod, paymentReference, deliveryDate, deliveryTimeSlot, customerId, guestEmail, guestPhone } = data;

        // Validate stock availability for all items
        const productStore = useProductStore.getState();

        for (const item of items) {
          const product = productStore.getProduct(item.productId);
          if (!product) return null;

          const variation = item.variationId
            ? product.variations.find((v) => v.id === item.variationId)
            : product.variations.find((v) => v.isDefault);

          if (!variation) return null;

          const available = variation.stock - variation.reservedStock;
          if (available < item.quantity) {
            return null; // Insufficient stock
          }
        }

        // Calculate totals
        const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const taxAmount = subtotal * 0.12; // Will use settings store in future
        const deliveryFee = 0; // Will be calculated based on delivery config
        const totalAmount = subtotal + taxAmount + deliveryFee;

        // Generate order number
        const now = new Date();
        const orderNumber = `ORD-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${generateId("ord").slice(-6).toUpperCase()}`;

        // Calculate expiration
        const orderSettings = { pendingOrderExpirationHours: 24 }; // Default, will use settings store
        const expiresAt = new Date(now.getTime() + orderSettings.pendingOrderExpirationHours * 60 * 60 * 1000).toISOString();

        // Create order items with reservedQuantity
        const orderItems: OnlineOrderItem[] = items.map((item) => ({
          ...item,
          id: generateId("oi"),
          lineTotal: item.unitPrice * item.quantity,
          reservedQuantity: item.quantity,
          deliveredQuantity: 0,
        }));

        const guestToken = customerId ? undefined : generateId("guest-token");
        const customer = customerId ? useCustomerStore.getState().getCustomer(customerId) : null;

        const order: OnlineOrder = {
          id: generateId("ord"),
          orderNumber,
          customerId: customerId || `guest-${guestToken}`,
          customerName: customer?.name || guestEmail || "Guest Customer",
          customerEmail: customer?.email || guestEmail || "",
          customerPhone: customer?.phone || guestPhone || "",
          status: "pending",
          items: orderItems,
          subtotal,
          discountAmount: 0,
          discountType: "percentage",
          discountValue: 0,
          taxAmount,
          deliveryFee,
          totalAmount,
          paymentMethod,
          paymentReference,
          paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
          shippingAddress,
          billingAddress: billingAddress || shippingAddress,
          deliveryDate,
          deliveryTimeSlot,
          expiresAt,
          guestToken,
          trackingUrl: guestToken ? `/shop/tracking/${guestToken}` : undefined,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        };

        // Reserve stock for the order
        const reservationSuccess = get().reserveStockForOrder(order, order.id);
        if (!reservationSuccess) {
          return null; // Failed to reserve stock
        }

        set((state) => ({ orders: [order, ...state.orders] }));
        return order;
      },

      getOrder: (id) => get().orders.find((o) => o.id === id),

      getOrderByNumber: (orderNumber) => get().orders.find((o) => o.orderNumber === orderNumber),

      getOrderByGuestToken: (guestToken) => get().orders.find((o) => o.guestToken === guestToken),

      getOrders: (filters) => {
        let orders = get().orders;

        if (filters?.customerId) {
          orders = orders.filter((o) => o.customerId === filters.customerId);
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
        if (filters?.guestToken) {
          orders = orders.filter((o) => o.guestToken === filters.guestToken);
        }

        return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      // Approve order
      approveOrder: (orderId, approvedBy, approvedByName, adjustments) => {
        const order = get().getOrder(orderId);
        if (!order || order.status !== "pending") return false;

        // If adjustments provided, validate and adjust stock reservations
        if (adjustments && adjustments.length > 0) {
          // Release old reservations
          get().releaseStockForOrder(order, orderId);

          // Apply adjustments
          const adjustedItems = order.items.map((item) => {
            const adj = adjustments.find((a) => a.itemId === item.id);
            if (adj) {
              return { ...item, quantity: adj.quantity, lineTotal: item.unitPrice * adj.quantity, reservedQuantity: adj.quantity };
            }
            return item;
          });

          // Update order with adjusted items
          const newSubtotal = adjustedItems.reduce((sum, item) => sum + item.lineTotal, 0);
          const newTaxAmount = newSubtotal * 0.12;
          const newTotalAmount = newSubtotal + newTaxAmount + order.deliveryFee;

          set((state) => ({
            orders: state.orders.map((o) =>
              o.id === orderId
                ? { ...o, items: adjustedItems, subtotal: newSubtotal, taxAmount: newTaxAmount, totalAmount: newTotalAmount, status: "approved", approvedBy, approvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
                : o
            ),
          }));
        } else {
          // No adjustments, just approve
          set((state) => ({
            orders: state.orders.map((o) =>
              o.id === orderId
                ? { ...o, status: "approved", approvedBy, approvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
                : o
            ),
          }));
        }

        // Re-reserve stock with adjusted quantities
        const updatedOrder = get().getOrder(orderId);
        if (updatedOrder) {
          get().reserveStockForOrder(updatedOrder, orderId);
        }

        return true;
      },

      // Reject order
      rejectOrder: (orderId, rejectedBy, rejectedByName, reason) => {
        const order = get().getOrder(orderId);
        if (!order || order.status !== "pending") return false;

        // Release stock reservation
        get().releaseStockForOrder(order, orderId);

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, status: "cancelled", rejectedBy, rejectedAt: new Date().toISOString(), rejectionReason: reason, updatedAt: new Date().toISOString() }
              : o
          ),
        }));

        return true;
      },

      // Adjust order (owner adjusts quantities)
      adjustOrder: (orderId, adjustedBy, adjustedByName, adjustments) => {
        const order = get().getOrder(orderId);
        if (!order || order.status !== "pending") return false;

        // Release old reservations
        get().releaseStockForOrder(order, orderId);

        // Apply adjustments
        const adjustedItems = order.items.map((item) => {
          const adj = adjustments.find((a) => a.itemId === item.id);
          if (adj) {
            return { ...item, quantity: adj.quantity, lineTotal: item.unitPrice * adj.quantity, reservedQuantity: adj.quantity };
          }
          return item;
        });

        // Remove items with 0 quantity
        const finalItems = adjustedItems.filter((item) => item.quantity > 0);

        const newSubtotal = finalItems.reduce((sum, item) => sum + item.lineTotal, 0);
        const newTaxAmount = newSubtotal * 0.12;
        const newTotalAmount = newSubtotal + newTaxAmount + order.deliveryFee;

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  items: finalItems,
                  subtotal: newSubtotal,
                  taxAmount: newTaxAmount,
                  totalAmount: newTotalAmount,
                  adjustedBy,
                  adjustedAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
        }));

        // Re-reserve stock with adjusted quantities
        const updatedOrder = get().getOrder(orderId);
        if (updatedOrder) {
          get().reserveStockForOrder(updatedOrder, orderId);
        }

        return true;
      },

      // Expire order (auto-cancel after expiration period)
      expireOrder: (orderId) => {
        const order = get().getOrder(orderId);
        if (!order || order.status !== "pending") return false;

        // Release stock reservation
        get().releaseStockForOrder(order, orderId);

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, status: "cancelled", cancelledBy: "system", cancelledAt: new Date().toISOString(), cancellationReason: "Order expired (no action within expiration period)", updatedAt: new Date().toISOString() }
              : o
          ),
        }));

        return true;
      },

      // Cancel order (customer or assistant)
      cancelOrder: (orderId, cancelledBy, cancelledByName, reason) => {
        const order = get().getOrder(orderId);
        if (!order || (order.status !== "pending" && order.status !== "approved" && order.status !== "preparing")) return false;

        // Release stock reservation
        get().releaseStockForOrder(order, orderId);

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, status: "cancelled", cancelledBy, cancelledAt: new Date().toISOString(), cancellationReason: reason, updatedAt: new Date().toISOString() }
              : o
          ),
        }));

        return true;
      },

      // Set delivery ID
      setDeliveryId: (orderId, deliveryId) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, deliveryId, updatedAt: new Date().toISOString() } : o
          ),
        }));
        return true;
      },

      // Update order status
      updateOrderStatus: (orderId, status) => {
        const order = get().getOrder(orderId);
        if (!order) return false;

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
          ),
        }));
        return true;
      },

      // Update payment status
      updatePaymentStatus: (orderId, paymentStatus, reference) => {
        const order = get().getOrder(orderId);
        if (!order) return false;

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, paymentStatus, paymentReference: reference || o.paymentReference, updatedAt: new Date().toISOString() }
              : o
          ),
        }));
        return true;
      },

      // Stock reservation for order
      reserveStockForOrder: (order, referenceId) => {
        const inventoryStore = useInventoryStore.getState();
        const productStore = useProductStore.getState();

        for (const item of order.items) {
          const product = productStore.getProduct(item.productId);
          if (!product) return false;

          const variation = item.variationId
            ? product.variations.find((v) => v.id === item.variationId)
            : product.variations.find((v) => v.isDefault);

          if (!variation) return false;

          const success = inventoryStore.reserveStock(
            item.productId,
            item.variationId,
            item.reservedQuantity,
            referenceId,
            "online-order",
            order.customerId,
            order.customerName
          );

          if (!success) {
            // Rollback previous reservations
            for (const prevItem of order.items) {
              if (prevItem.id === item.id) break;
              inventoryStore.releaseStock(
                prevItem.productId,
                prevItem.variationId,
                prevItem.reservedQuantity,
                referenceId,
                "online-order",
                "system",
                "System"
              );
            }
            return false;
          }
        }
        return true;
      },

      // Release stock reservation for order
      releaseStockForOrder: (order, referenceId) => {
        const inventoryStore = useInventoryStore.getState();

        for (const item of order.items) {
          if (item.reservedQuantity > 0) {
            inventoryStore.releaseStock(
              item.productId,
              item.variationId,
              item.reservedQuantity,
              referenceId,
              "online-order",
              "system",
              "System"
            );
          }
        }
        return true;
      },

      // Confirm delivery - convert reservation to actual deduction
      confirmDeliveryForOrder: (order, referenceId) => {
        const inventoryStore = useInventoryStore.getState();

        for (const item of order.items) {
          if (item.reservedQuantity > 0) {
            const success = inventoryStore.confirmReservation(
              item.productId,
              item.variationId,
              item.reservedQuantity,
              referenceId,
              "online-order",
              "system",
              "System"
            );

            if (!success) {
              console.error(`Failed to confirm delivery for item ${item.productId}`);
              return false;
            }
          }
        }

        // Update delivered quantities
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  items: o.items.map((item) => ({
                    ...item,
                    deliveredQuantity: item.reservedQuantity,
                  })),
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
        }));

        return true;
      },

      // Record customer purchase
      recordCustomerPurchase: (order) => {
        const customerStore = useCustomerStore.getState();
        const posStore = usePOSStore.getState();

        // Check if this is a registered customer
        const isGuest = order.customerId.startsWith("guest-");

        if (!isGuest) {
          // Check idempotency
          const idempotencyKey = `online-${order.id}`;
          if (posStore.isIdempotencyKeyUsed(idempotencyKey)) {
            return; // Already recorded
          }

          // Record purchase in customer store
          customerStore.recordPurchase(order.customerId, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            source: "online",
            totalAmount: order.totalAmount,
            date: order.createdAt,
            idempotencyKey,
            items: order.items.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              quantity: item.quantity,
              amount: item.lineTotal,
            })),
          });
        }
      },

      // Selectors
      getOrdersByCustomer: (customerId) => get().getOrders({ customerId }),

      getPendingOrders: () => get().getOrders({ status: "pending" }),

      getOrdersRequiringApproval: () => get().getOrders({ status: "pending" }),

      getOrdersByStatus: (status) => get().getOrders({ status }),

      getOrdersForDelivery: () => {
        const orders = get().orders;
        return orders.filter((o) => ["approved", "preparing", "ready"].includes(o.status));
      },

      getExpiringOrders: (hours = 24) => {
        const now = new Date();
        const cutoff = new Date(now.getTime() + hours * 60 * 60 * 1000);
        return get().orders.filter(
          (o) => o.status === "pending" && o.expiresAt && new Date(o.expiresAt) <= cutoff
        );
      },
    }),
    {
      name: ORDER_STORAGE_KEY,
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
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
        }
      },
      skipHydration: true,
    }
  )
);

// Selectors
export const useOrders = (filters?: { customerId?: string; status?: OnlineOrderStatus; startDate?: string; endDate?: string; guestToken?: string }) =>
  useOrderStore(useShallow((state) => state.getOrders(filters)));

export const useOrder = (id: string) =>
  useOrderStore(useShallow((state) => state.getOrder(id)));

export const useOrderByNumber = (orderNumber: string) =>
  useOrderStore(useShallow((state) => state.getOrderByNumber(orderNumber)));

export const useOrderByGuestToken = (guestToken: string) =>
  useOrderStore(useShallow((state) => state.getOrderByGuestToken(guestToken)));

export const usePendingOrders = () =>
  useOrderStore(useShallow((state) => state.getPendingOrders()));

export const useOrdersRequiringApproval = () =>
  useOrderStore(useShallow((state) => state.getOrdersRequiringApproval()));

export const useOrdersByStatus = (status: OnlineOrderStatus) =>
  useOrderStore(useShallow((state) => state.getOrdersByStatus(status)));

export const useOrdersForDelivery = () =>
  useOrderStore(useShallow((state) => state.getOrdersForDelivery()));

export const useExpiringOrders = (hours?: number) =>
  useOrderStore(useShallow((state) => state.getExpiringOrders(hours)));

export const useOrderStoreHydrated = () =>
  useOrderStore(useShallow((state) => state.hydrated));

export const useOrderActions = () =>
  useOrderStore(useShallow((state) => ({
    createOrder: state.createOrder,
    approveOrder: state.approveOrder,
    rejectOrder: state.rejectOrder,
    adjustOrder: state.adjustOrder,
    expireOrder: state.expireOrder,
    cancelOrder: state.cancelOrder,
    setDeliveryId: state.setDeliveryId,
    updateOrderStatus: state.updateOrderStatus,
    updatePaymentStatus: state.updatePaymentStatus,
    reserveStockForOrder: state.reserveStockForOrder,
    releaseStockForOrder: state.releaseStockForOrder,
    confirmDeliveryForOrder: state.confirmDeliveryForOrder,
    recordCustomerPurchase: state.recordCustomerPurchase,
  })));