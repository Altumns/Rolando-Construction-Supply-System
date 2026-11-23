"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { Package } from "lucide-react";

export default function OwnerProducts() {
  return (
    <PagePlaceholder
      title="Products Management"
      description="Full CRUD for products, categories, variations, and inventory"
      icon={<Package className="w-8 h-8" />}
      status="in-progress"
      features={[
        "Product CRUD with variations (size, color, etc.)",
        "Category management with hierarchy",
        "Bulk import/export via Excel",
        "Price management with history",
        "Image gallery per product/variation",
        "Low stock threshold configuration",
        "Barcode/QR code generation",
      ]}
    />
  );
}
