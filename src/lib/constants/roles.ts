export type UserRole = "owner" | "assistant" | "driver" | "customer";

export type Permission =
  // Product permissions
  | "view_products"
  | "manage_products"
  | "manage_categories"
  | "view_prices"
  | "change_prices"
  | "view_stock"
  | "manage_stock"
  | "import_products"
  | "export_products"
  | "browse_products"
  | "search_products"
  | "filter_products"
  | "view_product_details"

  // Inventory permissions
  | "record_stock_in"
  | "record_stock_out"
  | "conduct_stock_count"
  | "view_stock_movements"
  | "adjust_stock"
  | "configure_low_stock_thresholds"
  | "view_stock_alerts"

  // Supplier permissions
  | "view_suppliers"
  | "manage_suppliers"
  | "view_purchase_orders"
  | "create_purchase_orders"
  | "manage_purchase_orders"
  | "receive_purchase_orders"
  | "view_supplier_payments"
  | "manage_supplier_payments"

  // POS permissions
  | "process_pos"
  | "apply_discount_within_limit"
  | "apply_discount_exceeds_limit"
  | "manage_discounts"
  | "view_pos_history"
  | "manage_cash_register"
  | "view_receipts"
  | "reprint_receipts"
  | "process_refunds"
  | "approve_refunds"
  | "request_refund"
  | "force_offline_sync"

  // Sales permissions
  | "view_sales_history"
  | "view_in_store_sales"
  | "view_online_sales"
  | "export_sales"

  // Customer permissions
  | "view_customers"
  | "manage_customers"
  | "view_customer_orders"
  | "handle_customer_inquiries"
  | "submit_inquiries"
  | "register_account"
  | "manage_profile"
  | "guest_checkout"
  | "add_to_cart"
  | "view_order_history"
  | "track_orders"

  // Online Order permissions
  | "view_online_orders"
  | "approve_online_orders"
  | "reject_online_orders"
  | "adjust_online_orders"
  | "prepare_online_orders"
  | "update_prep_status"
  | "request_cancellation"
  | "approve_cancellation"

  // Delivery permissions
  | "view_deliveries"
  | "manage_deliveries"
  | "assign_deliveries"
  | "update_delivery_status"
  | "view_delivery_routes"
  | "view_routes"
  | "manage_trucks"
  | "manage_drivers"
  | "upload_proof_of_delivery"
  | "report_failed_delivery"
  | "view_delivery_history"
  | "track_own_deliveries"
  | "start_gps"
  | "stop_gps"
  | "view_assigned_deliveries"
  | "view_addresses"
  | "view_instructions"
  | "prepare_deliveries"

  // Financial permissions
  | "view_expenses"
  | "submit_expenses"
  | "approve_expenses"
  | "view_cash_flow"
  | "manage_financial"
  | "view_financial_reports"
  | "view_supplier_payments"
  | "record_supplier_payments"

  // Report permissions
  | "view_sales_reports"
  | "view_product_sales_reports"
  | "view_inventory_reports"
  | "view_payment_reports"
  | "view_delivery_reports"
  | "view_supplier_reports"
  | "view_expense_reports"
  | "view_cash_flow_reports"
  | "export_reports"

  // Notification permissions
  | "view_notifications"
  | "manage_notification_preferences"

  // User/Account permissions
  | "view_users"
  | "create_users"
  | "edit_users"
  | "deactivate_users"
  | "manage_permissions"
  | "view_login_history"
  | "view_activity_logs"
  | "manage_security_settings"

  // System permissions
  | "manage_settings"
  | "manage_backups"
  | "restore_backups"
  | "view_system_logs"
  | "manage_website_content"
  | "manage_business_hours"
  | "manage_delivery_config"
  | "manage_payment_methods"
  | "manage_inventory_settings"
  | "manage_pos_settings"
  | "manage_order_settings";

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  owner: [
    // Owner has all permissions
    "view_products",
    "manage_products",
    "manage_categories",
    "view_prices",
    "change_prices",
    "view_stock",
    "manage_stock",
    "import_products",
    "export_products",
    "record_stock_in",
    "record_stock_out",
    "conduct_stock_count",
    "view_stock_movements",
    "adjust_stock",
    "configure_low_stock_thresholds",
    "view_suppliers",
    "manage_suppliers",
    "view_purchase_orders",
    "create_purchase_orders",
    "manage_purchase_orders",
    "receive_purchase_orders",
    "view_supplier_payments",
    "manage_supplier_payments",
    "process_pos",
    "apply_discount_within_limit",
    "apply_discount_exceeds_limit",
    "manage_discounts",
    "view_pos_history",
    "manage_cash_register",
    "view_receipts",
    "reprint_receipts",
    "process_refunds",
    "approve_refunds",
    "request_refund",
    "force_offline_sync",
    "view_sales_history",
    "view_in_store_sales",
    "view_online_sales",
    "export_sales",
    "view_customers",
    "manage_customers",
    "view_customer_orders",
    "handle_customer_inquiries",
    "view_online_orders",
    "approve_online_orders",
    "reject_online_orders",
    "adjust_online_orders",
    "prepare_online_orders",
    "update_prep_status",
    "request_cancellation",
    "approve_cancellation",
    "view_deliveries",
    "manage_deliveries",
    "assign_deliveries",
    "update_delivery_status",
    "view_delivery_routes",
    "manage_trucks",
    "manage_drivers",
    "upload_proof_of_delivery",
    "report_failed_delivery",
    "view_delivery_history",
    "track_own_deliveries",
    "start_gps",
    "stop_gps",
    "view_expenses",
    "submit_expenses",
    "approve_expenses",
    "view_cash_flow",
    "manage_financial",
    "view_financial_reports",
    "view_supplier_payments",
    "record_supplier_payments",
    "view_sales_reports",
    "view_product_sales_reports",
    "view_inventory_reports",
    "view_payment_reports",
    "view_delivery_reports",
    "view_supplier_reports",
    "view_expense_reports",
    "view_cash_flow_reports",
    "export_reports",
    "view_notifications",
    "manage_notification_preferences",
    "view_users",
    "create_users",
    "edit_users",
    "deactivate_users",
    "manage_permissions",
    "view_login_history",
    "view_activity_logs",
    "manage_security_settings",
    "manage_settings",
    "manage_backups",
    "restore_backups",
    "view_system_logs",
    "manage_website_content",
    "manage_business_hours",
    "manage_delivery_config",
    "manage_payment_methods",
    "manage_inventory_settings",
    "manage_pos_settings",
    "manage_order_settings",
  ],

  assistant: [
    "view_products",
    "view_prices",
    "view_stock",
    "record_stock_in",
    "record_stock_out",
    "conduct_stock_count",
    "view_stock_movements",
    "process_pos",
    "apply_discount_within_limit",
    "view_pos_history",
    "view_receipts",
    "view_online_orders",
    "prepare_online_orders",
    "update_prep_status",
    "view_deliveries",
    "prepare_deliveries",
    "update_delivery_status",
    "view_stock_alerts",
    "submit_expenses",
    "request_refund",
    "request_cancellation",
    "handle_customer_inquiries",
  ],

  driver: [
    "view_assigned_deliveries",
    "view_addresses",
    "view_instructions",
    "view_routes",
    "view_delivery_routes",
    "start_gps",
    "stop_gps",
    "update_delivery_status",
    "upload_proof_of_delivery",
    "report_failed_delivery",
    "view_delivery_history",
  ],

  customer: [
    "browse_products",
    "search_products",
    "filter_products",
    "view_product_details",
    "view_products",
    "add_to_cart",
    "guest_checkout",
    "register_account",
    "manage_profile",
    "view_order_history",
    "view_customer_orders",
    "track_own_deliveries",
    "track_orders",
    "view_receipts",
    "submit_inquiries",
    "handle_customer_inquiries",
  ],
};

