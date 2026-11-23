"use client";

import * as React from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, MoreHorizontal, Download } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { formatCurrency, formatDateTime, formatDate } from "@/lib/utils";
import { UnifiedSale } from "@/lib/store/usePOSStore";
import { POSOrderStatus } from "@/types/entities";
import { ReceiptPreviewModal } from "@/components/pos/ReceiptPreviewModal";
import { useToast } from "@/components/ui/use-toast";

interface SalesHistoryTableProps {
  sales: UnifiedSale[];
  mode: "owner" | "assistant";
  isLoading?: boolean;
  onSaleClick?: (sale: UnifiedSale) => void;
  initialPageSize?: number;
  onExport?: (sales: UnifiedSale[]) => void;
}

interface SortConfig {
  key: keyof UnifiedSale | "date" | "totalAmount" | "customerName" | "status" | "source";
  direction: "asc" | "desc";
}

const STATUS_BADGE_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  completed: "success",
  "pending-sync": "warning",
  voided: "destructive",
  refunded: "secondary",
  pending: "warning",
  approved: "success",
  preparing: "default",
  ready: "success",
  delivered: "success",
  cancelled: "destructive",
};

const SOURCE_BADGE_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  pos: "default",
  online: "secondary",
};

function SortIcon({ key, sortConfig }: { key: SortConfig["key"]; sortConfig: SortConfig }) {
  if (sortConfig.key !== key) {
    return <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />;
  }
  return sortConfig.direction === "asc" ? (
    <ChevronUp className="h-4 w-4" />
  ) : (
    <ChevronDown className="h-4 w-4" />
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant = STATUS_BADGE_VARIANTS[status] || "default";
  const label = status.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase());
  return <Badge variant={variant} className="text-xs">{label}</Badge>;
}

function SourceBadge({ source }: { source: string }) {
  const variant = SOURCE_BADGE_VARIANTS[source] || "default";
  const label = source === "pos" ? "POS" : "Online";
  return <Badge variant={variant} className="text-xs">{label}</Badge>;
}

function SaleDetailModal({
  sale,
  open,
  onClose,
  _mode,
}: {
  sale: UnifiedSale;
  open: boolean;
  onClose: () => void;
  _mode: "owner" | "assistant";
}) {
  // For POS orders, use the existing ReceiptPreviewModal
  // For online orders, we'd show a different detail view (Phase 6)
  if (sale.source === "pos") {
    // Convert UnifiedSale to POSOrder format for ReceiptPreviewModal
    const posOrder = {
      id: sale.id,
      orderNumber: sale.orderNumber,
      registerId: sale.registerId || "",
      registerName: sale.registerName || "",
      cashierId: sale.cashierId || "",
      cashierName: sale.cashierName || "",
      customerId: sale.customerId,
      customerName: sale.customerName,
      items: sale.items,
      status: sale.status as POSOrderStatus,
      subtotal: sale.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
      discountAmount: sale.items.reduce((sum, item) => sum + item.discountAmount, 0),
      discountType: sale.items[0]?.discountType,
      discountValue: sale.items[0]?.discountValue || 0,
      taxAmount: sale.items.reduce((sum, item) => {
        const taxable = item.unitPrice * item.quantity - item.discountAmount;
        return sum + taxable * 0.12;
      }, 0),
      totalAmount: sale.totalAmount,
      payments: sale.payments,
      paidAmount: sale.payments.reduce((sum, p) => sum + p.amount, 0),
      changeAmount: Math.max(0, sale.payments.reduce((sum, p) => sum + p.amount, 0) - sale.totalAmount),
      isOffline: sale.isOffline ?? false,
      syncedAt: sale.isOffline ? undefined : sale.date,
      idempotencyKey: sale.idempotencyKey,
      createdAt: sale.date,
      updatedAt: sale.date,
      posSettings: {
        businessName: "Rolando Construction Supply",
        businessAddress: "123 Main St, Manila",
        businessPhone: "+63 2 123 4567",
        taxRate: 12,
        footerMessage: "Thank you for shopping at RCS!",
        showLogo: true,
        showVatBreakdown: true,
      },
    };

    return (
      <ReceiptPreviewModal
        open={open}
        onOpenChange={onClose}
        order={posOrder}
      />
    );
  }

  // Online order detail view (placeholder for Phase 6)
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Order Details</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Online order details will be available in Phase 6.
        </p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Order #:</span>
            <span className="font-mono">{sale.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>{formatDateTime(sale.date)}</span>
          </div>
          <div className="flex justify-between">
            <span>Customer:</span>
            <span>{sale.customerName || "Guest"}</span>
          </div>
          <div className="flex justify-between">
            <span>Status:</span>
            <Badge variant={STATUS_BADGE_VARIANTS[sale.status] || "default"} className="text-xs">
              {sale.status.replace("-", " ")}
            </Badge>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Total:</span>
            <CurrencyDisplay amount={sale.totalAmount} />
          </div>
        </div>
        <Button className="w-full mt-4" onClick={onClose}>Close</Button>
      </div>
    </div>
  );
}

