import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { Suspense } from "react";

// Force dynamic rendering to avoid static generation memory issues
export const dynamic = "force-dynamic";

export default function OwnerRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    }>
      <OwnerLayout>{children}</OwnerLayout>
    </Suspense>
  );
}