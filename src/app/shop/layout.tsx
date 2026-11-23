import { ShopLayout } from "@/components/layout/ShopLayout";
import { ThemeProvider } from "@/components/shared/theme-provider";

// Force dynamic rendering to avoid static generation issues with LanguageProvider
export const dynamic = "force-dynamic";

export default function ShopRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="rcs-theme">
      <ShopLayout>{children}</ShopLayout>
    </ThemeProvider>
  );
}