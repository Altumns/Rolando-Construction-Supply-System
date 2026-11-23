"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Truck, MapPin, Calendar, CheckCircle, Loader2, Package, Filter, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDeliveryStore, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { Delivery, DeliveryStatus, DeliveryStopStatus } from "@/types/entities";
import { format, isToday, isTomorrow, isPast } from "date-fns";
import Link from "next/link";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

const statusVariants: Record<DeliveryStatus, "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
  pending: "warning",
  preparing: "info",
  ready: "info",
  assigned: "info",
  "on-delivery": "default",
  delivered: "success",
  failed: "destructive",
  cancelled: "secondary",
};

const statusLabels: Record<DeliveryStatus, string> = {
  pending: "Pending",
  preparing: "Preparing",
  ready: "Ready",
  assigned: "Assigned",
  "on-delivery": "On Delivery",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
};

const stopStatusVariants: Record<DeliveryStopStatus, "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
  pending: "warning",
  arrived: "info",
  delivered: "success",
  failed: "destructive",
  skipped: "secondary",
};

const stopStatusLabels: Record<DeliveryStopStatus, string> = {
  pending: "Pending",
  arrived: "Arrived",
  delivered: "Delivered",
  failed: "Failed",
  skipped: "Skipped",
};

interface DriverDeliveryListProps {
  driverId?: string;
}

