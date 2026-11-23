"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, ShoppingCart, CreditCard, Receipt, User, LogOut, ChevronDown, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { OfflineIndicator } from "./OfflineIndicator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface POSHeaderProps {
  className?: string;
  onRegisterChange?: (registerId: string) => void;
  onNewSale?: () => void;
  onViewReceipts?: () => void;
}

export function POSHeader({ className, onRegisterChange, onNewSale, onViewReceipts }: POSHeaderProps) {
  const { currentUser, currentRole, switchRole, logout } = useAuthStore();
  const { registers, getOpenRegister } = useCashRegisterStore();
  const openRegister = getOpenRegister();

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const isOwner = currentRole === "owner";

  return (
    <header className={cn("sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border", className)}>
      {/* Mobile Menu Button */}
      <div className="lg:hidden p-3">
        <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="w-full justify-between" aria-label={mobileMenuOpen ? "Close POS menu" : "Open POS menu"}>
          <span className="font-medium">POS Terminal</span>
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t p-3 space-y-2">
          <Link href="/owner/pos" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent">
            <ShoppingCart className="h-4 w-4" />
            POS
          </Link>
          <Link href="/owner/cash-register" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent">
            <CreditCard className="h-4 w-4" />
            Cash Register
          </Link>
          <Link href="/owner/receipts" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent">
            <Receipt className="h-4 w-4" />
            Receipts
          </Link>
        </div>
      )}

      {/* Main Header */}
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Left: Register Selector */}
        <div className="flex items-center gap-4">
          {/* Register Selector */}
          <div className="hidden md:flex items-center gap-2">
            <Label className="text-sm text-muted-foreground">Register:</Label>
            <select
              value={openRegister?.id || ""}
              onChange={(e) => onRegisterChange?.(e.target.value)}
              className="px-2 py-1 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              disabled={registers.length <= 1}
            >
              {registers.map((reg) => (
                <option key={reg.id} value={reg.id} disabled={!reg.isActive}>
                  {reg.name} ({reg.registerNumber}) {reg.openedAt && !reg.closedAt ? "✓" : ""}
                </option>
              ))}
              {registers.length === 0 && <option value="">No registers configured</option>}
            </select>
            {openRegister && (
              <Badge variant="success" className="text-xs">
                Open
              </Badge>
            )}
          </div>
        </div>

        {/* Center: Offline Indicator */}
        <div className="flex items-center justify-center flex-1 px-4">
          <OfflineIndicator showDetails={true} />
        </div>

        {/* Right: Actions & User Menu */}
        <div className="flex items-center gap-2">
          {/* Quick Actions */}
          <div className="hidden sm:flex items-center gap-1">
            {onNewSale && (
              <Button variant="outline" size="sm" onClick={onNewSale} className="gap-1">
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">New Sale</span>
              </Button>
            )}
            {onViewReceipts && (
              <Button variant="ghost" size="sm" onClick={onViewReceipts} className="gap-1">
                <Receipt className="h-4 w-4" />
                <span className="hidden sm:inline">Receipts</span>
              </Button>
            )}
          </div>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                  {currentUser?.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <span className="hidden md:block text-sm font-medium">{currentUser?.name}</span>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="font-medium">
                {currentUser?.name} ({currentRole})
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => switchRole("owner")} disabled={currentRole === "owner"}>
                <User className="h-4 w-4 mr-2" />
                Switch to Owner
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => switchRole("assistant")} disabled={currentRole === "assistant"}>
                <User className="h-4 w-4 mr-2" />
                Switch to Assistant
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => switchRole("driver")} disabled={currentRole === "driver"}>
                <User className="h-4 w-4 mr-2" />
                Switch to Driver
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {isOwner && (
                <DropdownMenuItem onClick={() => {}}> {/* Settings link would go here */}
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Simulated Badge */}
      <div className="hidden lg:block px-6 pb-3">
        <SimulatedBadge feature="POS System" inline={true} size="sm" />
      </div>
    </header>
  );
}

export default POSHeader;