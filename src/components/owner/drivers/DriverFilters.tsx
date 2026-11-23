"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, X, Loader2, XCircle, CheckCircle, AlertTriangle, Wrench, Calendar, Filter } from "lucide-react";
import { useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";

interface DriverFiltersProps {
  drivers: { id: string; name: string }[];
  filters: {
    search: string;
    status: string;
    licenseExpiring: boolean;
  };
  onFiltersChange: (filters: {
    search: string;
    status: string;
    licenseExpiring: boolean;
  }) => void;
}

const statusOptions: { value: string; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "All Status", icon: null },
  { value: "active", label: "Active", icon: <CheckCircle className="w-4 h-4 text-green-600" /> },
  { value: "inactive", label: "Inactive", icon: <XCircle className="w-4 h-4 text-red-600" /> },
  { value: "on-delivery", label: "On Delivery", icon: <Loader2 className="w-4 h-4 text-blue-600 animate-spin" /> },
  { value: "on-break", label: "On Break", icon: <Wrench className="w-4 h-4 text-yellow-600" /> },
];

export function DriverFilters({
  filters,
  onFiltersChange,
}: DriverFiltersProps) {
  const deliveryHydrated = useDeliveryStoreHydrated();

  if (!deliveryHydrated) {
    return (
      <div className="flex flex-wrap gap-3 p-4 animate-pulse">
        <div className="h-10 bg-muted rounded w-64" />
        <div className="h-10 bg-muted rounded w-40" />
        <div className="h-10 bg-muted rounded w-40" />
        <div className="h-10 bg-muted rounded w-40" />
      </div>
    );
  }

  const hasActiveFilters =
    filters.search ||
    filters.status !== "all" ||
    filters.licenseExpiring;

  return (
    <div className="flex flex-wrap gap-3 p-4 bg-muted/30 rounded-lg border border-border">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search driver name, license..."
          value={filters.search}
          onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          className="pl-10"
        />
      </div>

      {/* Status Filter */}
      <Select
        value={filters.status}
        onValueChange={(value) => onFiltersChange({ ...filters, status: value })}
      >
        <SelectTrigger className="w-[160px]">
          <Filter className="w-4 h-4 mr-2" />
          <SelectValue placeholder="All Status" />
        </SelectTrigger>
        <SelectContent>
          {statusOptions.map((option) => (
            <SelectItem key={option.value} value={option.value} className="flex items-center gap-2">
              {option.icon}
              <span>{option.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* License Expiring Soon */}
      <Select
        value={filters.licenseExpiring ? "expiring" : "all"
        }
        onValueChange={(value) => onFiltersChange({ ...filters, licenseExpiring: value === "expiring" })}
      >
        <SelectTrigger className="w-[200px]">
          <Calendar className="w-4 h-4 mr-2" />
          <SelectValue placeholder="License Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Licenses</SelectItem>
          <SelectItem value="expiring" className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-600" />
            <span>Expiring Soon (30 days)</span>
          </SelectItem>
        </SelectContent>
      </Select>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => onFiltersChange({
          search: "",
          status: "all",
          licenseExpiring: false,
        })}>
          <X className="w-4 h-4 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}