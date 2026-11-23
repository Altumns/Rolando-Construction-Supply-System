"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { Truck } from "lucide-react";

export default function AssistantDeliveries() {
  return (
    <PagePlaceholder
      title="Deliveries"
      description="Prepare delivery packages and documents"
      icon={<Truck className="w-8 h-8" />}
      status="planned"
      features={[
        "View pending deliveries",
        "Print delivery documents",
        "Package preparation checklist",
        "Coordinate with drivers",
        "Update prep status",
      ]}
    />
  );
}