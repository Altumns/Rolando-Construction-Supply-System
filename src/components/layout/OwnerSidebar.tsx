"use client";

import * as React from "react";
import Link from "next/link";
import NextImage from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/hooks/usePermissions";
import {
  LayoutDashboard,
  Package,
  Truck,
  ShoppingCart,
  Users,
  Settings,
  ChevronRight,
  DollarSign,
  Building2,
  Menu,
  X,
  Clock,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuthStore, useHydrated } from "@/lib/store/useAuthStore";
import { toast } from "@/components/ui/use-toast";

interface NavItem {
  title: string;
  icon: React.ReactNode;
  permission?: string;
  href?: string;
  comingSoon?: boolean;
  children?: Array<{
    title: string;
    href: string;
    permission?: string;
    comingSoon?: boolean;
  }>;
}

// Set of implemented routes (exact paths and dynamic route prefixes)
const IMPLEMENTED_ROUTES = new Set([
  "/owner/dashboard",
  "/owner/products",
  "/owner/inventory",
  "/owner/stock-counting",
  "/owner/suppliers",
  "/owner/purchase-orders",
  "/owner/supplier-payments",
  "/owner/pos",
  "/owner/cash-register",
  "/owner/receipts",
  "/owner/sales-history",
  "/owner/online-orders",
  "/owner/trucks",
  "/owner/drivers",
  "/owner/deliveries",
  "/owner/expenses",
  "/owner/cash-flow",
  "/owner/reports",
]);

// Helper to check if a route is implemented
const isRouteImplemented = (href: string): boolean => {
  // Check exact match
  if (IMPLEMENTED_ROUTES.has(href)) return true;
  // Check dynamic route prefix (e.g., /owner/stock-counting/[sessionId])
  if (href.includes("[")) {
    const prefix = href.split("/[")[0] + "/";
    return IMPLEMENTED_ROUTES.has(prefix);
  }
  return false;
};

const navigation: NavItem[] = [
  {
    title: "Dashboard",
    href: "/owner/dashboard",
    icon: <LayoutDashboard className="w-5 h-5" />,
    permission: "view_sales_reports",
  },
  {
    title: "Products",
    icon: <Package className="w-5 h-5" />,
    permission: "view_products",
    children: [
      { title: "All Products", href: "/owner/products", permission: "view_products" },
      { title: "Categories", href: "/owner/categories", permission: "manage_categories", comingSoon: true },
      { title: "Inventory", href: "/owner/inventory", permission: "view_stock" },
      { title: "Stock Counting", href: "/owner/stock-counting", permission: "conduct_stock_count" },
    ],
  },
  {
    title: "Suppliers",
    icon: <Building2 className="w-5 h-5" />,
    permission: "view_suppliers",
    children: [
      { title: "Suppliers", href: "/owner/suppliers", permission: "view_suppliers" },
      { title: "Purchase Orders", href: "/owner/purchase-orders", permission: "view_purchase_orders" },
      { title: "Supplier Payments", href: "/owner/supplier-payments", permission: "view_supplier_payments" },
    ],
  },
  {
    title: "POS & Sales",
    icon: <ShoppingCart className="w-5 h-5" />,
    permission: "process_pos",
    children: [
      { title: "POS", href: "/owner/pos", permission: "process_pos" },
      { title: "Cash Register", href: "/owner/cash-register", permission: "manage_cash_register" },
      { title: "Sales History", href: "/owner/sales-history", permission: "view_sales_history" },
      { title: "Receipts", href: "/owner/receipts", permission: "view_receipts" },
    ],
  },
  {
    title: "Customers",
    icon: <Users className="w-5 h-5" />,
    permission: "view_customers",
    children: [
      { title: "All Customers", href: "/owner/customers", permission: "view_customers", comingSoon: true },
      { title: "Online Orders", href: "/owner/online-orders", permission: "view_online_orders" },
    ],
  },
  {
    title: "Deliveries",
    icon: <Truck className="w-5 h-5" />,
    permission: "view_deliveries",
    children: [
      { title: "All Deliveries", href: "/owner/deliveries", permission: "view_deliveries" },
      { title: "Trucks", href: "/owner/trucks", permission: "manage_trucks" },
      { title: "Drivers", href: "/owner/drivers", permission: "manage_drivers" },
    ],
  },
  {
    title: "Financial",
    icon: <DollarSign className="w-5 h-5" />,
    permission: "view_cash_flow",
    children: [
      { title: "Expenses", href: "/owner/expenses", permission: "view_expenses" },
      { title: "Cash Flow", href: "/owner/cash-flow", permission: "view_cash_flow" },
      { title: "Reports", href: "/owner/reports", permission: "view_sales_reports" },
    ],
  },
  {
    title: "System",
    icon: <Settings className="w-5 h-5" />,
    permission: "manage_settings",
    children: [
      { title: "Notifications", href: "/owner/notifications", permission: "view_notifications", comingSoon: true },
      { title: "Users", href: "/owner/users", permission: "view_users", comingSoon: true },
      { title: "Settings", href: "/owner/settings", permission: "manage_settings", comingSoon: true },
      { title: "Backups", href: "/owner/backups", permission: "manage_backups", comingSoon: true },
      { title: "Activity Logs", href: "/owner/activity-logs", permission: "view_activity_logs", comingSoon: true },
    ],
  },
];

