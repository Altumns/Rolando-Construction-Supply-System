import { PaymentMethod } from "./statuses";

export interface PaymentMethodConfig {
  id: PaymentMethod;
  label: string;
  icon: string;
  description: string;
  requiresReference: boolean;
  enabledForPOS: boolean;
  enabledForOnline: boolean;
  enabledForSupplier: boolean;
  sortOrder: number;
}

export const PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: "cash",
    label: "Cash",
    icon: "💵",
    description: "Physical cash payment",
    requiresReference: false,
    enabledForPOS: true,
    enabledForOnline: false,
    enabledForSupplier: true,
    sortOrder: 1,
  },
  {
    id: "gcash",
    label: "GCash",
    icon: "📱",
    description: "GCash mobile wallet",
    requiresReference: true,
    enabledForPOS: true,
    enabledForOnline: true,
    enabledForSupplier: true,
    sortOrder: 2,
  },
  {
    id: "maya",
    label: "Maya",
    icon: "💜",
    description: "Maya mobile wallet",
    requiresReference: true,
    enabledForPOS: true,
    enabledForOnline: true,
    enabledForSupplier: true,
    sortOrder: 3,
  },
  {
    id: "bank-transfer",
    label: "Bank Transfer",
    icon: "🏦",
    description: "Bank deposit/transfer",
    requiresReference: true,
    enabledForPOS: true,
    enabledForOnline: true,
    enabledForSupplier: true,
    sortOrder: 4,
  },
  {
    id: "cod",
    label: "Cash on Delivery",
    icon: "🚚💵",
    description: "Pay when delivery arrives",
    requiresReference: false,
    enabledForPOS: false,
    enabledForOnline: true,
    enabledForSupplier: false,
    sortOrder: 5,
  },
  {
    id: "cop",
    label: "Cash on Pickup",
    icon: "🏪💵",
    description: "Pay when picking up at store",
    requiresReference: false,
    enabledForPOS: false,
    enabledForOnline: true,
    enabledForSupplier: false,
    sortOrder: 6,
  },
  {
    id: "card",
    label: "Card",
    icon: "💳",
    description: "Credit/Debit card (simulated)",
    requiresReference: true,
    enabledForPOS: true,
    enabledForOnline: true,
    enabledForSupplier: true,
    sortOrder: 7,
  },
  {
    id: "check",
    label: "Check",
    icon: "📝",
    description: "Post-dated or manager's check",
    requiresReference: true,
    enabledForPOS: true,
    enabledForOnline: false,
    enabledForSupplier: true,
    sortOrder: 8,
  },
  {
    id: "other",
    label: "Other",
    icon: "⋯",
    description: "Other payment method",
    requiresReference: true,
    enabledForPOS: true,
    enabledForOnline: true,
    enabledForSupplier: true,
    sortOrder: 9,
  },
];

export const POS_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.enabledForPOS);
export const ONLINE_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.enabledForOnline);
export const SUPPLIER_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.enabledForSupplier);

export function getPaymentMethod(id: PaymentMethod): PaymentMethodConfig | undefined {
  return PAYMENT_METHODS.find((m) => m.id === id);
}

export function getPaymentMethodLabel(id: PaymentMethod): string {
  return getPaymentMethod(id)?.label ?? id;
}

export const SPLIT_PAYMENT_MAX_METHODS = 3;