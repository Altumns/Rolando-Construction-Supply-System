/**
 * Core entity type definitions for the RCS Prototype
 * All interfaces used across the application
 */

// Re-export role and permission types
import type { UserRole, Permission } from "@/lib/constants/roles";
export type { UserRole, Permission };

// Re-export status types
import type {
  AvailabilityStatus,
  StockStatus,
  ProductStatus,
  OnlineOrderStatus,
  POSOrderStatus,
  DeliveryStatus,
  DeliveryStopStatus,
  TruckStatus,
  PurchaseOrderStatus,
  SupplierPaymentStatus,
  ExpenseStatus,
  RefundStatus,
  PaymentMethod,
  NotificationCategory,
  NotificationPriority,
  UserStatus,
  BackupStatus,
  ActivityAction,
  ActivityEntityType,
} from "@/lib/constants/statuses";
export type {
  AvailabilityStatus,
  StockStatus,
  ProductStatus,
  OnlineOrderStatus,
  POSOrderStatus,
  DeliveryStatus,
  DeliveryStopStatus,
  TruckStatus,
  PurchaseOrderStatus,
  SupplierPaymentStatus,
  ExpenseStatus,
  RefundStatus,
  PaymentMethod,
  NotificationCategory,
  NotificationPriority,
  UserStatus,
  BackupStatus,
  ActivityAction,
  ActivityEntityType,
};

// ============================================
// Base Types
// ============================================

export interface BaseEntity {
  id: string;
  createdAt: string; // ISO date string
  updatedAt: string;
  createdBy?: string; // user id
  updatedBy?: string; // user id
}

// ============================================
// User & Authentication
// ============================================

export interface User extends BaseEntity {
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  permissions: Permission[];
  status: UserStatus;
  avatar?: string;
  lastLoginAt?: string;
  loginCount: number;
  passwordHash?: string; // simulated
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  sessionTimeout: number; // minutes
  failedLoginAttempts: number;
  lockedUntil?: string;
}

export interface SimulatedAuthState {
  currentUser: User | null;
  currentRole: UserRole | null;
  isAuthenticated: boolean;
}

// ============================================
// Product & Inventory
// ============================================

export interface ProductVariation {
  id: string;
  productId: string;
  name: string; // e.g., "40kg", "50kg", "1/2 inch"
  sku: string;
  price: number;
  cost?: number;
  stock: number;
  reservedStock: number;
  images: string[];
  isDefault: boolean;
  sortOrder: number;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isMain: boolean;
  sortOrder: number;
}

export interface Product extends BaseEntity {
  name: string;
  sku: string;
  description?: string;
  categoryId: string;
  categoryName?: string; // denormalized for display
  /** @deprecated Use categoryId instead. Kept for backward compatibility with UI components. */
  category?: string;
  basePrice: number;
  baseCost?: number;
  unitId: string;
  unitName?: string; // denormalized
  variations: ProductVariation[];
  images: ProductImage[];
  mainImage?: string; // convenience field
  status: ProductStatus;
  availability: AvailabilityStatus; // customer-facing
  lowStockThreshold: number;
  tags: string[];
  barcode?: string;
  supplierIds: string[]; // which suppliers provide this
  isFeatured: boolean;
  sortOrder: number;
  // Computed fields (not stored, calculated)
  totalStock?: number;
  totalReservedStock?: number;
  availableStock?: number;
  /** @deprecated Use status !== 'discontinued' instead. Kept for backward compatibility. */
  isActive?: boolean;
}

export interface Category extends BaseEntity {
  name: string;
  description?: string;
  icon?: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number; // computed
}

export interface UnitOfMeasurement {
  id: string;
  name: string;
  symbol: string;
  type: "count" | "length" | "weight" | "volume" | "area";
  conversionFactor?: number; // to base unit
  baseUnitId?: string;
}