interface OwnerSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  collapsed?: boolean;
  onCollapseChange?: (collapsed: boolean) => void;
}

export function OwnerSidebar({ isMobileOpen = false, onMobileClose, collapsed = false, onCollapseChange }: OwnerSidebarProps) {
  const pathname = usePathname();
  const { currentUser, switchRole } = useAuthStore();
  const hydrated = useHydrated();
  const { can } = usePermissions();
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Pre-compute all permission checks at the top level to avoid hooks in callbacks
  // This ensures hooks are called in the same order on every render
  const permissions = {
    view_sales_reports: can("view_sales_reports"),
    view_products: can("view_products"),
    manage_categories: can("manage_categories"),
    view_stock: can("view_stock"),
    conduct_stock_count: can("conduct_stock_count"),
    view_suppliers: can("view_suppliers"),
    view_purchase_orders: can("view_purchase_orders"),
    view_supplier_payments: can("view_supplier_payments"),
    process_pos: can("process_pos"),
    manage_cash_register: can("manage_cash_register"),
    view_sales_history: can("view_sales_history"),
    view_receipts: can("view_receipts"),
    view_customers: can("view_customers"),
    view_online_orders: can("view_online_orders"),
    view_deliveries: can("view_deliveries"),
    manage_trucks: can("manage_trucks"),
    manage_drivers: can("manage_drivers"),
    view_expenses: can("view_expenses"),
    view_cash_flow: can("view_cash_flow"),
    manage_settings: can("manage_settings"),
    view_notifications: can("view_notifications"),
    view_users: can("view_users"),
    manage_backups: can("manage_backups"),
    view_activity_logs: can("view_activity_logs"),
  };

  const isActive = React.useCallback((href: string) => pathname === href || pathname.startsWith(href + "/"), [pathname]);

  // Auto-expand the section containing the current route on initial load
  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: expand active menu section on mount */
  React.useEffect(() => {
    if (hydrated) {
      for (const section of navigation) {
        if (section.children && section.children.some((child) => isActive(child.href))) {
          setOpenMenu(section.title);
          break;
        }
      }
    }

  }, [hydrated, isActive]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleCollapseChange = (newCollapsed: boolean) => {
    onCollapseChange?.(newCollapsed);
  };

  const toggleMenu = (title: string) => {
    // Find the section to check if it has children
    const section = navigation.find((s) => s.title === title);
    const hasChildren = section?.children && section.children.length > 0;

    // If sidebar is collapsed and section has children, expand sidebar first
    if (collapsed && hasChildren) {
      onCollapseChange?.(false);
    }

    // Toggle menu open state
    setOpenMenu((prev) => (prev === title ? null : title));
  };

  const isMenuOpen = (title: string) => openMenu === title;

  const hasSectionAccess = (section: NavItem) => {
    if (!section.permission) return true;
    if (!permissions[section.permission as keyof typeof permissions]) return false;
    // If section has children, ensure at least one child is accessible
    if (section.children && section.children.length > 0) {
      const accessibleChildren = section.children.filter((child) => {
        if (!child.permission) return true;
        return permissions[child.permission as keyof typeof permissions];
      });
      return accessibleChildren.length > 0;
    }
    return true;
  };

  const hasChildAccess = (child: { permission?: string }) => {
    if (!child.permission) return true;
    return permissions[child.permission as keyof typeof permissions];
  };

  const filteredNavigation = navigation.filter(hasSectionAccess);

  // Don't render navigation until store is hydrated (avoids SSR mismatch)
  if (!hydrated) {
    return (
      <aside
        className={cn(
          // Desktop: fixed sidebar with explicit width
          "lg:fixed lg:left-0 lg:top-0 lg:z-40 lg:h-full lg:border-r lg:border-border lg:bg-card lg:transition-all lg:duration-200",
          // Mobile: fixed drawer that slides in/out
          "fixed left-0 top-0 z-50 h-full bg-card border-r border-border transition-all duration-200",
          "translate-x-[-100%] lg:translate-x-0",
          isMobileOpen && "translate-x-0",
          collapsed ? "w-16" : "w-64",
          // Mobile drawer takes full width up to 280px
          "max-w-[280px] lg:max-w-none"
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          {!collapsed && (
            <Link href="/owner/dashboard" className="flex items-center gap-2">
              <NextImage
                src="/images/Logo.png"
                alt="Rolando Construction Supply"
                width={80}
                height={32}
                className="h-8 w-auto object-contain"
              />
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleCollapseChange(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("h-8 w-8", collapsed && "mx-auto")}
          >
            {collapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
          </Button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3" aria-label="Sidebar navigation">
          <ul className="space-y-1" role="list">
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
            <li><div className="h-8 bg-muted animate-pulse rounded" /></li>
          </ul>
        </nav>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        // Desktop: fixed sidebar with explicit width
        "lg:fixed lg:left-0 lg:top-0 lg:z-40 lg:h-full lg:border-r lg:border-border lg:bg-card lg:transition-all lg:duration-200",
        // Mobile: fixed drawer that slides in/out
        "fixed left-0 top-0 z-50 h-full bg-card border-r border-border transition-all duration-200",
        "translate-x-[-100%] lg:translate-x-0",
        isMobileOpen && "translate-x-0",
        collapsed ? "w-16" : "w-64",
        // Mobile drawer takes full width up to 280px
        "max-w-[280px] lg:max-w-none"
      )}
      aria-label="Main navigation"
    >
      {/* Logo / Brand */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        {!collapsed && (
          <Link href="/owner/dashboard" className="flex items-center gap-2">
            <NextImage
              src="/images/Logo.png"
              alt="Rolando Construction Supply"
              width={80}
              height={32}
              className="h-8 w-auto object-contain"
            />
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => handleCollapseChange(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn("h-8 w-8", collapsed && "mx-auto")}
        >
          {collapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3" aria-label="Sidebar navigation">
        <ul className="space-y-1" role="list">
          {filteredNavigation.map((section) => {
            const sectionActive = section.children
              ? section.children.some((child) => isActive(child.href))
              : section.href
              ? isActive(section.href)
              : false;

            const sectionComingSoon = section.comingSoon ?? false;
            const accessibleChildren = section.children?.filter(hasChildAccess) ?? [];

            // Check if section has any implemented children
            const hasImplementedChildren = accessibleChildren.some(
              (child) => !child.comingSoon && isRouteImplemented(child.href)
            );

            if (section.children && accessibleChildren.length > 0) {
              return (
                <li key={section.title}>
                  <Button
                    variant="ghost"
                    className={cn(
                      "w-full justify-start gap-2 text-left px-3 py-2 rounded-md transition-colors",
                      sectionActive && "bg-primary/10 text-primary",
                      sectionComingSoon && "text-muted-foreground"
                    )}
                    onClick={() => toggleMenu(section.title)}
                    aria-expanded={isMenuOpen(section.title)}
                  >
                    {section.icon}
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-sm font-medium">{section.title}</span>
                        {sectionComingSoon && !hasImplementedChildren && (
                          <Badge variant="secondary" className="text-xs ml-auto">
                            <Clock className="w-3 h-3 mr-1" aria-hidden="true" />
                            Coming Soon
                          </Badge>
                        )}
                        <ChevronRight
                          className={cn(
                            "w-4 h-4 flex-shrink-0 transition-transform",
                            isMenuOpen(section.title) && "rotate-90"
                          )}
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </Button>
                  {!collapsed && isMenuOpen(section.title) && (
                    <ul className="mt-1 ml-6 space-y-0.5" role="list">
                      {accessibleChildren.map((child) => {
                        const childComingSoon = child.comingSoon ?? false;
                        const isImplemented = isRouteImplemented(child.href);
                        const isComingSoon = childComingSoon || !isImplemented;

                        return (
                          <li key={child.title}>
                            {isComingSoon ? (
                              <div
                                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground cursor-not-allowed"
                                onClick={(e) => {
                                  e.preventDefault();
                                  toast({
                                    title: `${child.title} is not yet implemented`,
                                    description: "This feature will be available in a future phase.",
                                  });
                                }}
                              >
                                <span className="flex-1">{child.title}</span>
                                <Badge variant="secondary" className="text-xs ml-auto">
                                  <Clock className="w-3 h-3 mr-1" aria-hidden="true" />
                                  Coming Soon
                                </Badge>
                              </div>
                            ) : (
                              <Link
                                href={child.href}
                                onClick={onMobileClose}
                                className={cn(
                                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                                  isActive(child.href)
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "text-muted-foreground hover:text-accent-foreground hover:bg-accent focus:bg-accent focus:text-accent-foreground"
                                )}
                                aria-current={isActive(child.href) ? "page" : undefined}
                              >
                                <span>{child.title}</span>
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            }

            if (!section.href) return null;

            const isSectionImplemented = isRouteImplemented(section.href);
            const isSectionComingSoon = sectionComingSoon || !isSectionImplemented;

            return (
              <li key={section.title}>
                {isSectionComingSoon ? (
                  <div
                    className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground cursor-not-allowed"
                    onClick={(e) => {
                      e.preventDefault();
                      toast({
                        title: `${section.title} is not yet implemented`,
                        description: "This feature will be available in a future phase.",
                      });
                    }}
                  >
                    {section.icon}
                    {!collapsed && (
                      <>
                        <span className="flex-1">{section.title}</span>
                        <Badge variant="secondary" className="text-xs ml-auto">
                          <Clock className="w-3 h-3 mr-1" aria-hidden="true" />
                          Coming Soon
                        </Badge>
                      </>
                    )}
                  </div>
                ) : (
                  <Link
                    href={section.href}
                    onClick={onMobileClose}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                      isActive(section.href)
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                    aria-current={isActive(section.href) ? "page" : undefined}
                  >
                    {section.icon}
                    {!collapsed && <span>{section.title}</span>}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User section at bottom */}
      {!collapsed && currentUser && (
        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium">
              {currentUser.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{currentUser.name}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => switchRole("assistant")}
            >
              Assistant
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => switchRole("driver")}
            >
              Driver
            </Button>
          </div>
        </div>
      )}
    </aside>
  );
}