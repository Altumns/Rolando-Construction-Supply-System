"use client";

import * as React from "react";
import { Search, X, Calendar as CalendarIcon } from "lucide-react";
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

interface CustomerFiltersProps {
  mode: "owner" | "assistant";
  onFiltersChange: (filters: {
    search?: string;
    status?: "active" | "inactive" | "";
    hasOrders?: boolean;
    startDate?: string;
    endDate?: string;
  }) => void;
}

export function CustomerFilters({ mode: _mode, onFiltersChange }: CustomerFiltersProps) {
  const [filters, setFilters] = React.useState({
    search: "",
    status: "",
    hasOrders: false,
    startDate: "",
    endDate: "",
  });

  const [dateRange, setDateRange] = React.useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });

  const hasActiveFilters = filters.search || filters.status || filters.hasOrders || filters.startDate || filters.endDate;

  const handleFilterChange = (key: string, value: string | boolean) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    // Cast to match the expected callback type
    onFiltersChange({
      search: newFilters.search,
      status: newFilters.status as "active" | "inactive" | "",
      hasOrders: newFilters.hasOrders,
      startDate: newFilters.startDate,
      endDate: newFilters.endDate,
    });
  };

  const handleDateSelect = (date: Date | { from: Date | undefined; to: Date | undefined }) => {
    if (date instanceof Date) {
      // Single date selection - treat as range start
      setDateRange({ from: date, to: undefined });
      const newFilters = {
        search: filters.search,
        status: filters.status as "active" | "inactive" | "",
        hasOrders: filters.hasOrders,
        startDate: format(date, "yyyy-MM-dd"),
        endDate: "",
      };
      setFilters(newFilters);
      onFiltersChange(newFilters);
    } else {
      // Range selection
      setDateRange(date);
      const newFilters = {
        search: filters.search,
        status: filters.status as "active" | "inactive" | "",
        hasOrders: filters.hasOrders,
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
      status: "" as "active" | "inactive" | "",
      hasOrders: false,
      startDate: "",
      endDate: "",
    };
    setFilters(cleared);
    setDateRange({ from: undefined, to: undefined });
    onFiltersChange(cleared);
  };

  return (
    <div className="space-y-4 p-4 bg-card border border-border rounded-lg">
      {/* Search and Quick Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, phone..."
            value={filters.search}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="w-full sm:w-40">
          <Label className="text-sm font-medium">Status</Label>
          <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v as "active" | "inactive" | "")}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-40">
          <Label className="text-sm font-medium">Orders</Label>
          <Select value={filters.hasOrders ? "true" : "false"} onValueChange={(v) => handleFilterChange("hasOrders", v === "true")}>
            <SelectTrigger>
              <SelectValue placeholder="All Customers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="false">All Customers</SelectItem>
              <SelectItem value="true">Has Orders</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-64">
          <Label className="text-sm font-medium">Created Date</Label>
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
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}