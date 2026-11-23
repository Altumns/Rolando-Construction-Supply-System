"use client";

import * as React from "react";
import { useDebouncedCallback } from "use-debounce";
import { Search, Package, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useProductStore } from "@/lib/store/useProductStore";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Product, ProductVariation } from "@/types/entities";

interface ProductSearchResult {
  product: Product;
  variation: ProductVariation;
  availableStock: number;
}

interface ProductSearchProps {
  onAddToCart?: (product: {
    productId: string;
    productName: string;
    variationId?: string;
    variationName?: string;
    sku: string;
    unitPrice: number;
    quantity?: number;
  }) => void;
  className?: string;
}

export function ProductSearch({ onAddToCart, className }: ProductSearchProps) {
  const [query, setQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [searchResults, setSearchResults] = React.useState<ProductSearchResult[]>([]);

  const { searchProducts, getCategories } = useProductStore();
  const addToCart = usePOSStore((state) => state.addToCart);

  const categories = getCategories();

  const handleSelectResult = React.useCallback((result: typeof searchResults[0]) => {
    const _cartItem = addToCart({
      productId: result.product.id,
      productName: result.product.name,
      variationId: result.variation.id,
      variationName: result.variation.name,
      sku: result.variation.sku,
      unitPrice: result.variation.price,
      quantity: 1,
    });

    onAddToCart?.({
      productId: result.product.id,
      productName: result.product.name,
      variationId: result.variation.id,
      variationName: result.variation.name,
      sku: result.variation.sku,
      unitPrice: result.variation.price,
      quantity: 1,
    });

    setQuery("");
    setSearchResults([]);
    setIsDropdownOpen(false);
    setHighlightedIndex(-1);
  }, [addToCart, onAddToCart]);

  // Debounced search
  const debouncedSearch = useDebouncedCallback((searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const products = searchProducts(searchQuery);
    const results: ProductSearchResult[] = [];

    for (const product of products) {
      for (const variation of product.variations) {
        const availableStock = variation.stock - variation.reservedStock;
        if (availableStock > 0) {
          results.push({ product, variation, availableStock });
        }
      }
    }

    setSearchResults(results.slice(0, 20)); // Limit results
  }, 200);

  React.useEffect(() => {
    debouncedSearch(query);
  }, [query, debouncedSearch]);

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isDropdownOpen) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setHighlightedIndex((prev) => Math.min(prev + 1, searchResults.length - 1));
          break;
        case "ArrowUp":
          e.preventDefault();
          setHighlightedIndex((prev) => Math.max(prev - 1, -1));
          break;
        case "Enter":
          e.preventDefault();
          if (highlightedIndex >= 0 && searchResults[highlightedIndex]) {
            handleSelectResult(searchResults[highlightedIndex]);
          }
          break;
        case "Escape":
          setIsDropdownOpen(false);
          setHighlightedIndex(-1);
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isDropdownOpen, searchResults, highlightedIndex, handleSelectResult]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setIsDropdownOpen(true);
    setHighlightedIndex(-1);
  };

  const handleInputFocus = () => {
    if (query.trim() || searchResults.length > 0) {
      setIsDropdownOpen(true);
    }
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setQuery("");
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <Input
          placeholder="Search products by name or SKU..."
          value={query}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)}
          className="pl-10"
          autoComplete="off"
        />
        {query && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
            onClick={() => setQuery("")}
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <Button
          variant={selectedCategory === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => handleCategoryChange("all")}
          className="whitespace-nowrap"
        >
          All
        </Button>
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? "default" : "outline"}
            size="sm"
            onClick={() => handleCategoryChange(category.id)}
            className="whitespace-nowrap"
          >
            {category.name}
          </Button>
        ))}
      </div>

      {/* Search Results Dropdown */}
      {isDropdownOpen && searchResults.length > 0 && (
        <div className="absolute z-50 w-full max-h-96 bg-popover border border-border rounded-md shadow-lg overflow-hidden">
          <ScrollArea className="h-[300px]">
            <div className="p-1">
              {searchResults.map((result, index) => (
                <button
                  key={`${result.product.id}-${result.variation.id}`}
                  onClick={() => handleSelectResult(result)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors",
                    highlightedIndex === index ? "bg-accent" : "hover:bg-accent"
                  )}
                  tabIndex={-1}
                >
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <Package className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{result.product.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{result.variation.sku}</p>
                    {result.variation.name !== "default" && (
                      <p className="text-xs text-muted-foreground truncate">{result.variation.name}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <CurrencyDisplay amount={result.variation.price} showSymbol={true} smartDecimals={true} />
                    <Badge
                      variant={result.availableStock <= 5 ? "destructive" : result.availableStock <= 10 ? "warning" : "default"}
                      className="text-xs"
                    >
                      {result.availableStock} in stock
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Empty State / No Results */}
      {isDropdownOpen && query.trim() && searchResults.length === 0 && (
        <div className="absolute z-50 w-full bg-popover border border-border rounded-md shadow-lg p-4">
          <div className="flex flex-col items-center gap-2 text-center text-muted-foreground">
            <AlertCircle className="h-8 w-8" />
            <p className="text-sm">No products found</p>
            <p className="text-xs">Try a different search term or category</p>
          </div>
        </div>
      )}

      {/* Simulated Badge */}
      <SimulatedBadge feature="Product Search" inline={true} size="sm" />
    </div>
  );
}

export default ProductSearch;