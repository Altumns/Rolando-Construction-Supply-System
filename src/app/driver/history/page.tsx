"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { History } from "lucide-react";

export default function DriverHistory() {
  return (
    <PagePlaceholder
      title="Delivery History"
      description="View completed and past deliveries"
      icon={<History className="w-8 h-8" />}
      status="planned"
      features={[
        "Completed deliveries list",
        "Filter by date range",
        "View proof of delivery photos",
        "Earnings summary (simulated)",
      ]}
    />
  );
}