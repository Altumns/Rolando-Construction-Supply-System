"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useProductStoreHydrated } from "@/lib/store/useProductStore";
import { useInventoryStore, useInventoryStoreHydrated } from "@/lib/store/useInventoryStore";
import { Product, Category } from "@/types/entities";
import { ChevronDown, ChevronUp, Package, Warehouse } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

const ITEMS_PER_PAGE = 20;

interface InventoryProductTableProps {
  products: Product[];
  categories: Category[];
  onStockIn?: (productId: string, variationId?: string) => void;
  onStockOut?: (productId: string, variationId?: string) => void;
  onAdjustment?: (productId: string, variationId?: string) => void;
}

export function InventoryProductTable({
  products,
  categories,
  onStockIn,
  onStockOut,
  onAdjustment,
}: InventoryProductTableProps) {
  const productHydrated = useProductStoreHydrated();
  const inventoryHydrated = useInventoryStoreHydrated();
  const [isHydrated, setIsHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: hydration state initialization */
  useEffect(() => {
    if (productHydrated && inventoryHydrated) {
      setIsHydrated(true);
    }
  }, [productHydrated, inventoryHydrated]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "name",
    direction: "asc",
  });
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const getProductStockSummary = useInventoryStore((state) => state.getProductStockSummary);

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      let aVal: string | number, bVal: string | number;

      switch (sortConfig.key) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "sku":
          aVal = a.sku.toLowerCase();
          bVal = b.sku.toLowerCase();
          break;
        case "stock":
          aVal = a.availableStock ?? 0;
          bVal = b.availableStock ?? 0;
          break;
        case "price":
          aVal = a.basePrice;
          bVal = b.basePrice;
          break;
        default:
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
      }

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [products, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const toggleRow = (productId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const getStockStatus = (product: Product) => {
    const available = product.availableStock ?? 0;
    if (available <= 0) return "out-of-stock";
    if (available <= product.lowStockThreshold) return "low-stock";
    return "in-stock";
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "success" | "destructive" | "warning"> = {
      "in-stock": "success",
      "low-stock": "warning",
      "out-of-stock": "destructive",
    };
    return variants[status] || "default";
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    return category?.name || categoryId;
  };

  const totalPages = Math.ceil(sortedProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = sortedProducts.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-border overflow-hidden animate-pulse">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8">Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Available Stock</TableHead>
                <TableHead className="text-right">Reserved</TableHead>
                <TableHead className="text-right">Physical</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-center">Threshold</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium"><div className="h-4 bg-muted rounded w-3/4" /></TableCell>
                  <TableCell className="text-muted-foreground font-mono"><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
                  <TableCell className="text-right font-mono"><div className="h-4 bg-muted rounded w-1/4" /></TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground"><div className="h-4 bg-muted rounded w-1/4" /></TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground"><div className="h-4 bg-muted rounded w-1/4" /></TableCell>
                  <TableCell className="text-right font-mono"><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
                  <TableCell className="text-center font-mono"><div className="h-4 bg-muted rounded w-1/4" /></TableCell>
                  <TableCell className="text-center"><div className="h-5 bg-muted rounded w-1/4 mx-auto" /></TableCell>
                  <TableCell className="text-right"><div className="h-8 bg-muted rounded w-32 mx-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="cursor-pointer">
              <TableHead onClick={() => handleSort("name")} className="w-8">
                <span className="flex items-center gap-1">
                  Name
                  {sortConfig.key === "name" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </span>
              </TableHead>
              <TableHead onClick={() => handleSort("sku")}>SKU</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right" onClick={() => handleSort("stock")}>
                <span className="flex items-center justify-end gap-1">
                  Available Stock
                  {sortConfig.key === "stock" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </span>
              </TableHead>
              <TableHead className="text-right">Reserved</TableHead>
              <TableHead className="text-right">Physical</TableHead>
              <TableHead className="text-right" onClick={() => handleSort("price")}>
                <span className="flex items-center justify-end gap-1">
                  Price
                  {sortConfig.key === "price" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </span>
              </TableHead>
              <TableHead className="text-center">Threshold</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedProducts.length > 0 ? (
              paginatedProducts.map((product) => {
                const summary = getProductStockSummary(product.id);
                const physical = summary?.physical ?? product.totalStock ?? 0;
                const reserved = summary?.reserved ?? product.totalReservedStock ?? 0;
                const available = summary?.available ?? product.availableStock ?? 0;
                const threshold = summary?.threshold ?? product.lowStockThreshold;
                const status = getStockStatus(product);
                const isExpanded = expandedRows.has(product.id);

                return (
                  <React.Fragment key={product.id}>
                    <TableRow>
                      <TableCell className="font-medium">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleRow(product.id)}
                          className="h-6 w-6 p-0 mr-2"
                          aria-label={isExpanded ? "Collapse" : "Expand"}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                        {product.name}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono">{product.sku}</TableCell>
                      <TableCell>{getCategoryName(product.categoryId)}</TableCell>
                      <TableCell className="text-right font-mono">
                        <span className={cn(
                          status === "out-of-stock" && "text-destructive",
                          status === "low-stock" && "text-warning",
                          status === "in-stock" && "text-success"
                        )}>
                          {available}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">{reserved}</TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">{physical}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(product.basePrice)}</TableCell>
                      <TableCell className="text-center font-mono">{threshold}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={getStatusBadge(status)}>
                          {status.replace("-", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {onStockIn && (
                            <Button variant="outline" size="sm" onClick={() => onStockIn(product.id)}>
                              <Package className="w-3 h-3 mr-1" />
                              In
                            </Button>
                          )}
                          {onStockOut && available > 0 && (
                            <Button variant="outline" size="sm" onClick={() => onStockOut(product.id)}>
                              <Package className="w-3 h-3 mr-1" />
                              Out
                            </Button>
                          )}
                          {onAdjustment && (
                            <Button variant="ghost" size="sm" onClick={() => onAdjustment(product.id)}>
                              <Warehouse className="w-3 h-3 mr-1" />
                              Adjust
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Variation Rows */}
                    {isExpanded && product.variations.length > 1 && (
                      <TableRow>
                        <TableCell colSpan={10} className="p-0">
                          <div className="bg-muted/50 border-t border-border">
                            <Table className="text-sm">
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-8"></TableHead>
                                  <TableHead>Variation</TableHead>
                                  <TableHead>SKU</TableHead>
                                  <TableHead className="text-right">Available</TableHead>
                                  <TableHead className="text-right">Reserved</TableHead>
                                  <TableHead className="text-right">Physical</TableHead>
                                  <TableHead className="text-right">Price</TableHead>
                                  <TableHead className="text-right">Cost</TableHead>
                                  <TableHead></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {product.variations.map((variation) => (
                                  <TableRow key={variation.id}>
                                    <TableCell></TableCell>
                                    <TableCell className="font-medium">{variation.name} {variation.isDefault && "(Default)"}</TableCell>
                                    <TableCell className="text-muted-foreground font-mono">{variation.sku}</TableCell>
                                    <TableCell className="text-right font-mono text-success">{variation.stock - variation.reservedStock}</TableCell>
                                    <TableCell className="text-right font-mono text-warning">{variation.reservedStock}</TableCell>
                                    <TableCell className="text-right font-mono">{variation.stock}</TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(variation.price)}</TableCell>
                                    <TableCell className="text-right font-mono text-muted-foreground">{formatCurrency(variation.cost || 0)}</TableCell>
                                    <TableCell className="text-right">
                                      <div className="flex items-center justify-end gap-1">
                                        {onStockIn && (
                                          <Button variant="outline" size="sm" onClick={() => onStockIn(product.id, variation.id)}>
                                            <Package className="w-3 h-3 mr-1" />
                                            In
                                          </Button>
                                        )}
                                        {onStockOut && variation.stock - variation.reservedStock > 0 && (
                                          <Button variant="outline" size="sm" onClick={() => onStockOut(product.id, variation.id)}>
                                            <Package className="w-3 h-3 mr-1" />
                                            Out
                                          </Button>
                                        )}
                                        {onAdjustment && (
                                          <Button variant="ghost" size="sm" onClick={() => onAdjustment(product.id, variation.id)}>
                                            <Warehouse className="w-3 h-3 mr-1" />
                                            Adjust
                                          </Button>
                                        )}
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No products found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, sortedProducts.length)} of {sortedProducts.length} products
          </p>
        </div>
      )}
    </div>
  );
}