"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { Package } from "lucide-react";

export default function ShopProductDetail() {
  return (
    <PagePlaceholder
      title="Product Detail"
      description="Product images, specs, variations, add to cart"
      icon={<Package className="w-8 h-8" />}
      status="planned"
      features={[
        "Image gallery with zoom",
        "Variation selector (size, color, etc.)",
        "Stock availability indicator",
        "Product specifications",
        "Related products",
        "Add to cart with quantity",
        "Save to wishlist",
        "Share product",
      ]}
    />
  );
}