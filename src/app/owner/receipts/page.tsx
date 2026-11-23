"use client";

import * as React from "react";
import { Download, Search, Printer, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { formatDateTime } from "@/lib/utils";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { ReceiptPreviewModal } from "@/components/pos/ReceiptPreviewModal";

type ReceiptStatus = "completed" | "pending-sync" | "voided";

const STATUS_CONFIG: Record<ReceiptStatus, { label: string; variant: "default" | "success" | "warning" | "destructive" | "secondary" }> = {
  completed: { label: "Completed", variant: "success" },
  "pending-sync": { label: "Pending Sync", variant: "warning" },
  voided: { label: "Voided", variant: "destructive" },
};

export default function ReceiptsPage() {
  const { getOrders } = usePOSStore();

  const [filters, setFilters] = React.useState({
    search: "",
    status: "" as ReceiptStatus | "",
    startDate: "",
    endDate: "",
    registerId: "",
  });
  const [sortConfig, setSortConfig] = React.useState<{ key: string; direction: "asc" | "desc" }>({
    key: "createdAt",
    direction: "desc",
  });
  const [selectedOrder, setSelectedOrder] = React.useState<string | null>(null);

  const filteredOrders = getOrders({
    status: filters.status || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    registerId: filters.registerId || undefined,
  }).filter((order) => {
    if (!filters.search) return true;
    const query = filters.search.toLowerCase();
    return (
      order.orderNumber.toLowerCase().includes(query) ||
      order.customerName?.toLowerCase().includes(query) ||
      order.cashierName.toLowerCase().includes(query)
    );
  });

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    const aVal = a[sortConfig.key as keyof typeof a];
    const bVal = b[sortConfig.key as keyof typeof b];
    if (aVal === undefined && bVal === undefined) return 0;
    if (aVal === undefined || aVal === null) return sortConfig.direction === "asc" ? 1 : -1;
    if (bVal === undefined || bVal === null) return sortConfig.direction === "asc" ? -1 : 1;
    const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortConfig.direction === "asc" ? comparison : -comparison;
  });

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleViewReceipt = (orderId: string) => {
    setSelectedOrder(orderId);
  };

  const handleExportCSV = () => {
    const headers = ["Order Number", "Date", "Cashier", "Register", "Customer", "Status", "Total", "Payment Methods"];
    const rows = sortedOrders.map((order) => [
      order.orderNumber,
      formatDateTime(order.createdAt),
      order.cashierName,
      order.registerName,
      order.customerName || "",
      STATUS_CONFIG[order.status as ReceiptStatus]?.label || order.status,
      order.totalAmount.toString(),
      order.payments.map((p) => `${p.method}: ${p.amount}`).join("; "),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipts-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Receipts</h1>
          <p className="text-muted-foreground">View and manage all POS receipts</p>
        </div>
        <Button variant="outline" onClick={handleExportCSV} className="gap-1">
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 p-4 bg-card border border-border rounded-lg">
        <div className="flex-1">
          <Label className="text-sm font-medium">Search</Label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search order #, customer, cashier..."
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              className="pl-10"
            />
          </div>
        </div>
        <div className="w-full sm:w-40">
          <Label className="text-sm font-medium">Status</Label>
          <Select value={filters.status} onValueChange={(v) => setFilters((prev) => ({ ...prev, status: v as ReceiptStatus }))}>
            <SelectTrigger>
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="pending-sync">Pending Sync</SelectItem>
              <SelectItem value="voided">Voided</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-40">
          <Label className="text-sm font-medium">Date From</Label>
          <Input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
            className="mt-1 text-sm"
          />
        </div>
        <div className="w-full sm:w-40">
          <Label className="text-sm font-medium">Date To</Label>
          <Input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
            className="mt-1 text-sm"
          />
        </div>
      </div>

      {/* Receipts Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <Table>
          <TableCaption className="text-sm font-medium text-muted-foreground p-4">
            {sortedOrders.length} receipt{sortedOrders.length !== 1 ? "s" : ""} found
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-left font-medium"
                  onClick={() => handleSort("orderNumber")}
                >
                  Order #
                  {sortConfig.key === "orderNumber" && (
                    <span className="ml-1">{sortConfig.direction === "asc" ? "▲" : "▼"}</span>
                  )}
                </Button>
              </TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-left font-medium"
                  onClick={() => handleSort("createdAt")}
                >
                  Date
                  {sortConfig.key === "createdAt" && (
                    <span className="ml-1">{sortConfig.direction === "asc" ? "▲" : "▼"}</span>
                  )}
                </Button>
              </TableHead>
              <TableHead>Cashier</TableHead>
              <TableHead>Register</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-right font-medium"
                  onClick={() => handleSort("totalAmount")}
                >
                  Total
                  {sortConfig.key === "totalAmount" && (
                    <span className="ml-1">{sortConfig.direction === "asc" ? "▲" : "▼"}</span>
                  )}
                </Button>
              </TableHead>
              <TableHead>Payments</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  No receipts found
                </TableCell>
              </TableRow>
            ) : (
              sortedOrders.map((order) => {
                const statusConfig = STATUS_CONFIG[order.status as ReceiptStatus] || { label: order.status, variant: "secondary" };
                const paymentMethods = order.payments.map((p) => p.method).join(", ");

                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono font-medium">{order.orderNumber}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(order.createdAt)}</TableCell>
                    <TableCell>{order.cashierName}</TableCell>
                    <TableCell className="font-mono text-xs">{order.registerName}</TableCell>
                    <TableCell className="max-w-xs truncate">{order.customerName || "Walk-in"}</TableCell>
                    <TableCell>
                      <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      <CurrencyDisplay amount={order.totalAmount} showSymbol={true} smartDecimals={true} />
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate">{paymentMethods}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => handleViewReceipt(order.id)}
                          title="View Receipt"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => window.print()}
                          title="Print"
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Receipt Preview Modal */}
      <ReceiptPreviewModal
        open={!!selectedOrder}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
        order={selectedOrder ? sortedOrders.find((o) => o.id === selectedOrder) || null : null}
      />

      <SimulatedBadge feature="Receipt History" inline={true} size="sm" className="mx-auto mt-4" />
    </div>
  );
}