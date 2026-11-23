"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useProductStore } from "@/lib/store/useProductStore";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { useOrderStore } from "@/lib/store/useOrderStore";
import { useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import { useSettingsStore } from "@/lib/store/useSettingsStore";
import { useCartStore } from "@/lib/store/useCartStore";
import { useSupplierStore } from "@/lib/store/useSupplierStore";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";

/**
 * RehydrationProvider - Manually triggers rehydration for all Zustand stores
 * that use `skipHydration: true` to avoid SSR mismatches.
 *
 * This ensures localStorage data is loaded on client-side initialization.
 */
export function RehydrationProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Trigger rehydration for all stores that use skipHydration: true
    // The persist middleware doesn't auto-rehydrate when skipHydration is true
    // Use type assertion to access persist property which only exists on persisted stores
    const stores = [
      useAuthStore,
      useProductStore,
      useInventoryStore,
      useOrderStore,
      useDeliveryStore,
      usePOSStore,
      useCustomerStore,
      useSettingsStore,
      useCartStore,
      useSupplierStore,
      useCashRegisterStore,
    ];

    stores.forEach((store) => {
      const persistedStore = store as typeof store & { persist?: { rehydrate: () => void } };
      if (persistedStore.persist && typeof persistedStore.persist.rehydrate === "function") {
        persistedStore.persist.rehydrate();
      }
    });
  }, []);

  return <>{children}</>;
}