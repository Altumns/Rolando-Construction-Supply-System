"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { DeliveryConfig, POSSettings, OrderSettings, InventorySettings, SecuritySettings, BusinessInfo, BusinessHours } from "@/types/entities";

// Default configurations
const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  feePerKm: 10,
  baseFee: 250,
  freeDeliveryThreshold: 5000,
  maxDeliveryDistance: 50,
  timeSlots: ["morning", "afternoon", "anytime"],
  sameDayCutoff: "12:00",
  nextDayCutoff: "17:00",
};

const DEFAULT_POS_SETTINGS: POSSettings = {
  defaultDiscountLimit: 10,
  maxDiscountLimit: 20,
  requireCustomerForSale: false,
  allowSplitPayments: true,
  autoPrintReceipt: false,
  receiptFooterText: "Thank you for shopping at RCS!",
};

const DEFAULT_ORDER_SETTINGS: OrderSettings = {
  pendingOrderExpirationHours: 24,
  autoCancelExpiredOrders: true,
  requireApprovalForAllOrders: true,
  allowGuestCheckout: true,
  maxOrderItems: 50,
  minOrderAmount: 0,
};

const DEFAULT_INVENTORY_SETTINGS: InventorySettings = {
  defaultLowStockThreshold: 10,
  allowNegativeStock: false,
  trackReservedStock: true,
  stockCountReminderDays: 30,
  autoReserveOnOnlineOrder: true,
};

const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  passwordMinLength: 8,
  passwordRequireUppercase: true,
  passwordRequireLowercase: true,
  passwordRequireNumbers: true,
  passwordRequireSpecialChars: false,
  sessionTimeoutMinutes: 30,
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 15,
  twoFactorRequiredForOwner: false,
};

const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  name: "Rolando Construction Supply",
  tagline: "Your trusted partner in construction materials",
  address: "123 Rizal Avenue",
  city: "Manila",
  province: "Metro Manila",
  postalCode: "1000",
  phone: "+63 2 8123 4567",
  email: "info@rcs.com.ph",
  taxId: "123-456-789-000",
  registrationNumber: "SEC-2024-001234",
};

const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  monday: { isOpen: true, openTime: "08:00", closeTime: "17:00" },
  tuesday: { isOpen: true, openTime: "08:00", closeTime: "17:00" },
  wednesday: { isOpen: true, openTime: "08:00", closeTime: "17:00" },
  thursday: { isOpen: true, openTime: "08:00", closeTime: "17:00" },
  friday: { isOpen: true, openTime: "08:00", closeTime: "17:00" },
  saturday: { isOpen: true, openTime: "08:00", closeTime: "12:00" },
  sunday: { isOpen: false, openTime: "08:00", closeTime: "17:00" },
  holidays: [],
  specialSchedules: [],
};

interface SettingsState {
  // State
  deliveryConfig: DeliveryConfig;
  posSettings: POSSettings;
  orderSettings: OrderSettings;
  inventorySettings: InventorySettings;
  securitySettings: SecuritySettings;
  businessInfo: BusinessInfo;
  businessHours: BusinessHours;
  taxRate: number;
  currency: "PHP";
  language: "en" | "ph";
  hydrated: boolean;

  // Actions
  updateDeliveryConfig: (config: Partial<DeliveryConfig>) => void;
  updatePOSSettings: (settings: Partial<POSSettings>) => void;
  updateOrderSettings: (settings: Partial<OrderSettings>) => void;
  updateInventorySettings: (settings: Partial<InventorySettings>) => void;
  updateSecuritySettings: (settings: Partial<SecuritySettings>) => void;
  updateBusinessInfo: (info: Partial<BusinessInfo>) => void;
  updateBusinessHours: (hours: Partial<BusinessHours>) => void;
  setTaxRate: (rate: number) => void;
  setLanguage: (lang: "en" | "ph") => void;
}

const SETTINGS_STORAGE_KEY = "rcs-settings-storage";

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      // Initial state
      deliveryConfig: DEFAULT_DELIVERY_CONFIG,
      posSettings: DEFAULT_POS_SETTINGS,
      orderSettings: DEFAULT_ORDER_SETTINGS,
      inventorySettings: DEFAULT_INVENTORY_SETTINGS,
      securitySettings: DEFAULT_SECURITY_SETTINGS,
      businessInfo: DEFAULT_BUSINESS_INFO,
      businessHours: DEFAULT_BUSINESS_HOURS,
      taxRate: 0.12,
      currency: "PHP",
      language: "en",
      hydrated: false,

      // Actions
      updateDeliveryConfig: (config) =>
        set((state) => ({
          deliveryConfig: { ...state.deliveryConfig, ...config },
        })),

      updatePOSSettings: (settings) =>
        set((state) => ({
          posSettings: { ...state.posSettings, ...settings },
        })),

      updateOrderSettings: (settings) =>
        set((state) => ({
          orderSettings: { ...state.orderSettings, ...settings },
        })),

      updateInventorySettings: (settings) =>
        set((state) => ({
          inventorySettings: { ...state.inventorySettings, ...settings },
        })),

      updateSecuritySettings: (settings) =>
        set((state) => ({
          securitySettings: { ...state.securitySettings, ...settings },
        })),

      updateBusinessInfo: (info) =>
        set((state) => ({
          businessInfo: { ...state.businessInfo, ...info },
        })),

      updateBusinessHours: (hours) =>
        set((state) => ({
          businessHours: { ...state.businessHours, ...hours },
        })),

      setTaxRate: (rate) => set({ taxRate: rate }),
      setLanguage: (lang) => set({ language: lang }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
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
        deliveryConfig: state.deliveryConfig,
        posSettings: state.posSettings,
        orderSettings: state.orderSettings,
        inventorySettings: state.inventorySettings,
        securitySettings: state.securitySettings,
        businessInfo: state.businessInfo,
        businessHours: state.businessHours,
        taxRate: state.taxRate,
        currency: state.currency,
        language: state.language,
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
export const useDeliveryConfig = () =>
  useSettingsStore(useShallow((state) => state.deliveryConfig));

export const usePOSSettings = () =>
  useSettingsStore(useShallow((state) => state.posSettings));

export const useOrderSettings = () =>
  useSettingsStore(useShallow((state) => state.orderSettings));

export const useInventorySettings = () =>
  useSettingsStore(useShallow((state) => state.inventorySettings));

export const useSecuritySettings = () =>
  useSettingsStore(useShallow((state) => state.securitySettings));

export const useBusinessInfo = () =>
  useSettingsStore(useShallow((state) => state.businessInfo));

export const useBusinessHours = () =>
  useSettingsStore(useShallow((state) => state.businessHours));

export const useTaxRate = () =>
  useSettingsStore(useShallow((state) => state.taxRate));

export const useSettingsStoreHydrated = () =>
  useSettingsStore(useShallow((state) => state.hydrated));

export const useSettingsActions = () =>
  useSettingsStore(useShallow((state) => ({
    updateDeliveryConfig: state.updateDeliveryConfig,
    updatePOSSettings: state.updatePOSSettings,
    updateOrderSettings: state.updateOrderSettings,
    updateInventorySettings: state.updateInventorySettings,
    updateSecuritySettings: state.updateSecuritySettings,
    updateBusinessInfo: state.updateBusinessInfo,
    updateBusinessHours: state.updateBusinessHours,
    setTaxRate: state.setTaxRate,
    setLanguage: state.setLanguage,
  })));