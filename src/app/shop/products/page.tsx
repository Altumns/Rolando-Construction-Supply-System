"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import Link from "next/link";
import { useProducts, useCategories, useProductStoreHydrated } from "@/lib/store/useProductStore";
import type { Product, ProductVariation } from "@/types/entities";
import { useCartActions, useCartStoreHydrated } from "@/lib/store/useCartStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency, cn } from "@/lib/utils";
import {
  Search,
  Grid,
  List,
  Package,
  Truck,
  Star,
  Loader2,
  ShoppingCart,
} from "lucide-react";

const categories = [
  { id: "all", name: "All Categories", icon: Package },
  { id: "cement", name: "Cement", icon: Package },
  { id: "steel", name: "Steel & Rebar", icon: Package },
  { id: "blocks", name: "Concrete Blocks", icon: Package },
  { id: "lumber", name: "Lumber", icon: Package },
  { id: "roofing-sheets", name: "Roofing", icon: Package },
  { id: "pipes", name: "Plumbing", icon: Package },
  { id: "wires", name: "Electrical", icon: Package },
  { id: "paints", name: "Paints", icon: Package },
  { id: "plywood", name: "Plywood", icon: Package },
  { id: "safety", name: "Safety Equipment", icon: Package },
  { id: "breakers", name: "Circuit Breakers", icon: Package },
];

