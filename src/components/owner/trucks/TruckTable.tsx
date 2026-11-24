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
import { Truck, TruckStatus } from "@/types/entities";
import { ChevronDown, ChevronUp, Truck as TruckIcon, User, Calendar as CalendarIcon, Loader2, Map, Settings, XCircle } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

const ITEMS_PER_PAGE = 15;

interface TruckTableProps {
  trucks: Truck[];
  onEdit?: (truck: Truck) => void;
  onView?: (truck: Truck) => void;
  onDelete?: (truckId: string) => void;
}

const truckStatusVariants: Record<TruckStatus, "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
  available: "success",
  "on-delivery": "info",
  maintenance: "warning",
};

const truckStatusLabels: Record<TruckStatus, string> = {
  available: "Available",
  "on-delivery": "On Delivery",
  maintenance: "Maintenance",
};

export function TruckTable({
  trucks,
  onEdit,
  onView,
  onDelete,
}: TruckTableProps) {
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
    key: "name",
    direction: "asc",
  });
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const sortedTrucks = useMemo(() => {
    return [...trucks].sort((a, b) => {
      let aVal: string | number, bVal: string | number;

      switch (sortConfig.key) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "plateNumber":
          aVal = a.plateNumber.toLowerCase();
          bVal = b.plateNumber.toLowerCase();
          break;
        case "model":
          aVal = (a.model || "").toLowerCase();
          bVal = (b.model || "").toLowerCase();
          break;
        case "capacity":
          aVal = a.capacity;
          bVal = b.capacity;
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "driverName":
          aVal = (a.driverName || "").toLowerCase();
          bVal = (b.driverName || "").toLowerCase();
          break;
        case "nextMaintenanceAt":
          aVal = a.nextMaintenanceAt ? new Date(a.nextMaintenanceAt).getTime() : Infinity;
          bVal = b.nextMaintenanceAt ? new Date(b.nextMaintenanceAt).getTime() : Infinity;
          break;
        default:
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
      }

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [trucks, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const toggleRow = (truckId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(truckId)) {
        next.delete(truckId);
      } else {
        next.add(truckId);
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
                <TableHead>Truck</TableHead>
                <TableHead>Plate</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Maintenance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><div className="h-5 bg-muted rounded w-1/4 mx-auto" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-3/4" /></TableCell>
                  <TableCell className="font-mono"><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell className="text-right font-mono"><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
                  <TableCell className="text-center"><div className="h-5 bg-muted rounded w-1/2 mx-auto" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
                  <TableCell className="text-right"><div className="h-8 bg-muted rounded w-24 mx-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(sortedTrucks.length / ITEMS_PER_PAGE);
  const paginatedTrucks = sortedTrucks.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const getStatusBadge = (status: TruckStatus) => {
    const variant = truckStatusVariants[status] || "default";
    return (
      <Badge variant={variant} className="capitalize">
        {truckStatusLabels[status] || status}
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
              <TableHead onClick={() => handleSort("name")}>
                <div className="flex items-center gap-1">
                  Truck
                  {sortConfig.key === "name" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("plateNumber")}>
                <div className="flex items-center gap-1">
                  Plate
                  {sortConfig.key === "plateNumber" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("model")}>
                <div className="flex items-center gap-1">
                  Model
                  {sortConfig.key === "model" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("capacity")} className="text-right">
                <div className="flex items-center justify-end gap-1">
                  Capacity
                  {sortConfig.key === "capacity" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("status")} className="text-center">
                <div className="flex items-center justify-center gap-1">
                  Status
                  {sortConfig.key === "status" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("driverName")}>
                <div className="flex items-center gap-1">
                  Driver
                  {sortConfig.key === "driverName" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("nextMaintenanceAt")}>
                <div className="flex items-center gap-1">
                  Next Maintenance
                  {sortConfig.key === "nextMaintenanceAt" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedTrucks.length > 0 ? (
              paginatedTrucks.map((truck) => {
                const isExpanded = expandedRows.has(truck.id);
                const isOnDelivery = truck.status === "on-delivery";
                const canEdit = onEdit;
                const canView = onView;
                const canDelete = onDelete && truck.status !== "on-delivery";

                return (
                  <React.Fragment key={truck.id}>
                    <TableRow>
                      {/* Expand column - matches header's first empty column */}
                      <TableCell className="w-8">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleRow(truck.id)}
                          className="h-6 w-6 p-0"
                          aria-label={isExpanded ? "Collapse" : "Expand"}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      </TableCell>
                      {/* Truck name column - separate from expand column */}
                      <TableCell className="font-medium">{truck.name}</TableCell>
                      <TableCell className="font-mono">{truck.plateNumber}</TableCell>
                      <TableCell className="text-muted-foreground">{truck.model || "N/A"}</TableCell>
                      <TableCell className="text-right font-mono">{truck.capacity.toLocaleString()} kg</TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(truck.status)}
                      </TableCell>
                      <TableCell>
                        {truck.driverName ? (
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            <span>{truck.driverName}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {truck.nextMaintenanceAt ? (
                          <>
                            <CalendarIcon className="w-3 h-3 inline mr-1" />
                            {format(new Date(truck.nextMaintenanceAt), "MMM d, yyyy")}
                            {truck.lastMaintenanceAt && (
                              <span className="ml-2 text-xs text-muted-foreground">
                                (Last: {formatDistanceToNow(new Date(truck.lastMaintenanceAt), { addSuffix: true })})
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-muted-foreground">Not scheduled</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canView && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onView?.(truck)}
                            >
                              <Map className="w-3 h-3 mr-1" />
                              View
                            </Button>
                          )}
                          {canEdit && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => onEdit?.(truck)}
                              disabled={isOnDelivery}
                            >
                              <Settings className="w-3 h-3 mr-1" />
                              Edit
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => onDelete?.(truck.id)}
                            >
                              <XCircle className="w-3 h-3 mr-1" />
                              Delete
                            </Button>
                          )}
                          {isOnDelivery && (
                            <Badge variant="secondary" className="text-xs">
                              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                              On Delivery
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Details Row */}
                    {isExpanded && (
                      <TableRow>
                        <TableCell colSpan={9} className="p-0">
                          <div className="bg-muted/50 border-t border-border p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">GPS Device</p>
                                <p className="font-medium">{truck.gpsDeviceId || "Not configured"}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Insurance Expiry</p>
                                <p className="font-medium">
                                  {truck.insuranceExpiry ? format(new Date(truck.insuranceExpiry), "MMM d, yyyy") : "Not set"}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Registration Expiry</p>
                                <p className="font-medium">
                                  {truck.registrationExpiry ? format(new Date(truck.registrationExpiry), "MMM d, yyyy") : "Not set"}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Status</p>
                                <p className="font-medium">
                                  {truck.isActive ? "Active" : "Inactive"}
                                </p>
                              </div>
                              {truck.notes && (
                                <div className="lg:col-span-4">
                                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Notes</p>
                                  <p className="font-medium text-sm">{truck.notes}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <TruckIcon className="w-12 h-12 opacity-50" />
                    <p>No trucks registered</p>
                    <p className="text-sm">Click &quot;Add Truck&quot; to get started</p>
                  </div>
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
            Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, sortedTrucks.length)} of {sortedTrucks.length} trucks
          </p>
        </div>
      )}
    </div>
  );
}