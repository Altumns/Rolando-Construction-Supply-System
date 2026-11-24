"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { Delivery, DeliveryStatus, DeliveryStopStatus } from "@/types/entities";
import { formatCurrency } from "@/lib/utils";
import { ChevronDown, ChevronUp, MapPin, Truck, User, Map, Loader2, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";

const ITEMS_PER_PAGE = 15;

interface DeliveryTableProps {
  deliveries: Delivery[];
  onAssign?: (deliveryId: string) => void;
  onView?: (deliveryId: string) => void;
}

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

const stopStatusVariants: Record<DeliveryStopStatus, "default" | "success" | "destructive" | "warning" | "info"> = {
  pending: "warning",
  arrived: "info",
  delivered: "success",
  failed: "destructive",
  skipped: "default",
};

const stopStatusLabels: Record<DeliveryStopStatus, string> = {
  pending: "Pending",
  arrived: "Arrived",
  delivered: "Delivered",
  failed: "Failed",
  skipped: "Skipped",
};

export function DeliveryTable({
  deliveries,
  onAssign,
  onView,
}: DeliveryTableProps) {
  const deliveryHydrated = useDeliveryStoreHydrated();
  const [isHydrated, setIsHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: hydration state initialization */
  useEffect(() => {
    if (deliveryHydrated) {
      setIsHydrated(true);
    }
  }, [deliveryHydrated]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "scheduledAt",
    direction: "desc",
  });
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const sortedDeliveries = useMemo(() => {
    return [...deliveries].sort((a, b) => {
      let aVal: string | number, bVal: string | number;

      switch (sortConfig.key) {
        case "deliveryNumber":
          aVal = a.deliveryNumber.toLowerCase();
          bVal = b.deliveryNumber.toLowerCase();
          break;
        case "customerName":
          aVal = a.stops[0]?.customerName?.toLowerCase() || "";
          bVal = b.stops[0]?.customerName?.toLowerCase() || "";
          break;
        case "scheduledAt":
          aVal = new Date(a.scheduledAt).getTime();
          bVal = new Date(b.scheduledAt).getTime();
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "truckPlateNumber":
          aVal = a.truckPlateNumber?.toLowerCase() || "";
          bVal = b.truckPlateNumber?.toLowerCase() || "";
          break;
        case "driverName":
          aVal = a.driverName?.toLowerCase() || "";
          bVal = b.driverName?.toLowerCase() || "";
          break;
        default:
          aVal = new Date(a.scheduledAt).getTime();
          bVal = new Date(b.scheduledAt).getTime();
      }

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [deliveries, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const toggleRow = (deliveryId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(deliveryId)) {
        next.delete(deliveryId);
      } else {
        next.add(deliveryId);
      }
      return next;
    });
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-border overflow-hidden animate-pulse">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Delivery #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Scheduled</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Truck</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Stops</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><div className="h-5 bg-muted rounded w-1/4 mx-auto" /></TableCell>
                  <TableCell className="font-mono"><div className="h-4 bg-muted rounded w-3/4" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell className="text-center"><div className="h-4 bg-muted rounded w-1/3 mx-auto" /></TableCell>
                  <TableCell className="text-center"><div className="h-5 bg-muted rounded w-1/2 mx-auto" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
                  <TableCell className="text-center"><div className="h-4 bg-muted rounded w-1/4 mx-auto" /></TableCell>
                  <TableCell className="text-right font-mono"><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
                  <TableCell className="text-right"><div className="h-8 bg-muted rounded w-24 mx-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(sortedDeliveries.length / ITEMS_PER_PAGE);
  const paginatedDeliveries = sortedDeliveries.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const getStatusBadge = (status: DeliveryStatus) => {
    const variant = statusVariants[status] || "default";
    return (
      <Badge variant={variant} className="capitalize">
        {statusLabels[status] || status}
      </Badge>
    );
  };

  const getStopStatusBadge = (status: DeliveryStopStatus) => {
    const variant = stopStatusVariants[status] || "default";
    return (
      <Badge variant={variant} className="text-xs capitalize">
        {stopStatusLabels[status] || status}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="cursor-pointer">
              <TableHead className="w-8"></TableHead>
              <TableHead onClick={() => handleSort("deliveryNumber")}>
                <div className="flex items-center gap-1">
                  Delivery #
                  {sortConfig.key === "deliveryNumber" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("customerName")}>
                <div className="flex items-center gap-1">
                  Customer
                  {sortConfig.key === "customerName" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("scheduledAt")} className="text-center">
                <div className="flex items-center justify-center gap-1">
                  Scheduled
                  {sortConfig.key === "scheduledAt" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("status")} className="text-center">
                <div className="flex items-center justify-center gap-1">
                  Status
                  {sortConfig.key === "status" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("truckPlateNumber")}>
                <div className="flex items-center gap-1">
                  Truck
                  {sortConfig.key === "truckPlateNumber" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("driverName")}>
                <div className="flex items-center gap-1">
                  Driver
                  {sortConfig.key === "driverName" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead className="text-center">Stops</TableHead>
              <TableHead className="text-right" onClick={() => handleSort("deliveryFee")}>
                <div className="flex items-center justify-end gap-1">
                  Fee
                </div>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedDeliveries.length > 0 ? (
              paginatedDeliveries.map((delivery) => {
                const isExpanded = expandedRows.has(delivery.id);
                const firstStop = delivery.stops[0];
                const completedStops = delivery.stops.filter((s) => s.status === "delivered").length;
                const totalStops = delivery.stops.length;
                const isAssigned = delivery.status === "assigned" || delivery.status === "on-delivery";
                const canAssign = delivery.status === "pending" && onAssign;
                const canView = onView;

                return (
                  <React.Fragment key={delivery.id}>
                    <TableRow>
                      {/* Expand column - matches header's first empty column */}
                      <TableCell className="w-8">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleRow(delivery.id)}
                          className="h-6 w-6 p-0"
                          aria-label={isExpanded ? "Collapse" : "Expand"}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      </TableCell>
                      {/* Delivery # column - separate from expand column */}
                      <TableCell className="font-medium font-mono">
                        {delivery.deliveryNumber}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{firstStop?.customerName || "Unknown"}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {firstStop?.address?.city}, {firstStop?.address?.province}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-sm font-mono">{format(new Date(delivery.scheduledAt), "MMM d, yyyy")}</span>
                          <span className="text-xs text-muted-foreground">{format(new Date(delivery.scheduledAt), "h:mm a")}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(delivery.status)}
                      </TableCell>
                      <TableCell>
                        {delivery.truckPlateNumber ? (
                          <div className="flex items-center gap-2">
                            <Truck className="w-4 h-4 text-muted-foreground" />
                            <span className="font-mono">{delivery.truckPlateNumber}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Not assigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {delivery.driverName ? (
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            <span>{delivery.driverName}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Not assigned</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-sm font-medium">{completedStops} / {totalStops}</span>
                          {delivery.stops.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleRow(delivery.id)}
                              className="h-6 w-6 p-0"
                              aria-label="Expand to see stops"
                            >
                              <ChevronDown className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(delivery.deliveryFee)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canView && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onView?.(delivery.id)}
                            >
                              <Map className="w-3 h-3 mr-1" />
                              View
                            </Button>
                          )}
                          {canAssign && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => onAssign?.(delivery.id)}
                            >
                              <Truck className="w-3 h-3 mr-1" />
                              Assign
                            </Button>
                          )}
                          {isAssigned && (
                            <Badge variant="secondary" className="text-xs">
                              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                              In Progress
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Stops Rows */}
                    {isExpanded && delivery.stops.length > 0 && (
                      <TableRow>
                        <TableCell colSpan={10} className="p-0">
                          <div className="bg-muted/50 border-t border-border">
                            <Table className="text-sm">
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-8"></TableHead>
                                  <TableHead>#</TableHead>
                                  <TableHead>Customer</TableHead>
                                  <TableHead>Address</TableHead>
                                  <TableHead className="text-center">Status</TableHead>
                                  <TableHead className="text-center">Est. Arrival</TableHead>
                                  <TableHead className="text-center">Actual Arrival</TableHead>
                                  <TableHead>Proof</TableHead>
                                  <TableHead>Notes</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {delivery.stops.map((stop, index) => (
                                  <TableRow key={stop.id}>
                                    <TableCell></TableCell>
                                    <TableCell className="font-mono text-center">{index + 1}</TableCell>
                                    <TableCell className="font-medium">{stop.customerName}</TableCell>
                                    <TableCell>
                                      <div className="text-sm">
                                        <p>{stop.address.addressLine1}</p>
                                        {stop.address.addressLine2 && <p className="text-xs text-muted-foreground">{stop.address.addressLine2}</p>}
                                        <p className="text-xs text-muted-foreground">{stop.address.city}, {stop.address.province}</p>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      {getStopStatusBadge(stop.status)}
                                    </TableCell>
                                    <TableCell className="text-center">
                                      {stop.estimatedArrival ? format(new Date(stop.estimatedArrival), "MMM d, h:mm a") : "-"}
                                    </TableCell>
                                    <TableCell className="text-center">
                                      {stop.actualArrival ? format(new Date(stop.actualArrival), "MMM d, h:mm a") : "-"}
                                    </TableCell>
                                    <TableCell className="text-center">
                                      {stop.proofOfDelivery ? (
                                        <CheckCircle className="w-4 h-4 text-success mx-auto" />
                                      ) : (
                                        <XCircle className="w-4 h-4 text-muted-foreground mx-auto" />
                                      )}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                                      {stop.instructions || stop.failureNotes || "-"}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No deliveries found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, sortedDeliveries.length)} of {sortedDeliveries.length} deliveries
          </p>
        </div>
      )}
    </div>
  );
}