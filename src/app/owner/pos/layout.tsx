"use client";

import { Suspense } from "react";
import { useLayoutStore } from "@/lib/store/useLayoutStore";
import { useEffect } from "react";

export default function POSLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const setShowOwnerHeader = useLayoutStore((state) => state.setShowOwnerHeader);

  useEffect(() => {
    setShowOwnerHeader(false);
    return () => setShowOwnerHeader(true);
  }, [setShowOwnerHeader]);

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    }>
      {children}
    </Suspense>
  );
}