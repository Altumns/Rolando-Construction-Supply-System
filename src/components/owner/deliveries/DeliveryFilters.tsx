"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { Search, Filter, X, Calendar as CalendarIcon, Truck, User, Loader2, XCircle, CheckCircle, AlertTriangle } from "lucide-react";
import { useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { cn } from "@/lib/utils";

interface DeliveryFiltersProps {
  trucks: { id: string; plateNumber: string; name: string }[];
  drivers: { id: string; name: string }[];
  filters: {
    search: string;
    status: string;
    truckId: string;
    driverId: string;
    startDate: string;
    endDate: string;
  };
  onFiltersChange: (filters: {
    search: string;
    status: string;
    truckId: string;
    driverId: string;
    startDate: string;
    endDate: string;
  }) => void;
}

const statusOptions: { value: string; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "All Status", icon: null },
  { value: "pending", label: "Pending", icon: <Loader2 className="w-4 h-4" /> },
  { value: "assigned", label: "Assigned", icon: <Truck className="w-4 h-4" /> },
  { value: "on-delivery", label: "On Delivery", icon: <Loader2 className="w-4 h-4 animate-spin" /> },
  { value: "delivered", label: "Delivered", icon: <CheckCircle className="w-4 h-4" /> },
  { value: "failed", label: "Failed", icon: <XCircle className="w-4 h-4" /> },
  { value: "cancelled", label: "Cancelled", icon: <AlertTriangle className="w-4 h-4" /> },
];

export function DeliveryFilters({
  trucks,
  drivers,
  filters,
  onFiltersChange,
}: DeliveryFiltersProps) {
  const deliveryHydrated = useDeliveryStoreHydrated();

  if (!deliveryHydrated) {
    return (
      <div className="flex flex-wrap gap-3 p-4 animate-pulse">
        <div className="h-10 bg-muted rounded w-64" />
        <div className="h-10 bg-muted rounded w-40" />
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
    filters.truckId ||
    filters.driverId ||
    filters.startDate ||
    filters.endDate;

  return (
    <div className="flex flex-wrap gap-3 p-4 bg-muted/30 rounded-lg border border-border">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search delivery #, customer..."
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

      {/* Truck Filter */}
      <Select
        value={filters.truckId}
        onValueChange={(value) => onFiltersChange({ ...filters, truckId: value })}
      >
        <SelectTrigger className="w-[160px]">
          <Truck className="w-4 h-4 mr-2" />
          <SelectValue placeholder="All Trucks" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">All Trucks</SelectItem>
          {trucks.map((truck) => (
            <SelectItem key={truck.id} value={truck.id} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span>{truck.plateNumber} - {truck.name}</span>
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
          {drivers.map((driver) => (
            <SelectItem key={driver.id} value={driver.id}>
              {driver.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Date Range */}
      <div className="flex items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("w-[160px] justify-start", !filters.startDate && "text-muted-foreground")}>
              <CalendarIcon className="w-4 h-4 mr-2" />
              {filters.startDate ? format(new Date(filters.startDate), "MMM d, yyyy") : "Start Date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={filters.startDate ? new Date(filters.startDate) : undefined}
              onSelect={(date) => {
                if (date instanceof Date) {
                  onFiltersChange({ ...filters, startDate: date.toISOString() });
                } else {
                  onFiltersChange({ ...filters, startDate: "" });
                }
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <span className="text-muted-foreground">to</span>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("w-[160px] justify-start", !filters.endDate && "text-muted-foreground")}>
              <CalendarIcon className="w-4 h-4 mr-2" />
              {filters.endDate ? format(new Date(filters.endDate), "MMM d, yyyy") : "End Date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={filters.endDate ? new Date(filters.endDate) : undefined}
              onSelect={(date) => {
                if (date instanceof Date) {
                  onFiltersChange({ ...filters, endDate: date.toISOString() });
                } else {
                  onFiltersChange({ ...filters, endDate: "" });
                }
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => onFiltersChange({
          search: "",
          status: "all",
          truckId: "",
          driverId: "",
          startDate: "",
          endDate: "",
        })}>
          <X className="w-4 h-4 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}