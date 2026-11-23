"use client";

import { usePermissions, usePageGuard } from "@/lib/hooks/usePermissions";
import { OwnerSidebar } from "./OwnerSidebar";
import { OwnerHeader } from "./OwnerHeader";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useLayoutStore } from "@/lib/store/useLayoutStore";
import { SkipLink, MainContent, NavigationLandmark } from "@/components/ui/skip-link";
import { LanguageProvider } from "@/components/shared/language-toggle";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { ThemeInitializer } from "@/components/shared/theme-initializer";

interface OwnerLayoutProps {
  children: React.ReactNode;
}

export function OwnerLayout({ children }: OwnerLayoutProps) {
  const { isAuthenticated } = usePermissions();
  const { hasAccess: pageGuardAccess } = usePageGuard(["owner"]);
  const { currentRole, setRole } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const showHeader = useLayoutStore((state) => state.showOwnerHeader);

  // Auto-hide header for POS routes (works on both server and client)
  const isPOSRoute = pathname.startsWith("/owner/pos");

  // Auto-initialize owner role for prototype if not set
  useEffect(() => {
    if (!currentRole && !isAuthenticated) {
      setRole("owner");
    }
  }, [currentRole, isAuthenticated, setRole]);

  // Page-level guard - redirect if no access
  useEffect(() => {
    if (isAuthenticated && !pageGuardAccess) {
      router.push("/auth/role-select");
    }
  }, [isAuthenticated, pageGuardAccess, router]);

  // Close mobile sidebar on route change
  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: close sidebar on navigation */
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Sync store with pathname for POS routes (client-side only)
  useEffect(() => {
    if (isPOSRoute) {
      useLayoutStore.getState().setShowOwnerHeader(false);
    } else {
      useLayoutStore.getState().setShowOwnerHeader(true);
    }
  }, [pathname, isPOSRoute]);

  // Main content margin depends on sidebar collapsed state (desktop only)
  // Collapsed: w-16 (64px) -> ml-16, Expanded: w-64 (256px) -> ml-64
  const mainContentMargin = sidebarCollapsed ? "lg:ml-16" : "lg:ml-64";

  // Determine if header should show (pathname check works on both server and client)
  const shouldShowHeader = showHeader && !isPOSRoute;

  return (
    <LanguageProvider>
      <ThemeProvider defaultTheme="dark" storageKey="rcs-theme">
        {/* Theme initializer script - runs before hydration to prevent flash */}
        <ThemeInitializer storageKey="rcs-theme" defaultTheme="dark" />
        <div className="min-h-screen bg-background flex">
          {/* Skip Links */}
          <SkipLink targets={["main", "navigation", "sidebar"]} />

          {/* Sidebar - Desktop: fixed, Mobile: fixed drawer */}
          <NavigationLandmark id="sidebar" ariaLabel="Main navigation">
            <OwnerSidebar
              isMobileOpen={mobileSidebarOpen}
              onMobileClose={() => setMobileSidebarOpen(false)}
              collapsed={sidebarCollapsed}
              onCollapseChange={setSidebarCollapsed}
            />
          </NavigationLandmark>

          {/* Mobile sidebar backdrop */}
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Main content area - uses margin to account for fixed sidebar on desktop */}
          <div className={cn("flex-1 flex flex-col min-w-0", mainContentMargin)}>
            {/* Header */}
            {shouldShowHeader && (
              <header role="banner">
                <OwnerHeader onMenuClick={() => setMobileSidebarOpen(true)} />
              </header>
            )}

            {/* Page content */}
            <MainContent id="main">
              {children}
            </MainContent>
          </div>
        </div>
      </ThemeProvider>
    </LanguageProvider>
  );
}