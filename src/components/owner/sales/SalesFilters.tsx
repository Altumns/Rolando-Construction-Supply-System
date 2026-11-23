"use client";

import * as React from "react";
import { Search, Download, X, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useToast } from "@/components/ui/use-toast";
import { POSOrderStatus } from "@/types/entities";

interface SalesFiltersProps {
  mode: "owner" | "assistant";
  onFiltersChange: (filters: {
    search?: string;
    source?: "pos" | "online" | "all";
    status?: POSOrderStatus | "";
    startDate?: string;
    endDate?: string;
    registerId?: string;
    cashierId?: string;
  }) => void;
}

export function SalesFilters({ mode, onFiltersChange }: SalesFiltersProps) {
  const { toast } = useToast();
  const { currentUser: _currentUser } = useAuthStore();
  const { posSettings: _posSettings } = usePOSStore();

  const [filters, setFilters] = React.useState<{
    search: string;
    source: "pos" | "online" | "all";
    status: POSOrderStatus | "";
    startDate: string;
    endDate: string;
    registerId: string;
    cashierId: string;
  }>({
    search: "",
    source: "all",
    status: "",
    startDate: "",
    endDate: "",
    registerId: "",
    cashierId: "",
  });

  const [dateRange, setDateRange] = React.useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });

  const hasActiveFilters = filters.search || filters.source !== "all" || filters.status || filters.startDate || filters.endDate || filters.registerId || filters.cashierId;

  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleDateSelect = (date: Date | { from: Date | undefined; to: Date | undefined }) => {
    if (date instanceof Date) {
      // Single date selection - treat as range start
      setDateRange({ from: date, to: undefined });
      const newFilters = {
        ...filters,
        startDate: format(date, "yyyy-MM-dd"),
        endDate: "",
      };
      setFilters(newFilters);
      onFiltersChange(newFilters);
    } else {
      // Range selection
      setDateRange(date);
      const newFilters = {
        ...filters,
        startDate: date.from ? format(date.from, "yyyy-MM-dd") : "",
        endDate: date.to ? format(date.to, "yyyy-MM-dd") : "",
      };
      setFilters(newFilters);
      onFiltersChange(newFilters);
    }
  };

  const clearFilters = () => {
    const cleared = {
      search: "",
      source: "all" as const,
      status: "" as POSOrderStatus | "",
      startDate: "",
      endDate: "",
      registerId: "",
      cashierId: "",
    };
    setFilters(cleared);
    setDateRange({ from: undefined, to: undefined });
    onFiltersChange(cleared);
  };

  const handleExport = () => {
    toast({
      title: "Export Started",
      description: "CSV export functionality will be implemented with the sales table component.",
    });
  };

  // Get registers and cashiers for dropdowns (owner mode only)
  const registers = mode === "owner" ? usePOSStore.getState().getOrders().map(o => ({ id: o.registerId, name: o.registerName })).filter((v, i, a) => a.findIndex(t => t.id === v.id) === i) : [];
  const cashiers = mode === "owner" ? usePOSStore.getState().getOrders().map(o => ({ id: o.cashierId, name: o.cashierName })).filter((v, i, a) => a.findIndex(t => t.id === v.id) === i) : [];

  return (
    <div className="space-y-4 p-4 bg-card border border-border rounded-lg">
      {/* Search and Quick Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search order #, customer, cashier..."
            value={filters.search}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className="pl-10"
          />
        </div>

        {mode === "owner" && (
          <div className="w-full sm:w-48">
            <Label className="text-sm font-medium">Source</Label>
            <Select value={filters.source} onValueChange={(v) => handleFilterChange("source", v as "pos" | "online" | "all")}>
              <SelectTrigger>
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pos">POS (In-Store)</SelectItem>
                <SelectItem value="online">Online</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="w-full sm:w-48">
          <Label className="text-sm font-medium">Status</Label>
          <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="pending-sync">Pending Sync</SelectItem>
              <SelectItem value="voided">Voided</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-64">
          <Label className="text-sm font-medium">Date Range</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange.from && dateRange.to
                  ? `${format(dateRange.from, "MMM d, yyyy")} - ${format(dateRange.to, "MMM d, yyyy")}`
                  : dateRange.from
                  ? format(dateRange.from, "MMM d, yyyy")
                  : "Select date range"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={handleDateSelect}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {mode === "owner" && (
          <>
            <div className="w-full sm:w-48">
              <Label className="text-sm font-medium">Register</Label>
              <Select value={filters.registerId} onValueChange={(v) => handleFilterChange("registerId", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Registers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Registers</SelectItem>
                  {registers.map((reg) => (
                    <SelectItem key={reg.id} value={reg.id}>
                      {reg.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-full sm:w-48">
              <Label className="text-sm font-medium">Cashier</Label>
              <Select value={filters.cashierId} onValueChange={(v) => handleFilterChange("cashierId", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Cashiers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Cashiers</SelectItem>
                  {cashiers.map((cashier) => (
                    <SelectItem key={cashier.id} value={cashier.id}>
                      {cashier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </Button>
        )}
        <div className="flex-1" />
        {mode === "owner" && (
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        )}
      </div>
    </div>
  );
}