export interface StockMovement extends BaseEntity {
  productId: string;
  productName: string; // denormalized
  variationId?: string;
  type: "in" | "out" | "adjustment" | "reservation" | "release" | "count" | "transfer";
  quantity: number; // positive for in, negative for out
  previousStock: number;
  newStock: number;
  previousReservedStock?: number;
  newReservedStock?: number;
  reason: string;
  referenceId?: string; // PO ID, Order ID, etc.
  referenceItemId?: string; // Specific item ID within the reference (e.g., stock-count item ID)
  referenceType?: "purchase-order" | "online-order" | "pos-order" | "adjustment" | "stock-count" | "transfer" | "return" | "damage" | "theft" | "correction";
  performedBy: string; // user id
  performedByName: string; // denormalized
  notes?: string;
}

export type AdjustmentJournalStatus = "pending" | "completed" | "failed" | "conflicted";

export interface StockAdjustmentJournal extends BaseEntity {
  adjustmentId: string; // stable idempotency key: ${sessionId}-${itemId}
  productId: string;
  variationId?: string;
  sessionId: string;
  itemId: string;
  previousStock: number;       // Stock at time of journal creation (expected for recovery)
  targetStock: number;         // Desired stock after adjustment
  status: AdjustmentJournalStatus;
  performedBy: string;
  performedByName: string;
  reason: string;
  notes?: string;
  error?: string;
  conflictDetails?: string;    // For conflicted status: describes the conflict
  recoveredAt?: string;        // When recovery was attempted
  recoveryAttempts?: number;   // Number of recovery attempts
}

export interface StockCountSession extends BaseEntity {
  name: string;
  status: "draft" | "in-progress" | "completed" | "cancelled";
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  assignedTo: string[]; // user ids
  items: StockCountItem[];
  totalItems: number;
  countedItems: number;
  discrepancies: number;
  adjustmentsApplied: boolean;
  notes?: string;
}

export interface StockCountItem {
  id: string;
  productId: string;
  productName: string;
  variationId?: string;
  variationName?: string;
  systemStock: number;
  systemReservedStock: number;
  countedStock: number;
  discrepancy: number;
  status: "pending" | "counted" | "discrepancy" | "adjusted";
  countedBy?: string;
  countedAt?: string;
  notes?: string;
  adjustmentStatus?: "pending" | "applied" | "failed";
  adjustmentError?: string;
  adjustmentId?: string; // Stable idempotency key for this adjustment (sessionId-itemId)
}