export function DriverDeliveryList({ driverId }: DriverDeliveryListProps) {
  const deliveryHydrated = useDeliveryStoreHydrated();
  const [isHydrated, setIsHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: set hydration state when store hydrates */
  useEffect(() => {
    if (deliveryHydrated) {
      setIsHydrated(true);
    }
  }, [deliveryHydrated]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const deliveries = useDeliveryStore(
    useMemo(
      () => (state) => state.getDeliveries({ driverId }),
      [driverId]
    )
  );

  const [filters, setFilters] = useState<{
    status: DeliveryStatus | "all";
    dateFilter: "all" | "today" | "upcoming" | "past";
    search: string;
  }>({
    status: "all",
    dateFilter: "all",
    search: "",
  });
  const [showFilters, setShowFilters] = useState(false);

  const filteredDeliveries = useMemo(() => {
    return deliveries
      .filter((delivery) => {
        // Search filter
        if (filters.search) {
          const q = filters.search.toLowerCase();
          if (
            !delivery.deliveryNumber.toLowerCase().includes(q) &&
            !delivery.orderId.toLowerCase().includes(q) &&
            !delivery.stops.some((s) => s.customerName.toLowerCase().includes(q))
          ) {
            return false;
          }
        }

        // Status filter
        if (filters.status !== "all" && delivery.status !== filters.status) {
          return false;
        }

        // Date filter
        const scheduledDate = new Date(delivery.scheduledAt);
        if (filters.dateFilter === "today" && !isToday(scheduledDate)) return false;
        if (filters.dateFilter === "upcoming" && (isPast(scheduledDate) || isToday(scheduledDate))) return false;
        if (filters.dateFilter === "past" && !isPast(scheduledDate)) return false;

        return true;
      })
      .sort((a, b) => {
        // Sort by status priority first, then by scheduled time
        const statusOrder: Record<DeliveryStatus, number> = {
          "on-delivery": 0,
          assigned: 1,
          ready: 2,
          preparing: 3,
          pending: 4,
          delivered: 5,
          failed: 6,
          cancelled: 7,
        };
        const aStatus = statusOrder[a.status] ?? 99;
        const bStatus = statusOrder[b.status] ?? 99;
        if (aStatus !== bStatus) return aStatus - bStatus;
        return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
      });
  }, [deliveries, filters]);

  const getStatusBadge = (status: DeliveryStatus) => {
    const variant = statusVariants[status] || "default";
    return (
      <Badge variant={variant} className="capitalize text-xs px-2 py-1">
        {statusLabels[status] || status}
      </Badge>
    );
  };

  const getNextStop = (delivery: Delivery) => {
    return delivery.stops.find((s) => s.status === "pending" || s.status === "arrived");
  };

  const getCompletedStopsCount = (delivery: Delivery) => {
    return delivery.stops.filter((s) => s.status === "delivered").length;
  };

  const formatScheduledTime = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) {
      return `Today at ${format(date, "h:mm a")}`;
    } else if (isTomorrow(date)) {
      return `Tomorrow at ${format(date, "h:mm a")}`;
    } else if (isPast(date)) {
      return format(date, "MMM d, h:mm a");
    }
    return format(date, "MMM d, h:mm a");
  };

  if (!isHydrated) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-muted rounded w-1/3" />
        <div className="h-10 bg-muted rounded w-1/2" />
        {[1, 2, 3].map((i) => (
          <Card key={i} className="h-32" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">My Deliveries</h1>
          <p className="text-muted-foreground text-sm">
            {filteredDeliveries.length} of {deliveries.length} delivery{deliveries.length !== 1 ? "ies" : "y"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="GPS & Tracking" size="sm" />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className={cn("gap-1", showFilters && "bg-primary text-primary-foreground")}
        >
          <Filter className="w-4 h-4" />
          Filters
          {showFilters && <ChevronUp className="w-4 h-4" />}
          {!showFilters && <ChevronDown className="w-4 h-4" />}
        </Button>

        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search delivery #, order #, customer..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full pl-10 pr-4 py-2 border border-input rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap gap-2 p-3 bg-muted/30 rounded-lg border border-border">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Status:</span>
            <select
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as DeliveryStatus | "all" }))}
              className="px-2 py-1 border border-input rounded bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="assigned">Assigned</option>
              <option value="on-delivery">On Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Date:</span>
            <select
              value={filters.dateFilter}
              onChange={(e) => setFilters((prev) => ({ ...prev, dateFilter: e.target.value as "all" | "today" | "upcoming" | "past" }))}
              className="px-2 py-1 border border-input rounded bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All</option>
              <option value="today">Today</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>
        </div>
      )}

      {/* Deliveries List */}
      {filteredDeliveries.length === 0 ? (
        <Card className="py-12">
          <div className="text-center text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No deliveries found</p>
            <p className="text-sm">Try adjusting your filters or search</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredDeliveries.map((delivery) => (
            <DeliveryCard
              key={delivery.id}
              delivery={delivery}
              getStatusBadge={getStatusBadge}
              getNextStop={getNextStop}
              getCompletedStopsCount={getCompletedStopsCount}
              formatScheduledTime={formatScheduledTime}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DeliveryCard({
  delivery,
  getStatusBadge,
  getNextStop,
  getCompletedStopsCount,
  formatScheduledTime,
}: {
  delivery: Delivery;
  getStatusBadge: (status: DeliveryStatus) => React.ReactNode;
  getNextStop: (delivery: Delivery) => Delivery["stops"][0] | undefined;
  getCompletedStopsCount: (delivery: Delivery) => number;
  formatScheduledTime: (dateString: string) => string;
}) {
  const nextStop = getNextStop(delivery);
  const completedCount = getCompletedStopsCount(delivery);
  const totalStops = delivery.stops.length;
  const isActive = delivery.status === "on-delivery";
  const canStart = delivery.status === "assigned" || delivery.status === "ready";
  const scheduledTime = formatScheduledTime(delivery.scheduledAt);

  return (
    <Link href={`/driver/deliveries/${delivery.id}`} className="block">
      <Card className={cn("transition-all hover:shadow-md", isActive && "ring-2 ring-primary/50")}>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            {/* Left: Delivery Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="font-mono text-sm font-medium text-foreground">
                  {delivery.deliveryNumber}
                </span>
                {getStatusBadge(delivery.status)}
                {isActive && (
                  <Badge variant="success" className="flex items-center gap-1 animate-pulse">
                    <Loader2 className="w-3 h-3" />
                    Active
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-2">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {scheduledTime}
                </span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  {delivery.truckPlateNumber || "No truck"}
                </span>
                <span className="flex items-center gap-1">
                  <Package className="w-3.5 h-3.5" />
                  {totalStops} stop{totalStops !== 1 ? "s" : ""}
                  {completedCount > 0 && (
                    <span className="text-primary font-medium ml-1">({completedCount} done)</span>
                  )}
                </span>
              </div>

              {nextStop && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground truncate">{nextStop.customerName}</p>
                    <p className="text-muted-foreground truncate text-xs">
                      {nextStop.address.addressLine1}, {nextStop.address.city}
                    </p>
                  </div>
                  <Badge
                    variant={stopStatusVariants[nextStop.status] || "default"}
                    className="text-xs capitalize whitespace-nowrap"
                  >
                    {stopStatusLabels[nextStop.status] || nextStop.status}
                  </Badge>
                </div>
              )}
            </div>

            {/* Right: Action Indicator */}
            <div className="flex items-center justify-end sm:justify-start gap-2 sm:ml-4">
              {canStart && (
                <Button size="sm" variant="default" className="whitespace-nowrap">
                  <Truck className="w-4 h-4 mr-1" />
                  Start Delivery
                </Button>
              )}
              {isActive && (
                <Button size="sm" variant="secondary" className="whitespace-nowrap">
                  <MapPin className="w-4 h-4 mr-1" />
                  Continue
                </Button>
              )}
              {(delivery.status === "delivered" || delivery.status === "failed" || delivery.status === "cancelled") && (
                <Button size="sm" variant="outline" className="whitespace-nowrap">
                  <CheckCircle className="w-4 h-4 mr-1" />
                  View Details
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}