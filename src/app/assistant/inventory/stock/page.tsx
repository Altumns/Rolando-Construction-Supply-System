"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { Boxes } from "lucide-react";

export default function AssistantInventoryStock() {
  return (
    <PagePlaceholder
      title="Inventory Stock"
      description="Stock In, Stock Out, Adjustments with reasons"
      icon={<Boxes className="w-8 h-8" />}
      status="in-progress"
      features={[
        "Stock In from deliveries/POs",
        "Stock Out for sales/transfers",
        "Adjustments with reason codes",
        "Quick barcode scan entry",
        "Movement history view",
      ]}
    />
  );
}