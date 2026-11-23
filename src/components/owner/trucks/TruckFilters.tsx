"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, Filter, X, User, Loader2, XCircle, CheckCircle, AlertTriangle, Wrench } from "lucide-react";
import { useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";

interface TruckFiltersProps {
  trucks: { id: string; plateNumber: string; name: string }[];
  drivers: { id: string; name: string }[];
  filters: {
    search: string;
    status: string;
    driverId: string;
    maintenanceOverdue: boolean;
  };
  onFiltersChange: (filters: {
    search: string;
    status: string;
    driverId: string;
    maintenanceOverdue: boolean;
  }) => void;
}

const statusOptions: { value: string; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "All Status", icon: null },
  { value: "available", label: "Available", icon: <CheckCircle className="w-4 h-4 text-green-600" /> },
  { value: "on-delivery", label: "On Delivery", icon: <Loader2 className="w-4 h-4 text-blue-600 animate-spin" /> },
  { value: "maintenance", label: "Maintenance", icon: <Wrench className="w-4 h-4 text-yellow-600" /> },
];

export function TruckFilters({
  drivers,
  filters,
  onFiltersChange,
}: TruckFiltersProps) {
  const deliveryHydrated = useDeliveryStoreHydrated();

  if (!deliveryHydrated) {
    return (
      <div className="flex flex-wrap gap-3 p-4 animate-pulse">
        <div className="h-10 bg-muted rounded w-64" />
        <div className="h-10 bg-muted rounded w-40" />
        <div className="h-10 bg-muted rounded w-40" />
        <div className="h-10 bg-muted rounded w-40" />
        <div className="h-10 bg-muted rounded w-40" />
      </div>
    );
  }

  const hasActiveFilters =
    filters.search ||
    filters.status !== "all" ||
    filters.driverId ||
    filters.maintenanceOverdue;

  return (
    <div className="flex flex-wrap gap-3 p-4 bg-muted/30 rounded-lg border border-border">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search truck name, plate..."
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

      {/* Driver Filter */}
      <Select
        value={filters.driverId}
        onValueChange={(value) => onFiltersChange({ ...filters, driverId: value })}
      >
        <SelectTrigger className="w-[160px]">
          <User className="w-4 h-4 mr-2" />
          <SelectValue placeholder="All Drivers" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">All Drivers</SelectItem>
          <SelectItem value="unassigned" className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-muted-foreground" />
            <span>Unassigned</span>
          </SelectItem>
          {drivers.map((driver) => (
            <SelectItem key={driver.id} value={driver.id}>
              {driver.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Maintenance Overdue */}
      <Select
        value={filters.maintenanceOverdue ? "overdue" : "all"
        }
        onValueChange={(value) => onFiltersChange({ ...filters, maintenanceOverdue: value === "overdue" })}
      >
        <SelectTrigger className="w-[180px]">
          <Wrench className="w-4 h-4 mr-2" />
          <SelectValue placeholder="Maintenance" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Maintenance</SelectItem>
          <SelectItem value="overdue" className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-600" />
            <span>Overdue Only</span>
          </SelectItem>
        </SelectContent>
      </Select>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => onFiltersChange({
          search: "",
          status: "all",
          driverId: "",
          maintenanceOverdue: false,
        })}>
          <X className="w-4 h-4 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}