export function SalesHistoryTable({
  sales,
  mode,
  isLoading = false,
  onSaleClick,
  initialPageSize = 15,
  onExport,
}: SalesHistoryTableProps) {
  const [sortConfig, setSortConfig] = React.useState<SortConfig>({ key: "date", direction: "desc" });
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(initialPageSize);
  const [selectedSale, setSelectedSale] = React.useState<UnifiedSale | null>(null);
  const [showReceipt, setShowReceipt] = React.useState(false);
  const { toast } = useToast();

  // Sort sales
  const sortedSales = React.useMemo(() => {
    return [...sales].sort((a, b) => {
      const { key, direction } = sortConfig;
      let aVal: string | number;
      let bVal: string | number;

      switch (key) {
        case "date":
          aVal = new Date(a.date).getTime();
          bVal = new Date(b.date).getTime();
          break;
        case "totalAmount":
          aVal = a.totalAmount;
          bVal = b.totalAmount;
          break;
        case "customerName":
          aVal = a.customerName?.toLowerCase() || "";
          bVal = b.customerName?.toLowerCase() || "";
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "source":
          aVal = a.source;
          bVal = b.source;
          break;
        default:
          aVal = a[key as keyof UnifiedSale] as string | number;
          bVal = b[key as keyof UnifiedSale] as string | number;
      }

      if (aVal < bVal) return direction === "asc" ? -1 : 1;
      if (aVal > bVal) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [sales, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(sortedSales.length / pageSize);
  const paginatedSales = sortedSales.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (key: SortConfig["key"]) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
    setCurrentPage(1);
  };

  const handleRowClick = (sale: UnifiedSale) => {
    if (onSaleClick) {
      onSaleClick(sale);
    }
    setSelectedSale(sale);
    setShowReceipt(true);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const handleExport = () => {
    if (onExport) {
      onExport(sortedSales);
    } else {
      // Default CSV export
      const headers = [
        "Date",
        "Order #",
        "Customer",
        "Source",
        "Status",
        "Amount (₱)",
        "Cashier",
        "Register",
        "Payment Methods",
      ];

      const rows = sortedSales.map((sale) => [
        formatDateTime(sale.date),
        sale.orderNumber,
        sale.customerName || "Walk-in",
        sale.source === "pos" ? "POS" : "Online",
        sale.status.replace("-", " "),
        sale.totalAmount.toFixed(2),
        sale.cashierName || "—",
        sale.registerName || "—",
        sale.payments.map((p) => `${p.method}: ${formatCurrency(p.amount)}`).join("; "),
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `sales-export-${formatDate(new Date())}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: `Exported ${sortedSales.length} sales records to CSV`,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-12 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (sortedSales.length === 0) {
    return (
      <div className="py-12 text-center">
        <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium text-muted-foreground">No sales found</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Try adjusting your filters or date range
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("date")}
              >
                <div className="flex items-center gap-1">
                  Date <SortIcon key="date" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="hidden md:table-cell">Order #</TableHead>
              <TableHead className="hidden lg:table-cell cursor-pointer select-none"
                onClick={() => handleSort("customerName")}
              >
                <div className="flex items-center gap-1">
                  Customer <SortIcon key="customerName" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="hidden md:table-cell cursor-pointer select-none"
                onClick={() => handleSort("source")}
              >
                <div className="flex items-center gap-1">
                  Source <SortIcon key="source" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="cursor-pointer select-none"
                onClick={() => handleSort("status")}
              >
                <div className="flex items-center gap-1">
                  Status <SortIcon key="status" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="text-right cursor-pointer select-none"
                onClick={() => handleSort("totalAmount")}
              >
                <div className="flex items-center justify-end gap-1">
                  Amount <SortIcon key="totalAmount" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="hidden lg:table-cell">Cashier</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedSales.map((sale) => (
              <TableRow
                key={sale.id}
                onClick={() => handleRowClick(sale)}
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                data-sale-id={sale.id}
              >
                <TableCell className="p-3">
                  <MoreHorizontal className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                </TableCell>
                <TableCell className="p-3 font-mono text-sm whitespace-nowrap">
                  {formatDateTime(sale.date)}
                </TableCell>
                <TableCell className="p-3 font-mono text-sm hidden md:table-cell">
                  {sale.orderNumber}
                </TableCell>
                <TableCell className="p-3 hidden lg:table-cell">
                  {sale.customerName ? (
                    <span className="font-medium">{sale.customerName}</span>
                  ) : (
                    <span className="text-muted-foreground">Walk-in</span>
                  )}
                </TableCell>
                <TableCell className="p-3 hidden md:table-cell">
                  <SourceBadge source={sale.source} />
                </TableCell>
                <TableCell className="p-3">
                  <StatusBadge status={sale.status} />
                </TableCell>
                <TableCell className="p-3 text-right font-mono tabular-nums">
                  <CurrencyDisplay amount={sale.totalAmount} />
                </TableCell>
                <TableCell className="p-3 hidden lg:table-cell text-sm">
                  {sale.cashierName || "—"}
                </TableCell>
                <TableCell className="p-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRowClick(sale);
                    }}
                    aria-label="View details"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={9} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, sortedSales.length)} of {sortedSales.length} sales
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExport}
                      disabled={sortedSales.length === 0}
                      className="gap-1"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </Button>
                    <Select
                      value={pageSize.toString()}
                      onValueChange={(v) => handlePageSizeChange(parseInt(v))}
                    >
                      <SelectTrigger className="w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10 per page</SelectItem>
                        <SelectItem value="15">15 per page</SelectItem>
                        <SelectItem value="25">25 per page</SelectItem>
                        <SelectItem value="50">50 per page</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="h-8 w-8 p-0"
                      aria-label="Previous page"
                    >
                      <ChevronUp className="h-4 w-4 rotate-90" />
                    </Button>
                    <span className="text-sm font-mono w-20 text-center">
                      {currentPage} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="h-8 w-8 p-0"
                      aria-label="Next page"
                    >
                      <ChevronDown className="h-4 w-4 rotate-90" />
                    </Button>
                  </div>
                </div>
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      {/* Sale Detail Modal / Receipt Preview */}
      {showReceipt && selectedSale && (
        <SaleDetailModal
          sale={selectedSale}
          open={showReceipt}
          onClose={() => {
            setShowReceipt(false);
            setSelectedSale(null);
          }}
          _mode={mode}
        />
      )}
    </div>
  );
}