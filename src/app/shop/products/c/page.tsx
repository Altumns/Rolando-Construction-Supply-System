"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { Package } from "lucide-react";

export default function ShopCategory() {
  return (
    <PagePlaceholder
      title="Category Products"
      description="Products filtered by category"
      icon={<Package className="w-8 h-8" />}
      status="planned"
      features={[
        "Category-specific product listing",
        "Subcategory filters",
        "Breadcrumb navigation",
      ]}
    />
  );
}