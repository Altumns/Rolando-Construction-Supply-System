/**
 * All status enums used throughout the application
 * Centralized for consistency
 */

// Product availability (customer-facing)
export type AvailabilityStatus = "in-stock" | "out-of-stock";

// Internal inventory status
export type StockStatus = "in-stock" | "low-stock" | "out-of-stock" | "reserved";

// Product status
export type ProductStatus = "active" | "inactive" | "discontinued";

// Order statuses (online orders)
export type OnlineOrderStatus =
  | "pending"           // Customer submitted, awaiting owner approval
  | "approved"          // Owner approved, inventory reserved
  | "preparing"         // Assistant preparing order
  | "ready"             // Ready for pickup/delivery
  | "assigned"          // Delivery assigned to driver/truck
  | "on-delivery"       // Driver started delivery
  | "delivered"         // Completed delivery
  | "completed"         // Fully completed
  | "cancelled"         // Cancelled by customer or owner
  | "rejected"          // Owner rejected
  | "expired";          // Auto-expired after pending period

// POS order statuses (in-store)
export type POSOrderStatus = "completed" | "refunded" | "voided" | "pending-sync";

// Delivery statuses
export type DeliveryStatus =
  | "pending"         // Created, awaiting preparation
  | "preparing"       // Order being prepared
  | "ready"           // Ready for pickup/delivery
  | "assigned"        // Truck + driver assigned
  | "on-delivery"     // Driver started delivery
  | "delivered"       // Successfully delivered
  | "failed"          // Delivery failed
  | "cancelled";      // Cancelled

// Delivery stop statuses (for multi-stop)
export type DeliveryStopStatus =
  | "pending"         // Not yet reached
  | "arrived"         // Driver at location
  | "delivered"       // Completed with proof
  | "failed"          // Failed at this stop
  | "skipped";        // Skipped

// Truck statuses
export type TruckStatus = "available" | "on-delivery" | "maintenance";

// Purchase Order statuses
export type PurchaseOrderStatus =
  | "draft"
  | "sent"
  | "partially-received"
  | "received"
  | "cancelled";

// Supplier payment statuses
export type SupplierPaymentStatus = "paid" | "unpaid" | "partially-paid";

// Expense statuses
export type ExpenseStatus = "draft" | "submitted" | "approved" | "rejected" | "paid";

// Refund statuses
export type RefundStatus = "pending" | "approved" | "rejected";

// Payment methods
export type PaymentMethod =
  | "cash"
  | "gcash"
  | "maya"
  | "bank-transfer"
  | "cod"           // Cash on Delivery
  | "cop"           // Cash on Pickup
  | "card"
  | "check"
  | "other";

// Discount types
export type DiscountType = "percentage" | "fixed" | "promotion";

// Notification categories
export type NotificationCategory =
  | "orders"
  | "inventory"
  | "deliveries"
  | "payments"
  | "expenses"
  | "accounts"
  | "system";

// Notification priorities
export type NotificationPriority = "low" | "normal" | "high" | "urgent";

// User account statuses
export type UserStatus = "active" | "inactive" | "pending" | "suspended";

// Backup statuses
export type BackupStatus = "success" | "failed" | "in-progress" | "scheduled";

// Activity log actions
export type ActivityAction =
  | "created"
  | "updated"
  | "deleted"
  | "approved"
  | "rejected"
  | "cancelled"
  | "completed"
  | "assigned"
  | "unassigned"
  | "received"
  | "shipped"
  | "delivered"
  | "paid"
  | "refunded"
  | "stock-in"
  | "stock-out"
  | "stock-adjustment"
  | "stock-count"
  | "login"
  | "logout"
  | "permission-change"
  | "settings-change"
  | "backup"
  | "restore";

// Activity log entity types
export type ActivityEntityType =
  | "product"
  | "category"
  | "supplier"
  | "purchase-order"
  | "inventory"
  | "pos-order"
  | "online-order"
  | "customer"
  | "delivery"
  | "truck"
  | "driver"
  | "expense"
  | "payment"
  | "receipt"
  | "user"
  | "role"
  | "settings"
  | "backup";

