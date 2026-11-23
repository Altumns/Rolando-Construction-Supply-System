"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow, parseISO } from "date-fns";
import { useStockMovements } from "@/lib/store/useInventoryStore";
import { useProducts } from "@/lib/store/useProductStore";
import { StockMovement } from "@/types/entities";
import { Download, X } from "lucide-react";
import { format } from "date-fns";

const MOVEMENT_TYPES = [
  { value: "in", label: "Stock In" },
  { value: "out", label: "Stock Out" },
  { value: "adjustment", label: "Adjustment" },
  { value: "reservation", label: "Reservation" },
  { value: "release", label: "Release" },
] as const;

const ITEMS_PER_PAGE = 25;

export function StockMovementTable() {
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    productId: "",
    types: [] as StockMovement["type"][],
  });
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: keyof StockMovement; direction: "asc" | "desc" }>({
    key: "createdAt",
    direction: "desc",
  });

  const allProducts = useProducts({});
  const products = allProducts.filter((p) => p.status === "active");
  const allMovements = useStockMovements({
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    productId: filters.productId || undefined,
    type: filters.types.length === 1 ? filters.types[0] : undefined,
  });

  // Filter by multiple types
  const filteredMovements = useMemo(() => {
    let movements = allMovements;
    if (filters.types.length > 0) {
      movements = movements.filter((m) => filters.types.includes(m.type));
    }
    // Sort
    movements = [...movements].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
    return movements;
  }, [allMovements, filters.types, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(filteredMovements.length / ITEMS_PER_PAGE);
  const paginatedMovements = filteredMovements.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleSort = (key: keyof StockMovement) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleExport = () => {
    const headers = [
      "Date",
      "Type",
      "Product",
      "Variation",
      "Quantity",
      "Previous Stock",
      "New Stock",
      "Reserved Before",
      "Reserved After",
      "Reason",
      "Reference",
      "Performed By",
    ];

    const rows = filteredMovements.map((m) => [
      format(new Date(m.createdAt), "yyyy-MM-dd HH:mm"),
      m.type,
      m.productName,
      m.variationId || "Default",
      m.quantity.toString(),
      m.previousStock.toString(),
      m.newStock.toString(),
      (m.previousReservedStock ?? 0).toString(),
      (m.newReservedStock ?? 0).toString(),
      m.reason,
      m.referenceId || "",
      m.performedByName,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `stock-movements-${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
  };

  const hasActiveFilters = filters.startDate || filters.endDate || filters.productId || filters.types.length > 0;

  const clearFilters = () => {
    setFilters({ startDate: "", endDate: "", productId: "", types: [] });
    setPage(1);
  };

  const getTypeBadge = (type: StockMovement["type"]) => {
    const variants: Record<StockMovement["type"], "default" | "success" | "destructive" | "warning" | "secondary"> = {
      in: "success",
      out: "destructive",
      adjustment: "warning",
      reservation: "secondary",
      release: "default",
      transfer: "default",
      count: "default",
    };
    return variants[type] || "default";
  };

  const getQuantityClass = (type: StockMovement["type"]) => {
    switch (type) {
      case "in":
        return "text-success";
      case "out":
        return "text-destructive";
      case "adjustment":
        return "text-warning";
      case "reservation":
      case "release":
        return "text-secondary";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 p-4 bg-background border border-border rounded-lg">
        <div className="flex-1 min-w-[200px]">
          <Label htmlFor="productSearch">Product</Label>
          <Select value={filters.productId} onValueChange={(value) => setFilters((f) => ({ ...f, productId: value }))}>
            <SelectTrigger id="productSearch">
              <SelectValue placeholder="All Products" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Products</SelectItem>
              {products.map((product) => (
                <SelectItem key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-[180px]">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
          />
        </div>

        <div className="flex-1 min-w-[180px]">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
          />
        </div>

        <div className="flex-1 min-w-[160px]">
          <Label>Type</Label>
          <Select
            value={filters.types.join(",")}
            onValueChange={(value) => setFilters((f) => ({ ...f, types: value ? value.split(",") as StockMovement["type"][] : [] }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Types</SelectItem>
              {MOVEMENT_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end gap-2">
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="icon" onClick={clearFilters} aria-label="Clear filters">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <th className="cursor-pointer" onClick={() => handleSort("createdAt")}>
                Date
              </th>
              <th>Type</th>
              <th className="cursor-pointer" onClick={() => handleSort("productName")}>
                Product
              </th>
              <th>Variation</th>
              <th className="text-right cursor-pointer" onClick={() => handleSort("quantity")}>
                Qty
              </th>
              <th className="text-right">Prev Stock</th>
              <th className="text-right">New Stock</th>
              <th className="text-right">Reserved Before</th>
              <th className="text-right">Reserved After</th>
              <th>Reason</th>
              <th>Reference</th>
              <th>Performed By</th>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedMovements.length > 0 ? (
              paginatedMovements.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell className="text-sm">
                    {formatDistanceToNow(parseISO(movement.createdAt), { addSuffix: true })}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getTypeBadge(movement.type)}>
                      {movement.type.charAt(0).toUpperCase() + movement.type.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">{movement.productName}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {movement.variationId ? "Variation" : "Default"}
                  </TableCell>
                  <TableCell className={"text-right font-mono " + getQuantityClass(movement.type)}>
                    {movement.quantity > 0 ? "+" : ""}{movement.quantity}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">{movement.previousStock}</TableCell>
                  <TableCell className="text-right text-sm">{movement.newStock}</TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">{movement.previousReservedStock}</TableCell>
                  <TableCell className="text-right text-sm">{movement.newReservedStock}</TableCell>
                  <TableCell className="text-sm max-w-[200px] truncate">{movement.reason}</TableCell>
                  <TableCell className="text-sm text-muted-foreground font-mono">{movement.referenceId || "-"}</TableCell>
                  <TableCell className="text-sm">{movement.performedByName}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={13} className="text-center py-8 text-muted-foreground">
                  No stock movements found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setPage((p) => Math.max(1, p - 1));
                }}
              />
            </PaginationItem>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5) {
                if (page > 3 && page < totalPages - 2) {
                  pageNum = page - 3 + i;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 5 + i;
                }
              }
              return (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    href="#"
                    isActive={page === pageNum}
                    onClick={(e) => {
                      e.preventDefault();
                      setPage(pageNum);
                    }}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              );
            })}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setPage((p) => Math.min(totalPages, p + 1));
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <p className="text-sm text-muted-foreground text-center">
        Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, filteredMovements.length)} of {filteredMovements.length} movements
      </p>
    </div>
  );
}