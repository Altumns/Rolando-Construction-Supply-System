"use client";

import { useProductStore } from "@/lib/store/useProductStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Search, Plus, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function AssistantProducts() {
  const { products, categories } = useProductStore();
  const { can } = usePermissions();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "price" | "stock" | "category">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const canManageProducts = can("manage_products");

  // Filter products
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      let aVal: string | number, bVal: string | number;
      switch (sortBy) {
        case "name":
          aVal = a.name;
          bVal = b.name;
          break;
        case "price":
          aVal = a.basePrice;
          bVal = b.basePrice;
          break;
        case "stock":
          aVal = a.totalStock ?? 0;
          bVal = b.totalStock ?? 0;
          break;
        case "category":
          aVal = a.category ?? "";
          bVal = b.category ?? "";
          break;
      }
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const getSortIcon = (field: typeof sortBy) => {
    if (sortBy !== field) return <ChevronDown className="w-4 h-4 text-muted-foreground" />;
    return sortOrder === "asc" ? (
      <ChevronUp className="w-4 h-4 text-primary" />
    ) : (
      <ChevronDown className="w-4 h-4 text-primary" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Products</h1>
          <p className="text-muted-foreground">View and manage product catalog</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
          {canManageProducts && (
            <Button asChild>
              <a href="/assistant/products/new">
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="flex h-10 w-48 items-center px-3 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Product Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle>Product List ({filteredProducts.length} of {products.length})</CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Sort by:</span>
              <div className="flex items-center gap-1 border border-input rounded-md">
                {(["name", "price", "stock", "category"] as const).map((field) => (
                  <button
                    key={field}
                    onClick={() => handleSort(field)}
                    className={cn(
                      "px-3 py-1.5 text-sm transition-colors",
                      sortBy === field ? "bg-primary/10 text-primary" : "hover:bg-accent"
                    )}
                  >
                    <span className="capitalize">{field}</span>
                    {getSortIcon(field)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Product</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Category</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">SKU</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Price</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Stock</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-muted-foreground">
                      No products found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{product.name}</p>
                          {product.variations.length > 1 && (
                            <p className="text-xs text-muted-foreground">
                              {product.variations.length} variations
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-sm">
                        <Badge variant="outline">{product.category}</Badge>
                      </td>
                      <td className="p-3 text-sm font-mono">{product.sku}</td>
                      <td className="p-3 text-right font-medium">
                        {formatCurrency(product.basePrice)}
                      </td>
                      <td className="p-3 text-right">
                        <span className={cn("font-medium", (product.totalStock ?? 0) <= product.lowStockThreshold && "text-destructive")}>
                          {product.totalStock ?? 0}
                        </span>
                        {(product.totalStock ?? 0) <= product.lowStockThreshold && (
                          <Badge variant="destructive" className="ml-1 text-xs">
                            Low
                          </Badge>
                        )}
                      </td>
                      <td className="p-3">
                        <Badge variant={product.isActive ? "default" : "secondary"}>
                          {product.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}