export interface LowStockAlert {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  threshold: number;
  severity: "warning" | "critical";
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

// ============================================
// Supplier & Purchase Orders
// ============================================

export interface SupplierContact {
  name: string;
  role: string;
  phone: string;
  email: string;
  isPrimary: boolean;
}

export interface Supplier extends BaseEntity {
  name: string;
  code: string;
  description?: string;
  address: string;
  city: string;
  province: string;
  postalCode?: string;
  contacts: SupplierContact[];
  paymentTerms: string; // e.g., "Net 30", "COD"
  taxId?: string;
  status: "active" | "inactive";
  rating?: number; // 1-5
  notes?: string;
  // Computed
  totalPurchases?: number;
  totalPayable?: number;
  productCount?: number;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  productName: string;
  variationId?: string;
  variationName?: string;
  sku: string;
  quantity: number;
  receivedQuantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface PurchaseOrder extends BaseEntity {
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: SupplierPaymentStatus;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
  deliveryAddress: string;
  notes?: string;
  approvedBy?: string;
  approvedAt?: string;
  // Partial delivery tracking
  partialDeliveries: PartialDelivery[];
}

export interface PartialDelivery {
  id: string;
  deliveryDate: string;
  receivedBy: string;
  items: {
    productId: string;
    quantity: number;
  }[];
  notes?: string;
  photos?: string[]; // IndexedDB keys
}

export interface SupplierPayment extends BaseEntity {
  supplierId: string;
  supplierName: string;
  purchaseOrderId?: string;
  poNumber?: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber?: string;
  paymentDate: string;
  notes?: string;
  recordedBy: string;
  recordedByName: string;
}

// ============================================
// POS & Sales
// ============================================

export interface POSOrderItem {
  id: string;
  productId: string;
  productName: string;
  variationId?: string;
  variationName?: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountType?: "percentage" | "fixed";
  discountValue: number;
  discountAmount: number;
  lineTotal: number;
  notes?: string;
}

export interface POSPayment {
  id: string;
  method: PaymentMethod;
  amount: number;
  referenceNumber?: string;
  notes?: string;
}

export interface POSOrder extends BaseEntity {
  orderNumber: string;
  registerId: string;
  registerName: string;
  cashierId: string;
  cashierName: string;
  customerId?: string;
  customerName?: string;
  items: POSOrderItem[];
  status: POSOrderStatus;
  subtotal: number;
  discountAmount: number;
  discountType?: "percentage" | "fixed";
  discountValue: number;
  taxAmount: number;
  totalAmount: number;
  payments: POSPayment[];
  paidAmount: number;
  changeAmount: number;
  isOffline: boolean;
  syncedAt?: string;
  idempotencyKey: string;
  // POS settings at time of order (for receipt generation)
  posSettings?: {
    businessName: string;
    businessAddress: string;
    businessPhone: string;
    taxRate: number;
    footerMessage: string;
    showLogo: boolean;
    showVatBreakdown: boolean;
  };
  // Offline queue fields
  conflictResolved?: boolean;
  conflictResolution?: "force" | "void" | "adjust";
  originalServerStock?: Record<string, number>;
}

export interface CashRegister extends BaseEntity {
  registerNumber: string;
  name: string;
  location?: string;
  isActive: boolean;
  openingCash: number;
  currentCash: number;
  expectedCash: number;
  cashAdditions: CashTransaction[];
  cashWithdrawals: CashTransaction[];
  sales: POSOrder[];
  closingCash?: number;
  discrepancy?: number;
  openedAt?: string;
  openedBy?: string;
  closedAt?: string;
  closedBy?: string;
}

export interface CashTransaction extends BaseEntity {
  registerId: string;
  type: "addition" | "withdrawal" | "sale" | "refund";
  amount: number;
  description: string;
  referenceId?: string; // order id, expense id
  referenceType?: "pos-order" | "expense" | "manual";
  performedBy: string;
  performedByName: string;
}

export interface SalesSummary {
  // Core three-figure breakdown (always consistent)
  totalSalesValue: number;           // Sum of order.totalAmount for completed non-offline orders
  actualPaymentsCollected: number;   // Sum of payment.amount for completed non-offline orders
  outstandingBalance: number;        // totalSalesValue - actualPaymentsCollected (for partial payments)

