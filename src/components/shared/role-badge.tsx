"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Crown, User, Truck, ShoppingCart, LogOut, LayoutDashboard } from "lucide-react";
import { useAuthStore } from "@/lib/store/useAuthStore";

export type UserRole = "owner" | "assistant" | "driver" | "customer";

const roleConfig: Record<UserRole, { label: string; variant: "default" | "secondary" | "destructive" | "success" | "warning" | "info"; icon: string }> = {
  owner: { label: "Owner", variant: "default", icon: "👑" },
  assistant: { label: "Assistant", variant: "secondary", icon: "👤" },
  driver: { label: "Driver", variant: "success", icon: "🚚" },
  customer: { label: "Customer", variant: "info", icon: "🛒" },
};

export interface RoleBadgeProps {
  role: UserRole;
  /** Show icon */
  showIcon?: boolean;
  /** Size variant */
  size?: "sm" | "default" | "lg";
  /** Custom className */
  className?: string;
}

export function RoleBadge({ role, showIcon = true, size = "default", className }: RoleBadgeProps) {
  const config = roleConfig[role];

  return (
    <Badge variant={config.variant} size={size} className={cn("gap-1.5", className)}>
      {showIcon && <span aria-hidden="true">{config.icon}</span>}
      <span>{config.label}</span>
    </Badge>
  );
}

/**
 * RoleSwitcher - For prototype role switching
 */

const roleOptions: { value: UserRole; label: string; icon: React.ReactNode; description: string }[] = [
  { value: "owner", label: "Owner", icon: <Crown className="h-4 w-4" />, description: "Full access to all features" },
  { value: "assistant", label: "Assistant", icon: <User className="h-4 w-4" />, description: "Limited operational access" },
  { value: "driver", label: "Driver", icon: <Truck className="h-4 w-4" />, description: "Mobile delivery interface" },
  { value: "customer", label: "Customer", icon: <ShoppingCart className="h-4 w-4" />, description: "Shopping website" },
];

export function RoleSwitcher({ className }: { className?: string }) {
  const { currentUser: _currentUser, currentRole, setRole, logout } = useAuthStore();

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2">
            <RoleBadge role={currentRole || "owner"} size="sm" />
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <div className="px-2 py-1 text-xs text-muted-foreground">Switch Role (Prototype)</div>
          <DropdownMenuSeparator />
          {roleOptions.map(({ value, label, icon, description }) => (
            <DropdownMenuItem
              key={value}
              onSelect={() => setRole(value)}
              className={cn("flex items-center gap-2", currentRole === value && "bg-accent")}
              inset
            >
              {icon}
              <div className="flex-1">
                <span className="font-medium">{label}</span>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
              {currentRole === value && <span className="text-primary">✓</span>}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={logout} className="text-destructive flex items-center gap-2">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}