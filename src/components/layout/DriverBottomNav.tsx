"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/store/useAuthStore";
import type { UserRole } from "@/lib/constants/roles";
import { Home, History, Truck, User, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const navigation = [
  { title: "Dashboard", href: "/driver/dashboard", icon: Home },
  { title: "Deliveries", href: "/driver/deliveries", icon: Truck },
  { title: "History", href: "/driver/history", icon: History },
];

export function DriverBottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border px-2 pb-2 safe-area-bottom lg:hidden"
      role="navigation"
      aria-label="Driver bottom navigation"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navigation.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors min-w-[80px]",
              isActive(item.href)
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground"
            )}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            <item.icon className="w-6 h-6" aria-hidden="true" />
            <span className="text-xs font-medium">{item.title}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function DriverHeader() {
  const { currentUser, logout, setRole } = useAuthStore();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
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
      className="sticky top-0 z-40 h-16 bg-background/95 backdrop-blur-sm border-b border-border flex items-center justify-between px-4"
      role="banner"
    >
      {/* Left: Brand */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <Truck className="w-5 h-5 text-primary-foreground" />
        </div>
        <h1 className="text-lg font-semibold text-foreground">RCS Driver</h1>
      </div>

      {/* Right: User menu, GPS status, Simulated badge */}
      <div className="flex items-center gap-2">
        {/* GPS Status Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full bg-success/10 text-success text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" aria-hidden="true" />
          <span>GPS Active</span>
        </div>

        {/* Simulated Badge */}
        <SimulatedBadge label="Simulated GPS" className="hidden sm:inline-flex" />

        {/* Language Toggle */}
        <LanguageToggle className="hidden sm:flex" />

        {/* Theme Toggle */}
        <ThemeToggle className="hidden sm:flex" />

        {/* User Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            className="relative h-10 w-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            aria-label="User menu"
            aria-expanded={userMenuOpen}
          >
            {currentUser?.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </button>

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
                  Driver
                </Badge>
              </div>
              <button
                className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent transition-colors"
                role="menuitem"
                onClick={() => handleRoleSwitch("owner")}
              >
                <Home className="w-4 h-4" />
                <span>Switch to Owner</span>
              </button>
              <button
                className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent transition-colors"
                role="menuitem"
                onClick={() => handleRoleSwitch("assistant")}
              >
                <User className="w-4 h-4" />
                <span>Switch to Assistant</span>
              </button>
              <hr className="my-1 border-border" />
              <button
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-accent transition-colors"
                role="menuitem"
                onClick={() => logout()}
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}