  // Legacy/derived fields (for backward compatibility)
  totalSales: number;                // ALIAS for totalSalesValue (deprecated name)
  inStoreSales: number;              // Same as totalSalesValue (POS only in Phase 5)
  onlineSales: number;               // 0 in Phase 5 (Phase 6 ready)
  transactionCount: number;          // Count of completed non-offline orders
  averageTransaction: number;        // totalSalesValue / transactionCount
  paymentMethodBreakdown: Record<PaymentMethod, number>; // Actual payment.amount per method
  topProducts: { productId: string; name: string; quantity: number; revenue: number }[];
  refundAmount: number;              // Phase 8: sum of refund amounts
  refundCount: number;               // Phase 8: count of refunds
}

// ============================================
// Customer & Online Orders
// ============================================

export interface CustomerAddress {
  id: string;
  label: string; // "Home", "Office", "Site"
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  province: string;
  postalCode?: string;
  landmark?: string;
  coordinates?: { lat: number; lng: number };
  isDefault: boolean;
  deliveryInstructions?: string;
}

export interface Customer extends BaseEntity {
  name: string;
  email: string;
  phone: string;
  addresses: CustomerAddress[];
  status: "active" | "inactive";
  creditLimit: number;
  creditUsed: number;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: string;
  preferredPaymentMethod?: PaymentMethod;
  notificationPreferences: {
    email: boolean;
    sms: boolean;
    push: boolean;
    orderUpdates: boolean;
    promotions: boolean;
  };
  isGuest: boolean;
  guestToken?: string; // for guest tracking
}

export interface OnlineOrderItem {
  id: string;
  productId: string;
  productName: string;
  variationId?: string;
  variationName?: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  reservedQuantity: number; // how much was reserved from stock
  deliveredQuantity: number;
  notes?: string;
}

export interface OnlineOrder extends BaseEntity {
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: OnlineOrderStatus;
  items: OnlineOrderItem[];
  subtotal: number;
  discountAmount: number;
  discountType?: "percentage" | "fixed";
  discountValue: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: "pending" | "paid" | "partial" | "failed" | "refunded";
  // Addresses
  shippingAddress: CustomerAddress;
  billingAddress?: CustomerAddress;
  // Delivery
  deliveryId?: string;
  deliveryDate?: string;
  deliveryTimeSlot?: string;
  driverName?: string;
  driverPhone?: string;
  truckPlateNumber?: string;
  // Approval workflow
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  adjustedBy?: string;
  adjustedAt?: string;
  // Expiration
  expiresAt?: string;
  // Cancellation
  cancelledBy?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  // Guest tracking
  guestToken?: string;
  trackingUrl?: string;
  // Status history for tracking
  statusHistory?: Array<{ status: string; timestamp: string; note?: string }>;
}

export interface RefundRequest extends BaseEntity {
  orderId: string;
  orderNumber: string;
  orderType: "pos" | "online";
  customerId: string;
  customerName: string;
  requestedBy: string; // user id (assistant)
  requestedByName: string;
  reason: string;
  amount: number;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    amount: number;
  }[];
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  processedAt?: string;
}

export interface CancellationRequest extends BaseEntity {
  orderId: string;
  orderNumber: string;
  orderType: "online";
  customerId: string;
  customerName: string;
  requestedBy: string; // user id (assistant or customer)
  requestedByName: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
}

// ============================================
// Delivery & Truck Management
// ============================================

export interface Truck extends BaseEntity {
  plateNumber: string;
  name: string;
  model?: string;
  capacity: number; // kg or volume
  driverId?: string;
  driverName?: string;
  status: TruckStatus;
  gpsDeviceId?: string;
  lastMaintenanceAt?: string;
  nextMaintenanceAt?: string;
  insuranceExpiry?: string;
  registrationExpiry?: string;
  isActive: boolean;
  notes?: string;
  // GPS simulation
  currentLocation?: { lat: number; lng: number };
  lastGpsUpdate?: string;
}

export interface Driver extends BaseEntity {
  name: string;
  phone: string;
  email?: string;
  licenseNumber: string;
  licenseExpiry: string;
  address: string;
  assignedTruckId?: string;
  assignedTruckPlate?: string;
  status: "active" | "inactive" | "on-delivery" | "on-break";
  hireDate: string;
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };
  // GPS simulation
  isGpsActive: boolean;
  currentLocation?: { lat: number; lng: number };
  lastGpsUpdate?: string;
}

export interface DeliveryStop {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  address: CustomerAddress;
  sequence: number;
  status: DeliveryStopStatus;
  statusHistory: {
    status: DeliveryStopStatus;
    timestamp: string;
    updatedBy: string;
  }[];
  estimatedArrival?: string;
  actualArrival?: string;
  actualDeparture?: string;
  proofOfDelivery?: {
    photoKey: string; // IndexedDB key
    capturedAt: string;
    capturedBy: string;
    latitude?: number;
    longitude?: number;
  };
  failureReason?: string;
  failureNotes?: string;
  instructions?: string;
  distanceFromPrevious?: number; // km
  estimatedTravelTime?: number; // minutes
  // For GPS simulation
  latitude?: number;
  longitude?: number;
}

export interface RouteStop {
  id: string;
  address: string; // Simple address string for route planning
  latitude?: number;
  longitude?: number;
  sequence: number;
  estimatedArrival?: string;
  estimatedTravelTime?: number; // minutes from previous stop
  distanceFromPrevious?: number; // km from previous stop
}

export interface DeliveryRoute extends BaseEntity {
  id: string;
  name: string;
  description?: string;
  stops: RouteStop[];
  totalDistance: number; // km
  estimatedDuration: number; // minutes
  polyline?: string; // encoded polyline for map
  isSimulated: boolean;
}