// Report types
export type ReportType =
  | "sales"
  | "product-sales"
  | "inventory"
  | "payment"
  | "delivery"
  | "supplier"
  | "expense"
  | "cash-flow";

// Report date ranges
export type ReportDateRange = "today" | "yesterday" | "this-week" | "last-week" | "this-month" | "last-month" | "this-year" | "custom";

// Helper functions
export const ONLINE_ORDER_STATUS_LABELS: Record<OnlineOrderStatus, string> = {
  pending: "Pending Approval",
  approved: "Approved",
  preparing: "Preparing",
  ready: "Ready",
  assigned: "Assigned",
  "on-delivery": "On Delivery",
  delivered: "Delivered",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
  expired: "Expired",
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  pending: "Pending",
  preparing: "Preparing",
  ready: "Ready",
  assigned: "Assigned",
  "on-delivery": "On Delivery",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
};

export const DELIVERY_STOP_STATUS_LABELS: Record<DeliveryStopStatus, string> = {
  pending: "Pending",
  arrived: "Arrived",
  delivered: "Delivered",
  failed: "Failed",
  skipped: "Skipped",
};

export const TRUCK_STATUS_LABELS: Record<TruckStatus, string> = {
  available: "Available",
  "on-delivery": "On Delivery",
  maintenance: "Under Maintenance",
};

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  "partially-received": "Partially Received",
  received: "Received",
  cancelled: "Cancelled",
};

export const SUPPLIER_PAYMENT_STATUS_LABELS: Record<SupplierPaymentStatus, string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  "partially-paid": "Partially Paid",
};

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Paid",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
  maya: "Maya",
  "bank-transfer": "Bank Transfer",
  cod: "Cash on Delivery",
  cop: "Cash on Pickup",
  card: "Card",
  check: "Check",
  other: "Other",
};

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  orders: "Orders",
  inventory: "Inventory",
  deliveries: "Deliveries",
  payments: "Payments",
  expenses: "Expenses",
  accounts: "Accounts",
  system: "System",
};

export const NOTIFICATION_PRIORITY_LABELS: Record<NotificationPriority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
};

export const AVAILABILITY_STATUS_LABELS: Record<AvailabilityStatus, string> = {
  "in-stock": "In Stock",
  "out-of-stock": "Out of Stock",
};

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  "in-stock": "In Stock",
  "low-stock": "Low Stock",
  "out-of-stock": "Out of Stock",
  reserved: "Reserved",
};

export const ACTIVITY_ACTION_LABELS: Record<ActivityAction, string> = {
  created: "Created",
  updated: "Updated",
  deleted: "Deleted",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
  assigned: "Assigned",
  unassigned: "Unassigned",
  received: "Received",
  shipped: "Shipped",
  delivered: "Delivered",
  paid: "Paid",
  refunded: "Refunded",
  "stock-in": "Stock In",
  "stock-out": "Stock Out",
  "stock-adjustment": "Stock Adjustment",
  "stock-count": "Stock Count",
  login: "Login",
  logout: "Logout",
  "permission-change": "Permission Change",
  "settings-change": "Settings Change",
  backup: "Backup",
  restore: "Restore",
};

export const ACTIVITY_ENTITY_LABELS: Record<ActivityEntityType, string> = {
  product: "Product",
  category: "Category",
  supplier: "Supplier",
  "purchase-order": "Purchase Order",
  inventory: "Inventory",
  "pos-order": "POS Order",
  "online-order": "Online Order",
  customer: "Customer",
  delivery: "Delivery",
  truck: "Truck",
  driver: "Driver",
  expense: "Expense",
  payment: "Payment",
  receipt: "Receipt",
  user: "User",
  role: "Role",
  settings: "Settings",
  backup: "Backup",
};

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  sales: "Sales Report",
  "product-sales": "Product Sales Report",
  inventory: "Inventory Report",
  payment: "Payment Report",
  delivery: "Delivery Report",
  supplier: "Supplier Report",
  expense: "Expense Report",
  "cash-flow": "Cash Flow Report",
};