"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { generateId } from "@/lib/utils";
import { useProductStore } from "./useProductStore";

// Cart item structure for customer website
export interface CartItem {
  id: string; // cart item id
  productId: string;
  productName: string;
  productSku: string;
  variationId?: string;
  variationName?: string;
  variationSku: string;
  unitPrice: number;
  quantity: number;
  unitName: string;
  image?: string;
  notes?: string;
  addedAt: string;
}

interface CartState {
  // State
  items: CartItem[];
  isLoading: boolean;
  hydrated: boolean;

  // Actions
  addItem: (item: Omit<CartItem, "id" | "addedAt">) => { success: boolean; error?: string };
  updateQuantity: (itemId: string, quantity: number) => { success: boolean; error?: string };
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  getItem: (itemId: string) => CartItem | undefined;
  getTotalItems: () => number;
  getSubtotal: () => number;
  getItemCount: () => number;
  validateStock: () => { valid: boolean; errors: string[] };

  // Sync with product store for real-time stock checks
  syncWithProducts: () => void;
}

const CART_STORAGE_KEY = "rcs-cart-storage";

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      // Initial state
      items: [],
      isLoading: false,
      hydrated: false,

      // Add item to cart
      addItem: (itemData) => {
        const { items } = get();
        const productStore = useProductStore.getState();
        const product = productStore.getProduct(itemData.productId);

        if (!product) {
          return { success: false, error: "Product not found" };
        }

        // Find the variation
        const variation = itemData.variationId
          ? product.variations.find((v) => v.id === itemData.variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) {
          return { success: false, error: "Variation not found" };
        }

        // Check available stock
        const availableStock = variation.stock - variation.reservedStock;
        const existingItem = items.find(
          (i) => i.productId === itemData.productId && i.variationId === itemData.variationId
        );
        const currentInCart = existingItem?.quantity || 0;
        const requestedQuantity = itemData.quantity + currentInCart;

        if (availableStock < requestedQuantity) {
          return {
            success: false,
            error: `Insufficient stock. Available: ${availableStock}, In cart: ${currentInCart}, Requested: ${requestedQuantity}`,
          };
        }

        const now = new Date().toISOString();

        if (existingItem) {
          // Update existing item
          set((state) => ({
            items: state.items.map((item) =>
              item.id === existingItem.id
                ? { ...item, quantity: requestedQuantity }
                : item
            ),
          }));
        } else {
          // Add new item
          const newItem: CartItem = {
            ...itemData,
            id: generateId("cart"),
            addedAt: now,
            variationSku: variation.sku,
            unitName: product.unitName || "unit",
          };
          set((state) => ({ items: [...state.items, newItem] }));
        }

        return { success: true };
      },

      // Update item quantity
      updateQuantity: (itemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(itemId);
          return { success: true };
        }

        const { items } = get();
        const item = items.find((i) => i.id === itemId);
        if (!item) {
          return { success: false, error: "Item not found in cart" };
        }

        // Check stock availability
        const productStore = useProductStore.getState();
        const product = productStore.getProduct(item.productId);
        if (!product) {
          return { success: false, error: "Product no longer available" };
        }

        const variation = item.variationId
          ? product.variations.find((v) => v.id === item.variationId)
          : product.variations.find((v) => v.isDefault);

        if (!variation) {
          return { success: false, error: "Variation no longer available" };
        }

        const availableStock = variation.stock - variation.reservedStock;
        if (availableStock < quantity) {
          return {
            success: false,
            error: `Insufficient stock. Available: ${availableStock}, Requested: ${quantity}`,
          };
        }

        set((state) => ({
          items: state.items.map((i) =>
            i.id === itemId ? { ...i, quantity } : i
          ),
        }));

        return { success: true };
      },

      // Remove item from cart
      removeItem: (itemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== itemId),
        }));
      },

      // Clear entire cart
      clearCart: () => {
        set({ items: [] });
      },

      // Get single item
      getItem: (itemId) => {
        return get().items.find((item) => item.id === itemId);
      },

      // Get total number of items (sum of quantities)
      getTotalItems: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      // Get subtotal
      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      },

      // Get unique item count
      getItemCount: () => {
        return get().items.length;
      },

      // Validate stock for all items
      validateStock: () => {
        const { items } = get();
        const productStore = useProductStore.getState();
        const errors: string[] = [];

        for (const item of items) {
          const product = productStore.getProduct(item.productId);
          if (!product) {
            errors.push(`${item.productName}: Product no longer available`);
            continue;
          }

          const variation = item.variationId
            ? product.variations.find((v) => v.id === item.variationId)
            : product.variations.find((v) => v.isDefault);

          if (!variation) {
            errors.push(`${item.productName}: Variation no longer available`);
            continue;
          }

          const availableStock = variation.stock - variation.reservedStock;
          if (availableStock < item.quantity) {
            errors.push(
              `${item.productName} (${variation.name || "default"}): Insufficient stock. Available: ${availableStock}, In cart: ${item.quantity}`
            );
          }
        }

        return { valid: errors.length === 0, errors };
      },

      // Sync with products (for real-time updates)
      syncWithProducts: () => {
        // This can be called periodically to update stock status
        // The validation happens on add/update, but this ensures UI reflects current state
        set((state) => ({ ...state }));
      },
    }),
    {
      name: CART_STORAGE_KEY,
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
        items: state.items,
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
export const useCartItems = () =>
  useCartStore(useShallow((state) => state.items));

export const useCartItemCount = () =>
  useCartStore(useShallow((state) => state.getItemCount()));

export const useCartTotalItems = () =>
  useCartStore(useShallow((state) => state.getTotalItems()));

export const useCartSubtotal = () =>
  useCartStore(useShallow((state) => state.getSubtotal()));

export const useCartStoreHydrated = () =>
  useCartStore(useShallow((state) => state.hydrated));

export const useCartActions = () =>
  useCartStore(useShallow((state) => ({
    addItem: state.addItem,
    updateQuantity: state.updateQuantity,
    removeItem: state.removeItem,
    clearCart: state.clearCart,
    validateStock: state.validateStock,
  })));