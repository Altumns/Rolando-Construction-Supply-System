"use client";

import * as React from "react";
import Link from "next/link";
import NextImage from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/hooks/usePermissions";
import {
  Package,
  ShoppingCart,
  ClipboardList,
  Truck,
  DollarSign,
  ChevronRight,
  Menu,
  X,
  Users,
  BarChart2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuthStore, useHydrated } from "@/lib/store/useAuthStore";

interface NavItem {
  title: string;
  icon: React.ReactNode;
  permission?: string;
  href?: string;
  children?: Array<{
    title: string;
    href: string;
    permission?: string;
  }>;
}

interface AssistantSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  collapsed?: boolean;
  onCollapseChange?: (collapsed: boolean) => void;
}

const navigation: NavItem[] = [
  {
    title: "Products",
    icon: <Package className="w-5 h-5" />,
    permission: "view_products",
    children: [
      { title: "All Products", href: "/assistant/products", permission: "view_products" },
      { title: "Inventory", href: "/assistant/inventory/stock", permission: "view_stock" },
      { title: "Stock Counting", href: "/assistant/inventory/counting", permission: "conduct_stock_count" },
    ],
  },
  {
    title: "POS",
    icon: <ShoppingCart className="w-5 h-5" />,
    href: "/assistant/pos",
    permission: "process_pos",
  },
  {
    title: "Sales",
    icon: <BarChart2 className="w-5 h-5" />,
    href: "/assistant/sales",
    permission: "view_sales_history",
  },
  {
    title: "Customers",
    icon: <Users className="w-5 h-5" />,
    href: "/assistant/customers",
    permission: "view_customers",
  },
  {
    title: "Online Orders",
    icon: <ClipboardList className="w-5 h-5" />,
    href: "/assistant/online-orders",
    permission: "view_online_orders",
  },
  {
    title: "Deliveries",
    icon: <Truck className="w-5 h-5" />,
    href: "/assistant/deliveries",
    permission: "view_deliveries",
  },
  {
    title: "Expenses",
    icon: <DollarSign className="w-5 h-5" />,
    href: "/assistant/expenses",
    permission: "submit_expenses",
  },
];

export function AssistantSidebar({ isMobileOpen = false, onMobileClose, collapsed = false, onCollapseChange }: AssistantSidebarProps) {
  const pathname = usePathname();
  const { currentUser, switchRole } = useAuthStore();
  const { can } = usePermissions();
  const hydrated = useHydrated();
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Pre-compute all permission checks at the top level to avoid hooks in callbacks
  // This ensures hooks are called in the same order on every render
  const permissions = {
    view_products: can("view_products"),
    view_stock: can("view_stock"),
    conduct_stock_count: can("conduct_stock_count"),
    process_pos: can("process_pos"),
    view_sales_history: can("view_sales_history"),
    view_customers: can("view_customers"),
    view_online_orders: can("view_online_orders"),
    view_deliveries: can("view_deliveries"),
    submit_expenses: can("submit_expenses"),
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
        aria-label="Assistant navigation"
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          {!collapsed && (
            <Link href="/assistant/products" className="flex items-center gap-2">
              <NextImage
                src="/images/Logo.png"
                alt="Rolando Construction Supply"
                width={32}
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
      aria-label="Assistant navigation"
    >
      {/* Logo / Brand */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        {!collapsed && (
          <Link href="/assistant/products" className="flex items-center gap-2">
            <NextImage
              src="/images/Logo.png"
              alt="Rolando Construction Supply"
              width={32}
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

            const accessibleChildren = section.children?.filter(hasChildAccess) ?? [];

            if (section.children && accessibleChildren.length > 0) {
              return (
                <li key={section.title}>
                  <Button
                    variant="ghost"
                    className={cn(
                      "w-full justify-start gap-2 text-left px-3 py-2 rounded-md transition-colors",
                      sectionActive && "bg-primary/10 text-primary"
                    )}
                    onClick={() => toggleMenu(section.title)}
                    aria-expanded={isMenuOpen(section.title)}
                  >
                    {section.icon}
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-sm font-medium">{section.title}</span>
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
                      {accessibleChildren.map((child) => (
                        <li key={child.title}>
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
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            }

            if (!section.href) return null;

            return (
              <li key={section.title}>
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
              onClick={() => switchRole("owner")}
            >
              Owner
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