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
import { Driver } from "@/types/entities";
import { ChevronDown, ChevronUp, Truck, User, Map, Settings, XCircle, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { format } from "date-fns";

const ITEMS_PER_PAGE = 15;

interface DriverTableProps {
  drivers: Driver[];
  onEdit?: (driver: Driver) => void;
  onView?: (driver: Driver) => void;
  onDelete?: (driverId: string) => void;
}

const driverStatusVariants: Record<Driver["status"], "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
  active: "success",
  inactive: "destructive",
  "on-delivery": "info",
  "on-break": "warning",
};

const driverStatusLabels: Record<Driver["status"], string> = {
  active: "Active",
  inactive: "Inactive",
  "on-delivery": "On Delivery",
  "on-break": "On Break",
};

export function DriverTable({
  drivers,
  onEdit,
  onView,
  onDelete,
}: DriverTableProps) {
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

  const sortedDrivers = useMemo(() => {
    return [...drivers].sort((a, b) => {
      let aVal: string | number, bVal: string | number;

      switch (sortConfig.key) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "phone":
          aVal = a.phone.toLowerCase();
          bVal = b.phone.toLowerCase();
          break;
        case "licenseNumber":
          aVal = a.licenseNumber.toLowerCase();
          bVal = b.licenseNumber.toLowerCase();
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "assignedTruckPlate":
          aVal = (a.assignedTruckPlate || "").toLowerCase();
          bVal = (b.assignedTruckPlate || "").toLowerCase();
          break;
        case "hireDate":
          aVal = new Date(a.hireDate).getTime();
          bVal = new Date(b.hireDate).getTime();
          break;
        case "licenseExpiry":
          aVal = new Date(a.licenseExpiry).getTime();
          bVal = new Date(b.licenseExpiry).getTime();
          break;
        default:
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
      }

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [drivers, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const toggleRow = (driverId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(driverId)) {
        next.delete(driverId);
      } else {
        next.add(driverId);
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
                <TableHead>Driver</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>License</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Assigned Truck</TableHead>
                <TableHead>Hire Date</TableHead>
                <TableHead>License Expiry</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><div className="h-5 bg-muted rounded w-1/4 mx-auto" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-3/4" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell className="font-mono"><div className="h-4 bg-muted rounded w-2/3" /></TableCell>
                  <TableCell className="text-center"><div className="h-5 bg-muted rounded w-1/2 mx-auto" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/2" /></TableCell>
                  <TableCell><div className="h-4 bg-muted rounded w-1/3" /></TableCell>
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

  const totalPages = Math.ceil(sortedDrivers.length / ITEMS_PER_PAGE);
  const paginatedDrivers = sortedDrivers.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const getStatusBadge = (status: Driver["status"]) => {
    const variant = driverStatusVariants[status] || "default";
    return (
      <Badge variant={variant} className="capitalize">
        {driverStatusLabels[status] || status}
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
                  Driver
                  {sortConfig.key === "name" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("phone")}>
                <div className="flex items-center gap-1">
                  Phone
                  {sortConfig.key === "phone" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("licenseNumber")}>
                <div className="flex items-center gap-1">
                  License
                  {sortConfig.key === "licenseNumber" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("status")} className="text-center">
                <div className="flex items-center justify-center gap-1">
                  Status
                  {sortConfig.key === "status" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("assignedTruckPlate")}>
                <div className="flex items-center gap-1">
                  Assigned Truck
                  {sortConfig.key === "assignedTruckPlate" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("hireDate")}>
                <div className="flex items-center gap-1">
                  Hire Date
                  {sortConfig.key === "hireDate" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead onClick={() => handleSort("licenseExpiry")}>
                <div className="flex items-center gap-1">
                  License Expiry
                  {sortConfig.key === "licenseExpiry" && (sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedDrivers.length > 0 ? (
              paginatedDrivers.map((driver) => {
                const isExpanded = expandedRows.has(driver.id);
                const isOnDelivery = driver.status === "on-delivery";
                const canEdit = onEdit;
                const canView = onView;
                const canDelete = onDelete && !driver.assignedTruckId;

                return (
                  <React.Fragment key={driver.id}>
                    <TableRow>
                      {/* Expand column - matches header's first empty column */}
                      <TableCell className="w-8">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleRow(driver.id)}
                          className="h-6 w-6 p-0"
                          aria-label={isExpanded ? "Collapse" : "Expand"}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      </TableCell>
                      {/* Driver name column - separate from expand column */}
                      <TableCell className="font-medium">{driver.name}</TableCell>
                      <TableCell className="text-muted-foreground">{driver.phone}</TableCell>
                      <TableCell className="font-mono text-sm">{driver.licenseNumber}</TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(driver.status)}
                      </TableCell>
                      <TableCell>
                        {driver.assignedTruckPlate ? (
                          <div className="flex items-center gap-2">
                            <Truck className="w-4 h-4 text-muted-foreground" />
                            <span className="font-mono">{driver.assignedTruckPlate}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{format(new Date(driver.hireDate), "MMM d, yyyy")}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(driver.licenseExpiry), "MMM d, yyyy")}
                        {new Date(driver.licenseExpiry) < new Date() && (
                          <span className="ml-2 text-xs text-destructive">
                            <AlertCircle className="w-3 h-3 inline mr-1" />
                            EXPIRED
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canView && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onView?.(driver)}
                            >
                              <Map className="w-3 h-3 mr-1" />
                              View
                            </Button>
                          )}
                          {canEdit && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => onEdit?.(driver)}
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
                              onClick={() => onDelete?.(driver.id)}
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
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Email</p>
                                <p className="font-medium">{driver.email || "Not provided"}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Address</p>
                                <p className="font-medium text-sm">{driver.address}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">License Expiry</p>
                                <p className="font-medium">
                                  {format(new Date(driver.licenseExpiry), "MMM d, yyyy")}
                                  {new Date(driver.licenseExpiry) < new Date() && (
                                    <span className="ml-2 text-xs text-destructive">
                                      <AlertCircle className="w-3 h-3 inline mr-1" />
                                      EXPIRED
                                    </span>
                                  )}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">GPS Status</p>
                                <p className="font-medium">
                                  {driver.isGpsActive ? (
                                    <span className="flex items-center gap-1 text-green-600">
                                      <CheckCircle className="w-3 h-3" />
                                      Active
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">Inactive</span>
                                  )}
                                </p>
                              </div>
                              {driver.emergencyContact && (
                                <div className="lg:col-span-4">
                                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Emergency Contact</p>
                                  <p className="font-medium text-sm">
                                    {driver.emergencyContact.name} - {driver.emergencyContact.phone} ({driver.emergencyContact.relationship})
                                  </p>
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
                    <User className="w-12 h-12 opacity-50" />
                    <p>No drivers registered</p>
                    <p className="text-sm">Click &quot;Add Driver&quot; to get started</p>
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
            Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, sortedDrivers.length)} of {sortedDrivers.length} drivers
          </p>
        </div>
      )}
    </div>
  );
}