export interface Delivery extends BaseEntity {
  deliveryNumber: string;
  orderId: string; // single order for simplicity in prototype
  orderType: "online" | "pos";
  truckId: string;
  truckPlateNumber?: string;
  driverId: string;
  driverName?: string;
  status: DeliveryStatus;
  scheduledAt: string; // ISO date string for scheduled start
  stops: DeliveryStop[];
  route?: DeliveryRoute;
  totalDistance: number;
  estimatedDuration: number;
  actualDistance?: number;
  actualDuration?: number;
  startedAt?: string;
  completedAt?: string;
  deliveryFee: number;
  proofPhotos?: string[]; // IndexedDB keys
  notes?: string;
  // GPS simulation
  isGpsActive: boolean;
  currentLocation?: { lat: number; lng: number };
  lastGpsUpdate?: string;
  gpsHistory: GPSPoint[];
}

export interface GPSPoint {
  lat: number;
  lng: number;
  timestamp: string;
  speed?: number; // km/h
  heading?: number; // degrees
  accuracy?: number; // meters
  isSimulated: boolean;
}

// ============================================
// Financial
// ============================================

export interface Expense extends BaseEntity {
  name: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  description?: string;
  receiptKeys: string[]; // IndexedDB keys
  status: ExpenseStatus;
  isRecurring: boolean;
  recurringConfig?: {
    frequency: "daily" | "weekly" | "monthly" | "quarterly" | "yearly";
    dayOfMonth?: number;
    dayOfWeek?: number;
    endDate?: string;
  };
  submittedBy: string;
  submittedByName: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  paidAt?: string;
  paidBy?: string;
  paidByName?: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
}

export type ExpenseCategory =
  | "rent"
  | "utilities"
  | "salaries"
  | "fuel"
  | "maintenance"
  | "insurance"
  | "taxes"
  | "marketing"
  | "office-supplies"
  | "delivery"
  | "communication"
  | "professional-fees"
  | "miscellaneous";

export interface CashFlowEntry extends BaseEntity {
  date: string;
  type: "income" | "expense";
  category: string;
  subcategory?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceId?: string; // order id, expense id, etc.
  referenceType?: "pos-order" | "online-order" | "expense" | "supplier-payment" | "customer-payment" | "other";
  description: string;
  runningBalance: number;
}

export interface CashFlowSummary {
  period: { start: string; end: string };
  totalIncome: number;
  totalExpense: number;
  netCashFlow: number;
  openingBalance: number;
  closingBalance: number;
  incomeByCategory: Record<string, number>;
  expenseByCategory: Record<string, number>;
  incomeByMethod: Record<PaymentMethod, number>;
  dailyBreakdown: { date: string; income: number; expense: number; balance: number }[];
}

// ============================================
// Notifications
// ============================================

export interface Notification extends BaseEntity {
  userId: string; // recipient
  title: string;
  message: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  isRead: boolean;
  readAt?: string;
  actionUrl?: string;
  actionLabel?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  metadata?: Record<string, unknown>;
  expiresAt?: string;
}

export interface NotificationPreferences {
  userId: string;
  categories: Record<NotificationCategory, boolean>;
  priorities: Record<NotificationPriority, boolean>;
  channels: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  quietHours?: { start: string; end: string };
}

// ============================================
// Activity Logs
// ============================================

export interface ActivityLog extends BaseEntity {
  userId: string;
  userName: string;
  userRole: UserRole;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  entityName: string;
  description: string;
  beforeValues?: Record<string, unknown>;
  afterValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  severity: "info" | "warning" | "critical";
}

// ============================================
// Settings & Configuration
// ============================================

export interface BusinessInfo {
  name: string;
  tagline?: string;
  logo?: string; // URL or base64
  address: string;
  city: string;
  province: string;
  postalCode?: string;
  phone: string;
  email: string;
  website?: string;
  taxId: string;
  registrationNumber?: string;
}

export interface BusinessHours {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
  holidays: Holiday[];
  specialSchedules: SpecialSchedule[];
}

