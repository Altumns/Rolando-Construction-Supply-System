"use client";

import { CustomerHeader } from "./CustomerHeader";
import { CustomerFooter } from "./CustomerFooter";
import { LanguageProvider } from "@/components/shared/language-toggle";
import { ThemeInitializer } from "@/components/shared/theme-initializer";
import { SkipLink, MainContent, NavigationLandmark } from "@/components/ui/skip-link";

interface ShopLayoutProps {
  children: React.ReactNode;
}

export function ShopLayout({ children }: ShopLayoutProps) {
  return (
    <LanguageProvider>
      {/* Theme initializer script - runs before hydration to prevent flash */}
      <ThemeInitializer storageKey="rcs-theme" defaultTheme="dark" />
      <div className="min-h-screen bg-background flex flex-col">
        {/* Skip Links */}
        <SkipLink targets={["main", "navigation", "footer"]} />

        {/* Header */}
        <header role="banner">
          <CustomerHeader />
        </header>

        {/* Page content */}
        <MainContent id="main">
          {children}
        </MainContent>

        {/* Footer */}
        <NavigationLandmark id="footer" ariaLabel="Footer">
          <CustomerFooter />
        </NavigationLandmark>
      </div>
    </LanguageProvider>
  );
}