export const ROLE_NAVIGATION: Record<UserRole, string[]> = {
  owner: [
    "/owner/dashboard",
    "/owner/products",
    "/owner/categories",
    "/owner/inventory",
    "/owner/stock-counting",
    "/owner/suppliers",
    "/owner/purchase-orders",
    "/owner/supplier-payments",
    "/owner/pos",
    "/owner/cash-register",
    "/owner/sales-history",
    "/owner/receipts",
    "/owner/customers",
    "/owner/online-orders",
    "/owner/deliveries",
    "/owner/trucks",
    "/owner/drivers",
    "/owner/expenses",
    "/owner/cash-flow",
    "/owner/reports",
    "/owner/notifications",
    "/owner/users",
    "/owner/settings",
    "/owner/backups",
    "/owner/activity-logs",
  ],
  assistant: [
    "/assistant/products",
    "/assistant/inventory/stock",
    "/assistant/inventory/counting",
    "/assistant/pos",
    "/assistant/online-orders",
    "/assistant/deliveries",
    "/assistant/expenses",
  ],
  driver: [
    "/driver/dashboard",
    "/driver/deliveries",
    "/driver/history",
  ],
  customer: [
    "/shop",
    "/shop/products",
    "/shop/cart",
    "/shop/checkout",
    "/shop/account",
    "/shop/tracking",
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getRolePermissions(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Owner",
  assistant: "Assistant",
  driver: "Driver",
  customer: "Customer",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  owner: "Full access to all business operations",
  assistant: "Limited operational access for daily tasks",
  driver: "Mobile-only delivery management interface",
  customer: "Shopping and order tracking",
};