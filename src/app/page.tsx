"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useRouter } from "next/navigation";

export default function Home() {
  const { isAuthenticated, currentRole } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated && currentRole) {
      switch (currentRole) {
        case "owner":
          router.push("/owner/dashboard");
          break;
        case "assistant":
          router.push("/assistant/products");
          break;
        case "driver":
          router.push("/driver/dashboard");
          break;
        case "customer":
          router.push("/shop");
          break;
      }
    } else {
      router.push("/shop");
    }
  }, [isAuthenticated, currentRole, router]);

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-background">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      <p className="mt-4 text-muted-foreground">Loading...</p>
    </div>
  );
}