export interface DaySchedule {
  isOpen: boolean;
  openTime: string; // "08:00"
  closeTime: string; // "17:00"
  breakStart?: string;
  breakEnd?: string;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  isRecurring: boolean;
  isClosed: boolean;
}

export interface SpecialSchedule {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  schedule: Partial<Record<keyof BusinessHours, DaySchedule>>;
}

export interface DeliveryConfig {
  feePerKm: number;
  baseFee: number;
  freeDeliveryThreshold?: number;
  maxDeliveryDistance: number;
  timeSlots: string[];
  sameDayCutoff: string; // "12:00"
  nextDayCutoff: string; // "17:00"
}

export interface POSSettings {
  defaultDiscountLimit: number; // percentage
  maxDiscountLimit: number; // percentage
  requireCustomerForSale: boolean;
  allowSplitPayments: boolean;
  autoPrintReceipt: boolean;
  receiptFooterText: string;
}

export interface OrderSettings {
  pendingOrderExpirationHours: number;
  autoCancelExpiredOrders: boolean;
  requireApprovalForAllOrders: boolean;
  allowGuestCheckout: boolean;
  maxOrderItems: number;
  minOrderAmount: number;
}

export interface InventorySettings {
  defaultLowStockThreshold: number;
  allowNegativeStock: boolean;
  trackReservedStock: boolean;
  stockCountReminderDays: number;
  autoReserveOnOnlineOrder: boolean;
}

export interface SecuritySettings {
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSpecialChars: boolean;
  sessionTimeoutMinutes: number;
  maxLoginAttempts: number;
  lockoutDurationMinutes: number;
  twoFactorRequiredForOwner: boolean;
}

export interface SystemSettings extends BaseEntity {
  businessInfo: BusinessInfo;
  businessHours: BusinessHours;
  deliveryConfig: DeliveryConfig;
  posSettings: POSSettings;
  orderSettings: OrderSettings;
  inventorySettings: InventorySettings;
  securitySettings: SecuritySettings;
  paymentMethods: PaymentMethod[]; // enabled methods
  taxRate: number; // percentage
  currency: "PHP";
  language: "en" | "ph";
}

// ============================================
// Backup & Restore
// ============================================

export interface BackupRecord extends BaseEntity {
  fileName: string;
  fileSize: number; // bytes
  status: BackupStatus;
  type: "automatic" | "manual";
  tables: string[]; // which stores were backed up
  recordCounts: Record<string, number>;
  downloadedAt?: string;
  downloadedBy?: string;
  restoreHistory: RestoreRecord[];
}

export interface RestoreRecord extends BaseEntity {
  backupId: string;
  backupFileName: string;
  status: "success" | "failed" | "partial";
  restoredTables: string[];
  recordCounts: Record<string, number>;
  errors: string[];
  performedBy: string;
  performedByName: string;
}

// ============================================
// Reports
// ============================================

export interface ReportFilter {
  dateRange: { start: string; end: string };
  reportType: string;
  categories?: string[];
  paymentMethods?: PaymentMethod[];
  statuses?: string[];
  groupBy?: "day" | "week" | "month" | "category" | "product" | "customer" | "supplier" | "driver" | "truck";
  includeOnline: boolean;
  includeInStore: boolean;
}

export interface ReportData {
  reportType: string;
  generatedAt: string;
  generatedBy: string;
  filter: ReportFilter;
  summary: Record<string, number>;
  headers: string[];
  rows: (string | number)[][];
  charts?: ChartData[];
}

export interface ChartData {
  type: "line" | "bar" | "pie" | "doughnut" | "area";
  title: string;
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string | string[];
  }[];
}

// ============================================
// Website Customization
// ============================================

export interface HomepageBanner {
  id: string;
  title: string;
  subtitle?: string;
  image: string; // URL or base64
  linkUrl?: string;
  linkText?: string;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  sortOrder: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: "info" | "warning" | "success" | "promo";
  displayLocation: "top-bar" | "homepage-section" | "both";
  status: "draft" | "published" | "archived";
  publishDate?: string;
  expiryDate?: string;
  createdBy: string;
  createdByName: string;
}

