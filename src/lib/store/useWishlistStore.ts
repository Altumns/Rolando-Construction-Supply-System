"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { generateId } from "@/lib/utils";

export interface WishlistItem {
  id: string;
  productId: string;
  addedAt: string;
}

interface WishlistState {
  // State
  items: WishlistItem[];
  hydrated: boolean;

  // Actions
  addItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  toggleItem: (productId: string) => boolean; // returns true if added, false if removed
  clearWishlist: () => void;
  isInWishlist: (productId: string) => boolean;
  getItemCount: () => number;
  getItems: () => WishlistItem[];
}

const WISHLIST_STORAGE_KEY = "rcs-wishlist-storage";

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      // Initial state
      items: [],
      hydrated: false,

      // Add item to wishlist
      addItem: (productId) => {
        const { items } = get();
        if (items.some((item) => item.productId === productId)) return;

        const now = new Date().toISOString();
        const newItem: WishlistItem = {
          id: generateId("wish"),
          productId,
          addedAt: now,
        };
        set((state) => ({ items: [...state.items, newItem] }));
      },

      // Remove item from wishlist
      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        }));
      },

      // Toggle item (add if not present, remove if present)
      toggleItem: (productId) => {
        const { items } = get();
        const exists = items.some((item) => item.productId === productId);

        if (exists) {
          get().removeItem(productId);
          return false; // removed
        } else {
          get().addItem(productId);
          return true; // added
        }
      },

      // Clear entire wishlist
      clearWishlist: () => {
        set({ items: [] });
      },

      // Check if product is in wishlist
      isInWishlist: (productId) => {
        return get().items.some((item) => item.productId === productId);
      },

      // Get total item count
      getItemCount: () => {
        return get().items.length;
      },

      // Get all items
      getItems: () => {
        return get().items;
      },
    }),
    {
      name: WISHLIST_STORAGE_KEY,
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
export const useWishlistItems = () =>
  useWishlistStore(useShallow((state) => state.items));

export const useWishlistItemCount = () =>
  useWishlistStore(useShallow((state) => state.getItemCount()));

export const useWishlistStoreHydrated = () =>
  useWishlistStore(useShallow((state) => state.hydrated));

export const useWishlistActions = () =>
  useWishlistStore(useShallow((state) => ({
    addItem: state.addItem,
    removeItem: state.removeItem,
    toggleItem: state.toggleItem,
    clearWishlist: state.clearWishlist,
    isInWishlist: state.isInWishlist,
  })));