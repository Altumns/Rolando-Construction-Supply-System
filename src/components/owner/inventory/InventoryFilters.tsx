"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Category } from "@/types/entities";
import { Search, X } from "lucide-react";

interface InventoryFiltersProps {
  categories: Category[];
  onFiltersChange: (filters: {
    search: string;
    categoryId: string;
    stockStatus: "all" | "in-stock" | "low-stock" | "out-of-stock";
    sortBy: "name" | "sku" | "stock" | "price";
    sortOrder: "asc" | "desc";
  }) => void;
}

export function InventoryFilters({ categories, onFiltersChange }: InventoryFiltersProps) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [stockStatus, setStockStatus] = useState<"all" | "in-stock" | "low-stock" | "out-of-stock">("all");
  const [sortBy, setSortBy] = useState<"name" | "sku" | "stock" | "price">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    onFiltersChange({ search: value, categoryId, stockStatus, sortBy, sortOrder });
  }, [categoryId, stockStatus, sortBy, sortOrder, onFiltersChange]);

  const handleCategoryChange = useCallback((value: string) => {
    setCategoryId(value);
    onFiltersChange({ search, categoryId: value, stockStatus, sortBy, sortOrder });
  }, [search, stockStatus, sortBy, sortOrder, onFiltersChange]);

  const handleStockStatusChange = useCallback((value: "all" | "in-stock" | "low-stock" | "out-of-stock") => {
    setStockStatus(value);
    onFiltersChange({ search, categoryId, stockStatus: value, sortBy, sortOrder });
  }, [search, categoryId, sortBy, sortOrder, onFiltersChange]);

  const handleSortByChange = useCallback((value: "name" | "sku" | "stock" | "price") => {
    setSortBy(value);
    onFiltersChange({ search, categoryId, stockStatus, sortBy: value, sortOrder });
  }, [search, categoryId, stockStatus, sortOrder, onFiltersChange]);

  const handleSortOrderChange = useCallback((value: "asc" | "desc") => {
    setSortOrder(value);
    onFiltersChange({ search, categoryId, stockStatus, sortBy, sortOrder: value });
  }, [search, categoryId, stockStatus, sortBy, onFiltersChange]);

  const hasActiveFilters = search || categoryId || stockStatus !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategoryId("");
    setStockStatus("all");
    setSortBy("name");
    setSortOrder("asc");
    onFiltersChange({ search: "", categoryId: "", stockStatus: "all", sortBy: "name", sortOrder: "asc" });
  };

  return (
    <div className="flex flex-col sm:flex-row gap-4 p-4 bg-background border border-border rounded-lg">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-10"
          aria-label="Search products"
        />
      </div>

      {/* Category Filter */}
      <div className="w-full sm:w-[180px]">
        <Select value={categoryId} onValueChange={handleCategoryChange}>
          <SelectTrigger className="w-full" aria-label="Filter by category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stock Status Filter */}
      <div className="w-full sm:w-[160px]">
        <Select value={stockStatus} onValueChange={handleStockStatusChange}>
          <SelectTrigger className="w-full" aria-label="Filter by stock status">
            <SelectValue placeholder="All Stock Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="in-stock">In Stock</SelectItem>
            <SelectItem value="low-stock">Low Stock</SelectItem>
            <SelectItem value="out-of-stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sort By */}
      <div className="w-full sm:w-[160px]">
        <Select value={sortBy} onValueChange={handleSortByChange}>
          <SelectTrigger className="w-full" aria-label="Sort by">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="sku">SKU</SelectItem>
            <SelectItem value="stock">Stock</SelectItem>
            <SelectItem value="price">Price</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sort Order */}
      <div className="w-full sm:w-[120px]">
        <Select value={sortOrder} onValueChange={handleSortOrderChange}>
          <SelectTrigger className="w-full" aria-label="Sort order">
            <SelectValue placeholder="Order" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">Ascending</SelectItem>
            <SelectItem value="desc">Descending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="icon" onClick={clearFilters} aria-label="Clear all filters">
          <X className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}