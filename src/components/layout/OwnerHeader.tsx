"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useRole } from "@/lib/hooks/useRole";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bell, LogOut, User, Settings, ChevronDown, Shield, LayoutDashboard } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import type { UserRole } from "@/lib/constants/roles";

const _ROLE_ROUTES: Record<UserRole, string> = {
  owner: "/owner/dashboard",
  assistant: "/assistant/products",
  driver: "/driver/dashboard",
  customer: "/shop",
};

const ROLE_ICONS: Record<UserRole, React.ReactNode> = {
  owner: <Shield className="w-4 h-4" />,
  assistant: <User className="w-4 h-4" />,
  driver: <LayoutDashboard className="w-4 h-4" />,
  customer: <User className="w-4 h-4" />,
};

interface OwnerHeaderProps {
  onMenuClick?: () => void;
}

export function OwnerHeader({ onMenuClick }: OwnerHeaderProps) {
  const { currentUser, currentRole, logout, setRole } = useAuthStore();
  const { availableRoles, canSwitchTo, users } = useRole();
  const { isOwner } = usePermissions();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLButtonElement>(null);
  const roleSwitcherRef = useRef<HTMLButtonElement>(null);

  // Mock notifications for prototype
  const notifications: Array<{ id: string; title: string; message: string; type: "warning" | "info" | "success" | "error"; time: string; read: boolean }> = [
    { id: "1", title: "Low Stock Alert", message: "Portland Cement Type 1 is below threshold", type: "warning", time: "5 min ago", read: false },
    { id: "2", title: "New Online Order", message: "Order #ORD-2024-001 from Juan Dela Cruz", type: "info", time: "15 min ago", read: false },
    { id: "3", title: "Delivery Completed", message: "Delivery #DEL-2024-005 completed by Juan Reyes", type: "success", time: "1 hour ago", read: true },
    { id: "4", title: "Purchase Order Received", message: "PO #PO-2024-012 partially received", type: "info", time: "3 hours ago", read: true },
  ] as const;

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (roleSwitcherRef.current && !roleSwitcherRef.current.contains(event.target as Node)) {
        // DropdownMenu handles its own closing, but we can close user menu if needed
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleRoleSwitch = (role: UserRole) => {
    setRole(role);
    setUserMenuOpen(false);
  };

  return (
    <header
      className="sticky top-0 z-30 h-16 bg-background/95 backdrop-blur-sm border-b border-border flex items-center justify-between px-4 lg:px-6"
      role="banner"
    >
      {/* Left: Mobile menu toggle (hidden on desktop since sidebar is always visible) */}
      <div className="lg:hidden flex items-center gap-2">
        <Button variant="ghost" size="icon" className="h-10 w-10" onClick={onMenuClick} aria-label="Open menu">
          <span className="sr-only">Open menu</span>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </Button>
      </div>

      {/* Center: Page title / brand on mobile */}
      <div className="flex-1 lg:hidden text-center">
        <h1 className="text-lg font-semibold text-foreground">RCS Owner</h1>
      </div>

      {/* Right: Notifications, Role Switcher, User Menu */}
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-10 w-10"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
            aria-expanded={notificationsOpen}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-medium rounded-full flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>

          {notificationsOpen && (
            <div
              className="absolute left-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-popover border border-border rounded-lg shadow-lg py-2 z-50"
              role="menu"
              aria-label="Notifications"
            >
              <div className="px-4 py-2 border-b border-border flex items-center justify-between">
                <h3 className="font-medium text-sm">Notifications</h3>
                {unreadCount > 0 && (
                  <Button variant="ghost" size="sm" className="text-xs h-6 px-2">
                    Mark all read
                  </Button>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.map((notification) => (
                  <button
                    key={notification.id}
                    className={cn(
                      "w-full px-4 py-3 text-left hover:bg-accent transition-colors",
                      !notification.read && "bg-accent/50"
                    )}
                    role="menuitem"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "w-2 h-2 rounded-full mt-2 flex-shrink-0",
                          notification.type === "warning" && "bg-warning",
                          notification.type === "success" && "bg-success",
                          notification.type === "error" && "bg-destructive",
                          notification.type === "info" && "bg-primary"
                        )}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{notification.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">{notification.time}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="px-4 py-2 border-t border-border">
                <Button variant="ghost" className="w-full text-sm">
                  View all notifications
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Role Switcher - Owner only */}
        {isOwner && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 h-10 px-3"
                ref={roleSwitcherRef}
              >
                {currentRole ? ROLE_ICONS[currentRole] : <Shield className="w-4 h-4" />}
                <span className="hidden sm:inline">{currentRole ? currentRole.charAt(0).toUpperCase() + currentRole.slice(1) : "Owner"}</span>
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-medium">Switch Role (Prototype)</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {availableRoles
                .filter((role) => role !== currentRole && canSwitchTo(role))
                .map((role) => {
                  const roleUsers = users.filter((u) => u.role === role && u.status === "active");
                  return (
                    <DropdownMenuItem
                      key={role}
                      onClick={() => handleRoleSwitch(role)}
                      className="flex items-center gap-2"
                    >
                      {ROLE_ICONS[role]}
                      <div className="flex-1 text-left">
                        <p className="font-medium capitalize">{role}</p>
                        <p className="text-xs text-muted-foreground">
                          {roleUsers.length} user{roleUsers.length !== 1 ? "s" : ""} available
                        </p>
                      </div>
                    </DropdownMenuItem>
                  );
                })}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleRoleSwitch("customer")}
                className="flex items-center gap-2 text-primary"
              >
                <User className="w-4 h-4" />
                <span>View as Customer →</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Simulated Badge */}
        <SimulatedBadge label="Prototype Mode" className="hidden sm:inline-flex" />

        {/* Language Toggle */}
        <LanguageToggle className="hidden sm:flex" />

        {/* Theme Toggle */}
        <ThemeToggle className="hidden sm:flex" />

        {/* User Menu */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="relative h-10 w-10 rounded-full"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            aria-label="User menu"
            aria-expanded={userMenuOpen}
            ref={userMenuRef}
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">
                {currentUser?.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
          </Button>

          {userMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-56 bg-popover border border-border rounded-lg shadow-lg py-2 z-50"
              role="menu"
              aria-label="User menu"
            >
              <div className="px-4 py-3 border-b border-border">
                <p className="font-medium text-sm">{currentUser?.name}</p>
                <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
                <Badge variant="outline" className="mt-1 capitalize">
                  {currentRole}
                </Badge>
              </div>
              <DropdownMenuItem asChild role="menuitem">
                <Link href="/owner/settings" className="flex items-center gap-2 w-full px-4 py-2 text-sm">
                  <Settings className="w-4 h-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => logout()}
                className="flex items-center gap-2 text-destructive"
                role="menuitem"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </DropdownMenuItem>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// Need to import Link
import Link from "next/link";