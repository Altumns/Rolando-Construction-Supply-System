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
import { formatDate } from "@/lib/utils";
import type { Customer } from "@/types/entities";
export type { Customer };
import { useToast } from "@/components/ui/use-toast";

// Assistant-safe customer type (omits financial fields)
export type AssistantCustomer = Omit<Customer, "totalSpent" | "creditLimit" | "creditUsed" | "notificationPreferences" | "isGuest" | "createdAt" | "updatedAt">;

interface SortConfig {
  key: keyof Customer | "name" | "email" | "phone" | "status" | "totalOrders" | "totalSpent" | "createdAt";
  direction: "asc" | "desc";
}

interface CustomerTableProps {
  customers: (Customer | AssistantCustomer)[];
  mode: "owner" | "assistant";
  isLoading?: boolean;
  onCustomerClick?: (customer: Customer | AssistantCustomer) => void;
  onEdit?: (customer: Customer | AssistantCustomer) => void;
  onDelete?: (customer: Customer | AssistantCustomer) => void;
  pageSize?: number;
  initialPageSize?: number;
  onExport?: (customers: (Customer | AssistantCustomer)[]) => void;
}

const STATUS_BADGE_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  active: "success",
  inactive: "secondary",
};

function SortIcon({ columnKey, sortConfig }: { columnKey: SortConfig["key"]; sortConfig: SortConfig }) {
  if (sortConfig.key !== columnKey) {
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
  return <Badge variant={variant} className="text-xs capitalize">{status}</Badge>;
}

export function CustomerTable({
  customers,
  mode,
  isLoading = false,
  onCustomerClick,
  onEdit,
  onDelete,
  pageSize = 15,
  onExport,
}: CustomerTableProps) {
  const [sortConfig, setSortConfig] = React.useState<SortConfig>({ key: mode === "assistant" ? "name" : "createdAt", direction: "desc" });
  const [currentPage, setCurrentPage] = React.useState(1);
  const { toast } = useToast();

  // Sort customers
  const sortedCustomers = React.useMemo(() => {
    return [...customers].sort((a, b) => {
      const { key, direction } = sortConfig;
      let aVal: string | number;
      let bVal: string | number;

      switch (key) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "email":
          aVal = a.email.toLowerCase();
          bVal = b.email.toLowerCase();
          break;
        case "phone":
          aVal = a.phone;
          bVal = b.phone;
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "totalOrders":
          aVal = a.totalOrders;
          bVal = b.totalOrders;
          break;
        case "totalSpent":
          aVal = "totalSpent" in a ? a.totalSpent : 0;
          bVal = "totalSpent" in b ? b.totalSpent : 0;
          break;
        case "createdAt":
          aVal = "createdAt" in a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
          bVal = "createdAt" in b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
          break;
        default:
          aVal = a[key as keyof (Customer | AssistantCustomer)] as string | number;
          bVal = b[key as keyof (Customer | AssistantCustomer)] as string | number;
      }

      if (aVal < bVal) return direction === "asc" ? -1 : 1;
      if (aVal > bVal) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [customers, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(sortedCustomers.length / pageSize);
  const paginatedCustomers = sortedCustomers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (key: SortConfig["key"]) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
    setCurrentPage(1);
  };

  const handleRowClick = (customer: Customer | AssistantCustomer) => {
    if (onCustomerClick) {
      onCustomerClick(customer);
    }
  };

  const handleEditClick = (e: React.MouseEvent, customer: Customer | AssistantCustomer) => {
    e.stopPropagation();
    if (onEdit) onEdit(customer);
  };

  const _handleDeleteClick = (e: React.MouseEvent, customer: Customer | AssistantCustomer) => {
    e.stopPropagation();
    if (onDelete) onDelete(customer);
  };

  const handleExport = () => {
    if (onExport) {
      onExport(sortedCustomers);
    } else {
      // Default CSV export
      const headers = mode === "owner"
        ? ["Name", "Email", "Phone", "Status", "Total Orders", "Total Spent (₱)", "Customer Since", "Preferred Payment"]
        : ["Name", "Email", "Phone", "Status", "Total Orders", "Customer Since"];

      const rows = sortedCustomers.map((customer) => {
        const baseRow = [
          customer.name,
          customer.email || "—",
          customer.phone,
          customer.status,
          customer.totalOrders.toString(),
        ];
        if (mode === "owner") {
          return [
            ...baseRow,
            "totalSpent" in customer ? customer.totalSpent.toFixed(2) : "—",
            "createdAt" in customer && customer.createdAt ? formatDate(customer.createdAt) : "—",
            customer.preferredPaymentMethod || "—",
          ];
        }
        return [
          ...baseRow,
          "createdAt" in customer && customer.createdAt ? formatDate(customer.createdAt) : "—",
        ];
      });

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `customers-export-${formatDate(new Date())}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: `Exported ${sortedCustomers.length} customers to CSV`,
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

  if (sortedCustomers.length === 0) {
    return (
      <div className="py-12 text-center">
        <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium text-muted-foreground">No customers found</h3>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "assistant" ? "No customers match your search" : "Add your first customer to get started"}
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
                onClick={() => handleSort("name")}
              >
                <div className="flex items-center gap-1">
                  Name <SortIcon columnKey="name" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="hidden md:table-cell cursor-pointer select-none"
                onClick={() => handleSort("email")}
              >
                <div className="flex items-center gap-1">
                  Email <SortIcon columnKey="email" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead
                onClick={() => handleSort("phone")}
                className="cursor-pointer select-none"
              >
                <div className="flex items-center gap-1">
                  Phone <SortIcon columnKey="phone" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="hidden lg:table-cell cursor-pointer select-none"
                onClick={() => handleSort("status")}
              >
                <div className="flex items-center gap-1">
                  Status <SortIcon columnKey="status" sortConfig={sortConfig} />
                </div>
              </TableHead>
              <TableHead className="hidden lg:table-cell text-right cursor-pointer select-none"
                onClick={() => handleSort("totalOrders")}
              >
                <div className="flex items-center justify-end gap-1">
                  Orders <SortIcon columnKey="totalOrders" sortConfig={sortConfig} />
                </div>
              </TableHead>
              {mode === "owner" && (
                <>
                  <TableHead className="text-right cursor-pointer select-none"
                    onClick={() => handleSort("totalSpent")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Total Spent <SortIcon columnKey="totalSpent" sortConfig={sortConfig} />
                    </div>
                  </TableHead>
                  <TableHead className="hidden lg:table-cell cursor-pointer select-none"
                    onClick={() => handleSort("createdAt")}
                  >
                    <div className="flex items-center gap-1">
                      Since <SortIcon columnKey="createdAt" sortConfig={sortConfig} />
                    </div>
                  </TableHead>
                </>
              )}
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedCustomers.map((customer) => (
              <TableRow
                key={customer.id}
                onClick={() => handleRowClick(customer)}
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                data-customer-id={customer.id}
              >
                <TableCell className="p-3">
                  <MoreHorizontal className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                </TableCell>
                <TableCell className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                      {customer.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      {"isGuest" in customer && customer.isGuest && (
                        <Badge variant="secondary" className="text-xs mt-0.5">Guest</Badge>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="p-3 hidden md:table-cell">
                  {customer.email ? (
                    <a href={`mailto:${customer.email}`} className="text-muted-foreground hover:text-foreground underline">
                      {customer.email}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="p-3">
                  <a href={`tel:${customer.phone}`} className="font-mono text-sm hover:underline">
                    {customer.phone}
                  </a>
                </TableCell>
                <TableCell className="p-3 hidden lg:table-cell">
                  <StatusBadge status={customer.status} />
                </TableCell>
                <TableCell className="p-3 hidden lg:table-cell text-right font-mono tabular-nums">
                  {customer.totalOrders.toLocaleString()}
                </TableCell>
                {mode === "owner" && (
                  <>
                    <TableCell className="p-3 text-right font-mono tabular-nums">
                      <CurrencyDisplay amount={("totalSpent" in customer ? customer.totalSpent : 0)} zeroAsDash />
                    </TableCell>
                    <TableCell className="p-3 hidden lg:table-cell text-sm text-muted-foreground">
                      {"createdAt" in customer && customer.createdAt ? formatDate(customer.createdAt) : "—"}
                    </TableCell>
                  </>
                )}
                <TableCell className="p-3">
                  <div className="flex items-center justify-end gap-1">
                    {mode === "owner" && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => handleEditClick(e, customer)}
                          aria-label="Edit customer"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={mode === "owner" ? 9 : 7} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, sortedCustomers.length)} of {sortedCustomers.length} customers
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExport}
                      disabled={sortedCustomers.length === 0}
                      className="gap-1"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </Button>
                    <Select
                      value={pageSize.toString()}
                      onValueChange={(v) => {
                        const newSize = parseInt(v);
                        // We need a state for pageSize - use a ref workaround
                        window.dispatchEvent(new CustomEvent("page-size-change", { detail: newSize }));
                      }}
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
    </div>
  );
}

// Wrapper component to handle pageSize state
export function CustomerTableWrapper({
  customers,
  mode,
  isLoading = false,
  onCustomerClick,
  onEdit,
  onDelete,
  initialPageSize = 15,
  onExport,
}: CustomerTableProps) {
  const [pageSize, setPageSize] = React.useState(initialPageSize);

  // Listen for page size changes from the inner component
  React.useEffect(() => {
    const handler = (e: CustomEvent<number>) => {
      setPageSize(e.detail);
    };
    window.addEventListener("page-size-change", handler as EventListener);
    return () => window.removeEventListener("page-size-change", handler as EventListener);
  }, []);

  return (
    <CustomerTable
      customers={customers}
      mode={mode}
      isLoading={isLoading}
      onCustomerClick={onCustomerClick}
      onEdit={onEdit}
      onDelete={onDelete}
      pageSize={pageSize}
      onExport={onExport}
    />
  );
}