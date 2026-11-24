"use client";

import * as React from "react";
import { Download, RefreshCw } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns";
import { formatDateTime, formatCurrency } from "@/lib/utils";
import { useUnifiedSalesHistory, useSalesSummary } from "@/lib/store/usePOSStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SalesFilters } from "@/components/owner/sales/SalesFilters";
import { SalesSummaryCards } from "@/components/owner/sales/SalesSummaryCards";
import { SalesHistoryTable } from "@/components/owner/sales/SalesHistoryTable";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { POSOrderStatus } from "@/types/entities";
import { UnifiedSale } from "@/lib/store/usePOSStore";

interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

export default function SalesHistoryPage() {
  const { toast } = useToast();

  // Default to current month
  const [dateRange, setDateRange] = React.useState<DateRange>(() => {
    if (typeof window !== "undefined") {
      const now = new Date();
      return { from: startOfMonth(now), to: endOfMonth(now) };
    }
    return { from: undefined, to: undefined };
  });

  const [filters, setFilters] = React.useState({
    search: "",
    source: "all" as "pos" | "online" | "all",
    status: "" as POSOrderStatus | "",
    startDate: "",
    endDate: "",
    registerId: "",
    cashierId: "",
  });

  const [isLoading, setIsLoading] = React.useState(false);

  // Derive filter values from date range
  const startDate = dateRange.from ? format(dateRange.from, "yyyy-MM-dd") : "";
  const endDate = dateRange.to ? format(dateRange.to, "yyyy-MM-dd") : "";

  // Get sales data based on filters using selector hooks
  const getUnifiedSalesHistory = useUnifiedSalesHistory();

  const sales = React.useMemo(
    () => getUnifiedSalesHistory({
      source: filters.source,
      status: filters.status || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }),
    [getUnifiedSalesHistory, filters.source, filters.status, startDate, endDate]
  );

  // Memoize filters for useSalesSummary to ensure stable reference for useShallow comparison
  const summaryFilters = React.useMemo(
    () => ({
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      registerId: filters.registerId || undefined,
      cashierId: filters.cashierId || undefined,
    }),
    [startDate, endDate, filters.registerId, filters.cashierId]
  );

  // Get summary for summary cards using selector hook
  const summary = useSalesSummary(summaryFilters);

  const handleFiltersChange = (newFilters: {
    search?: string;
    source?: "pos" | "online" | "all";
    status?: POSOrderStatus | "";
    startDate?: string;
    endDate?: string;
    registerId?: string;
    cashierId?: string;
  }) => {
    setFilters({
      search: newFilters.search || "",
      source: newFilters.source || "all",
      status: newFilters.status || "",
      startDate: newFilters.startDate || "",
      endDate: newFilters.endDate || "",
      registerId: newFilters.registerId || "",
      cashierId: newFilters.cashierId || "",
    });
  };

  const _handleDateSelect = (range: DateRange) => {
    setDateRange(range);
    setFilters((prev) => ({
      ...prev,
      startDate: range.from ? format(range.from, "yyyy-MM-dd") : "",
      endDate: range.to ? format(range.to, "yyyy-MM-dd") : "",
    }));
  };

  const handleQuickDateRange = (preset: "today" | "week" | "month" | "quarter" | "year") => {
    const now = new Date();
    let from: Date;
    let to: Date = endOfMonth(now);

    switch (preset) {
      case "today":
        from = startOfMonth(now);
        to = endOfMonth(now);
        break;
      case "week":
        from = startOfWeek(now, { weekStartsOn: 1 });
        to = endOfWeek(now, { weekStartsOn: 1 });
        break;
      case "month":
        from = startOfMonth(now);
        to = endOfMonth(now);
        break;
      case "quarter":
        from = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        to = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0);
        break;
      case "year":
        from = new Date(now.getFullYear(), 0, 1);
        to = new Date(now.getFullYear(), 11, 31);
        break;
    }

    setDateRange({ from, to });
    setFilters((prev) => ({
      ...prev,
      startDate: format(from, "yyyy-MM-dd"),
      endDate: format(to, "yyyy-MM-dd"),
    }));
  };

  const handleExport = (_event?: React.MouseEvent | UnifiedSale[], salesToExport?: UnifiedSale[]) => {
    // Handle both direct call and event handler call
    const dataToExport = Array.isArray(_event) ? _event : (salesToExport || sales);

    if (dataToExport.length === 0) {
      toast({
        title: "Nothing to Export",
        description: "No sales data matches current filters",
        variant: "destructive",
      });
      return;
    }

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

    const rows = dataToExport.map((sale) => [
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
    link.setAttribute("download", `sales-export-${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: `Exported ${dataToExport.length} sales records to CSV`,
    });
  };

  const handleRefresh = () => {
    setIsLoading(true);
    // In a real app, this would fetch from API
    // For prototype, just show toast
    setTimeout(() => {
      setIsLoading(false);
      toast({
        title: "Refreshed",
        description: "Sales data has been refreshed.",
      });
    }, 500);
  };

  // Quick stats for header
  const stats = [
    { label: "Total Sales", value: formatCurrency(summary.totalSalesValue) },
    { label: "Collected", value: formatCurrency(summary.actualPaymentsCollected), color: "text-green-600" },
    { label: "Outstanding", value: formatCurrency(summary.outstandingBalance), color: "text-amber-600" },
    { label: "Transactions", value: summary.transactionCount.toLocaleString() },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Sales History</h1>
          <p className="text-muted-foreground">
            View and analyze all sales transactions (POS & Online)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimulatedBadge feature="Sales History" inline size="sm" />
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading} className="gap-1">
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="py-3">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className={`text-xl font-bold tabular-nums ${stat.color || ""}`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Date Range Presets */}
      <div className="flex flex-wrap gap-2">
        {(["today", "week", "month", "quarter", "year"] as const).map((preset) => (
          <Button
            key={preset}
            variant="outline"
            size="sm"
            onClick={() => handleQuickDateRange(preset)}
            className="capitalize"
          >
            {preset.charAt(0).toUpperCase() + preset.slice(1)}
          </Button>
        ))}
      </div>

      {/* Filters */}
      <SalesFilters
        mode="owner"
        onFiltersChange={handleFiltersChange}
      />

      {/* Summary Cards */}
      <SalesSummaryCards />

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            Sales Transactions ({sales.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SalesHistoryTable
            sales={sales}
            mode="owner"
            isLoading={isLoading}
            initialPageSize={15}
            onExport={handleExport}
          />
        </CardContent>
      </Card>
    </div>
  );
}