export interface FeaturedProduct {
  id: string;
  productId: string;
  selectionType: "manual" | "popular" | "recent";
  sortOrder: number;
  startDate?: string;
  endDate?: string;
}

// ============================================
// Prototype / Simulated Types
// ============================================

export interface SimulatedFeature {
  id: string;
  name: string;
  description: string;
  realBackendNeeded: boolean;
  backendServices: string[];
  implementedInPrototype: boolean;
  limitations: string[];
}

export interface OfflinePOSQueueItem {
  id: string;
  order: POSOrder;
  queuedAt: string;
  retryCount: number;
  lastAttemptAt?: string;
  status: "pending" | "syncing" | "synced" | "conflict" | "failed";
  conflictData?: {
    serverStock: Record<string, number>;
    offlineQuantities: Record<string, number>;
  };
}

// ============================================
// API Response Types (for future backend parity)
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================
// Form Types (for React Hook Form + Zod)
// ============================================

export interface ProductFormData {
  name: string;
  sku: string;
  description?: string;
  categoryId: string;
  basePrice: number;
  baseCost?: number;
  unitId: string;
  lowStockThreshold: number;
  status: ProductStatus;
  tags: string[];
  isFeatured: boolean;
  variations: Omit<ProductVariation, "id">[];
  images: File[];
}

export interface CategoryFormData {
  name: string;
  description?: string;
  icon?: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SupplierFormData {
  name: string;
  code: string;
  description?: string;
  address: string;
  city: string;
  province: string;
  postalCode?: string;
  contacts: Omit<SupplierContact, "id">[];
  paymentTerms: string;
  taxId?: string;
  status: "active" | "inactive";
  notes?: string;
}

export interface PurchaseOrderFormData {
  supplierId: string;
  expectedDeliveryDate?: string;
  deliveryAddress: string;
  notes?: string;
  items: Omit<PurchaseOrderItem, "id" | "receivedQuantity" | "totalPrice">[];
}

export interface POSOrderFormData {
  registerId: string;
  customerId?: string;
  items: Omit<POSOrderItem, "id" | "lineTotal" | "discountAmount">[];
  discountType?: "percentage" | "fixed";
  discountValue: number;
  payments: Omit<POSPayment, "id">[];
}

export interface OnlineOrderFormData {
  customerId?: string; // optional for guest
  guestEmail?: string;
  guestPhone?: string;
  shippingAddress: CustomerAddress;
  billingAddress?: CustomerAddress;
  paymentMethod: PaymentMethod;
  items: Omit<OnlineOrderItem, "id" | "reservedQuantity" | "deliveredQuantity" | "lineTotal">[];
  deliveryDate?: string;
  deliveryTimeSlot?: string;
  notes?: string;
}

export interface DeliveryFormData {
  orderIds: string[];
  truckId: string;
  driverId: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  notes?: string;
}

export interface ExpenseFormData {
  name: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  description?: string;
  isRecurring: boolean;
  recurringConfig?: Expense["recurringConfig"];
  receipts: File[];
}

export interface CustomerFormData {
  name: string;
  email: string;
  phone: string;
  addresses: Omit<CustomerAddress, "id">[];
  creditLimit: number;
  notificationPreferences: Customer["notificationPreferences"];
}

export interface UserFormData {
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  permissions: Permission[];
  password?: string;
  confirmPassword?: string;
  status: UserStatus;
  twoFactorEnabled: boolean;
  sessionTimeout?: number;
}

export interface TruckFormData {
  plateNumber: string;
  name: string;
  model?: string;
  capacity: number;
  driverId?: string;
  status: TruckStatus;
  insuranceExpiry?: string;
  registrationExpiry?: string;
  notes?: string;
}

export interface DriverFormData {
  name: string;
  phone: string;
  email?: string;
  licenseNumber: string;
  licenseExpiry: string;
  address: string;
  assignedTruckId?: string;
  status: "active" | "inactive";
  hireDate: string;
  emergencyContact?: Driver["emergencyContact"];
}