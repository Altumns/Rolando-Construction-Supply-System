"use client";

import { usePermissions, usePageGuard } from "@/lib/hooks/usePermissions";
import { DriverHeader, DriverBottomNav } from "./DriverBottomNav";
import { useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { SkipLink, MainContent, NavigationLandmark } from "@/components/ui/skip-link";
import { LanguageProvider } from "@/components/shared/language-toggle";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { ThemeInitializer } from "@/components/shared/theme-initializer";

interface DriverLayoutProps {
  children: React.ReactNode;
}

function DriverLayoutContent({ children }: DriverLayoutProps) {
  const { isAuthenticated } = usePermissions();
  const { hasAccess: pageGuardAccess } = usePageGuard(["driver", "owner"]);
  const { currentRole, setRole } = useAuthStore();
  const router = useRouter();

  // Auto-initialize driver role for prototype if not set
  useEffect(() => {
    if (!currentRole && !isAuthenticated) {
      setRole("driver");
    }
  }, [currentRole, isAuthenticated, setRole]);

  // Page-level guard - redirect if no access
  useEffect(() => {
    if (isAuthenticated && !pageGuardAccess) {
      router.push("/auth/role-select");
    }
  }, [isAuthenticated, pageGuardAccess, router]);

  return (
    <LanguageProvider>
      <ThemeProvider defaultTheme="dark" storageKey="rcs-theme">
        {/* Theme initializer script - runs before hydration to prevent flash */}
        <ThemeInitializer storageKey="rcs-theme" defaultTheme="dark" />
        <div className="min-h-screen bg-background flex flex-col pb-20 lg:pb-0">
          {/* Skip Links */}
          <SkipLink targets={["main", "navigation"]} />

          {/* Header */}
          <header role="banner">
            <DriverHeader />
          </header>

          {/* Page content */}
          <MainContent id="main">
            {children}
          </MainContent>

          {/* Bottom Navigation (Mobile only) */}
          <NavigationLandmark id="navigation" ariaLabel="Driver navigation">
            <DriverBottomNav />
          </NavigationLandmark>
        </div>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export function DriverLayout({ children }: DriverLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Loading...</div>}>
      <DriverLayoutContent>{children}</DriverLayoutContent>
    </Suspense>
  );
}