const sortOptions = [
  { value: "featured", label: "Featured First" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
  { value: "newest", label: "Newest First" },
];

export default function ShopProducts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [debouncedSearch, setDebouncedSearch] = useState("");

  const hydrated = useProductStoreHydrated();
  const cartHydrated = useCartStoreHydrated();
  const allProducts = useProducts();
  const categoryList = useCategories();
  const { addItem } = useCartActions();
  const { toast } = useToast();

  // Debounce search
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter products
  const filteredProducts = useMemo(() => {
    let products: Product[] = allProducts;

    // Filter by category
    if (selectedCategory !== "all") {
      products = products.filter((p: Product) => p.categoryId === selectedCategory);
    }

    // Filter by search
    if (debouncedSearch) {
      const query = debouncedSearch.toLowerCase();
      products = products.filter(
        (p: Product) =>
          p.name.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query) ||
          p.tags.some((t: string) => t.toLowerCase().includes(query))
      );
    }

    // Filter only active products
    products = products.filter((p) => p.status === "active" && p.isActive);

    // Sort
    switch (sortBy) {
      case "price-asc":
        products = [...products].sort((a, b) => a.basePrice - b.basePrice);
        break;
      case "price-desc":
        products = [...products].sort((a, b) => b.basePrice - a.basePrice);
        break;
      case "name-asc":
        products = [...products].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        products = [...products].sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "newest":
        products = [...products].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case "featured":
      default:
        products = [...products].sort((a, b) => {
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          return a.sortOrder - b.sortOrder;
        });
        break;
    }

    return products;
  }, [allProducts, selectedCategory, debouncedSearch, sortBy]);

  // Pre-compute stock summaries for all filtered products from already-fetched allProducts
  const stockSummaries = useMemo(() => {
    const summaries: Record<string, { physical: number; reserved: number; available: number; threshold: number }> = {};
    // Create a map from allProducts for O(1) lookup
    const productMap = new Map(allProducts.map(p => [p.id, p]));
    filteredProducts.forEach((product) => {
      const productFromStore = productMap.get(product.id);
      if (productFromStore) {
        const totalStock = productFromStore.totalStock ?? productFromStore.variations.reduce((sum: number, v: ProductVariation) => sum + v.stock, 0);
        const totalReserved = productFromStore.totalReservedStock ?? productFromStore.variations.reduce((sum: number, v: ProductVariation) => sum + v.reservedStock, 0);
        summaries[product.id] = {
          physical: totalStock,
          reserved: totalReserved,
          available: totalStock - totalReserved,
          threshold: productFromStore.lowStockThreshold || 10,
        };
      }
    });
    return summaries;
  }, [allProducts, filteredProducts]);

  const getAvailableStock = (product: Product) => {
    return stockSummaries[product.id]?.available ?? product.availableStock ?? 0;
  };

  // Get stock status for customer-facing display (availability only, not exact quantities)
  const getStockStatus = (product: Product) => {
    const available = getAvailableStock(product);
    const threshold = stockSummaries[product.id]?.threshold || product.lowStockThreshold || 10;
    if (available <= 0) return { status: "out", label: "Out of Stock" };
    if (available <= threshold) return { status: "low", label: "Limited Stock" };
    return { status: "in", label: "In Stock" };
  };

  const handleAddToCart = (product: Product, variation: ProductVariation) => {
    const result = addItem({
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variationId: variation.id,
      variationName: variation.name,
      variationSku: variation.sku,
      unitPrice: variation.price,
      quantity: 1,
      unitName: product.unitName || "unit",
      image: variation.images?.[0] || product.images?.[0]?.url || product.mainImage || "",
    });

    if (result.success) {
      toast({
        title: "Added to Cart",
        description: `${product.name} (${variation.name || "default"}) has been added to your cart.`,
      });
    } else {
      toast({
        title: "Cannot Add to Cart",
        description: result.error || "Unable to add item to cart",
        variant: "destructive",
      });
    }
  };

  if (!hydrated || !cartHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Product Catalog</h1>
          <p className="text-muted-foreground mt-1">
            Browse our complete selection of construction materials and supplies
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Customer Website" inline size="sm" />
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            aria-label="Search products"
          />
        </div>

        {/* Category Filter */}
        <div className="w-full lg:w-48">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Sort & View */}
        <div className="flex items-center gap-2 lg:ml-auto">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex bg-muted rounded-lg p-1" role="group" aria-label="View mode">
            <Button
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""} found
        </span>
      </div>

      {/* Product Grid/List */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">No products found</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Try adjusting your search or filters
          </p>
        </div>
      ) : (
        <div
          className={cn(
            "space-y-4",
            viewMode === "grid"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
              : "space-y-3"
          )}
          role="list"
          aria-label="Products"
        >
          {filteredProducts.map((product) => {
            const defaultVariation = product.variations.find((v) => v.isDefault) || product.variations[0];
            const available = getAvailableStock(product);
            const inStock = available > 0;
            const isLowStock = available <= (product.lowStockThreshold || 10) && available > 0;
            const stockStatus = getStockStatus(product);

            if (viewMode === "grid") {
              return (
                <article
                  key={product.id}
                  className="group relative flex flex-col h-full bg-card border border-border rounded-xl overflow-hidden transition-shadow hover:shadow-md"
                  role="listitem"
                >
                  <Link href={`/shop/products/p/${product.id}`} className="block flex flex-col flex-1">
                    {/* Product Image - 4:3 aspect ratio with max height */}
                    <div className="relative bg-muted/30 overflow-hidden aspect-[4/3] max-h-[200px]">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Package className="w-12 h-12 text-muted-foreground/30" />
                      </div>

                      {/* Badges */}
                      <div className="absolute top-2 left-2 flex flex-col gap-1">
                        {product.isFeatured && (
                          <Badge variant="secondary" className="text-xs">
                            <Star className="w-3 h-3 mr-1" /> Featured
                          </Badge>
                        )}
                        {!inStock && (
                          <Badge variant="destructive" className="text-xs">
                            Out of Stock
                          </Badge>
                        )}
                        {isLowStock && inStock && (
                          <Badge variant="warning" className="text-xs">
                            Limited Stock
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Product Info */}
                    <div className="flex flex-col flex-1 p-4">
                      <div className="mb-2">
                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                          {categoryList.find((c) => c.id === product.categoryId)?.name || product.category}
                        </Badge>
                      </div>

                      <h3 className="font-medium text-base line-clamp-1 mb-1">
                        {product.name}
                      </h3>

                      {product.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3 flex-1">
                          {product.description}
                        </p>
                      )}

                      {/* Price and Stock Status Row */}
                      <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-border">
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-bold text-foreground">
                            {formatCurrency(defaultVariation?.price || product.basePrice)}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            / {product.unitName || "unit"}
                          </span>
                        </div>

                        {defaultVariation && defaultVariation.price !== product.basePrice && (
                          <span className="text-sm text-muted-foreground line-through">
                            {formatCurrency(product.basePrice)}
                          </span>
                        )}

                        <Badge
                          variant={stockStatus.status === "in" ? "success" : stockStatus.status === "low" ? "warning" : "destructive"}
                          className="text-xs capitalize flex-shrink-0"
                        >
                          {stockStatus.label}
                        </Badge>
                      </div>
                    </div>
                  </Link>

                  {/* Add to Cart Button - Fixed at bottom */}
                  <div className="p-4 pt-0 border-t border-border bg-card/50">
                    <Button
                      className="w-full gap-1"
                      size="sm"
                      disabled={!inStock}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleAddToCart(product, defaultVariation);
                      }}
                    >
                      {inStock ? (
                        <>
                          <ShoppingCart className="w-4 h-4" />
                          Add to Cart
                        </>
                      ) : (
                        <>
                          <Truck className="w-4 h-4" />
                          Out of Stock
                        </>
                      )}
                    </Button>
                  </div>
                </article>
              );
            }

            // List View
            return (
              <article
                key={product.id}
                className="group relative flex items-center gap-4 p-4 bg-card border border-border rounded-xl transition-shadow hover:shadow-sm"
                role="listitem"
              >
                <Link href={`/shop/products/p/${product.id}`} className="flex items-center gap-4 flex-1 min-w-0">
                  {/* Product Image - Compact square */}
                  <div className="relative w-24 h-24 flex-shrink-0 rounded-lg bg-muted/30 overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Package className="w-8 h-8 text-muted-foreground/30" />
                    </div>

                    {/* Badges for list view */}
                    <div className="absolute top-1 left-1 flex flex-col gap-0.5">
                      {product.isFeatured && (
                        <Badge variant="secondary" className="text-[10px]">
                          <Star className="w-2.5 h-2.5 mr-0.5" /> Featured
                        </Badge>
                      )}
                      {!inStock && (
                        <Badge variant="destructive" className="text-[10px]">
                          Out of Stock
                        </Badge>
                      )}
                      {isLowStock && inStock && (
                        <Badge variant="warning" className="text-[10px]">
                          Limited
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge variant="outline" className="text-xs whitespace-nowrap flex-shrink-0">
                        {categoryList.find((c) => c.id === product.categoryId)?.name || product.category}
                      </Badge>
                    </div>

                    <h3 className="font-medium text-base line-clamp-1">
                      {product.name}
                    </h3>

                    {product.description && (
                      <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">
                        {product.description}
                      </p>
                    )}
                  </div>

                  {/* Price and Stock Status */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-baseline gap-1 text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-lg font-bold text-foreground">
                          {formatCurrency(defaultVariation?.price || product.basePrice)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          / {product.unitName || "unit"}
                        </span>
                      </div>
                      {defaultVariation && defaultVariation.price !== product.basePrice && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatCurrency(product.basePrice)}
                        </span>
                      )}
                    </div>

                    <Badge
                      variant={stockStatus.status === "in" ? "success" : stockStatus.status === "low" ? "warning" : "destructive"}
                      className="text-xs capitalize whitespace-nowrap"
                    >
                      {stockStatus.label}
                    </Badge>
                  </div>

                  {/* Add to Cart Button - Aligned to right */}
                  <div className="flex-shrink-0 ml-2">
                    <Button
                      size="sm"
                      disabled={!inStock}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleAddToCart(product, defaultVariation);
                      }}
                      className="gap-1 h-9"
                    >
                      {inStock ? (
                        <>
                          <ShoppingCart className="w-4 h-4" />
                          <span className="hidden sm:inline">Add</span>
                        </>
                      ) : (
                        <>
                          <Truck className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination placeholder */}
      {filteredProducts.length > 20 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
          <div className="flex items-center gap-1">
            <Button variant="default" size="sm" className="w-8 h-8">
              1
            </Button>
            <Button variant="outline" size="sm" className="w-8 h-8">
              2
            </Button>
            <Button variant="outline" size="sm" className="w-8 h-8">
              3
            </Button>
          </div>
          <Button variant="outline" size="sm">
            Next
          </Button>
        </div>
      )}
    </div>
  );
}