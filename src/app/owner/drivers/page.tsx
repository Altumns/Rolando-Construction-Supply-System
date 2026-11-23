"use client";

import { useState, useCallback, useMemo, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { User, Plus, MapPin, Phone, Mail, IdCard, Calendar, Truck, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { useDrivers, useDeliveryStoreHydrated, useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { DriverFilters } from "@/components/owner/drivers/DriverFilters";
import { DriverTable } from "@/components/owner/drivers/DriverTable";
import { DriverDialog } from "@/components/owner/drivers/DriverDialog";
import { format, formatDistanceToNow } from "date-fns";
import { Driver } from "@/types/entities";
import { toast } from "@/components/ui/use-toast";

function DriversPageContent() {
  const deliveryHydrated = useDeliveryStoreHydrated();

  // Compute hydrated state directly - no need for useEffect
  const isHydrated = deliveryHydrated;

  const drivers = useDrivers(useMemo(() => ({}), []));

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [viewingDriver, setViewingDriver] = useState<Driver | null>(null);

  // Filters state
  const [filters, setFilters] = useState<{
    search: string;
    status: string;
    licenseExpiring: boolean;
  }>({
    search: "",
    status: "all",
    licenseExpiring: false,
  });

  // Filter drivers
  const filteredDrivers = drivers.filter((driver) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !driver.name.toLowerCase().includes(q) &&
        !driver.licenseNumber.toLowerCase().includes(q) &&
        !driver.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filters.status !== "all" && driver.status !== filters.status) {
      return false;
    }
    if (filters.licenseExpiring) {
      const expiryDate = new Date(driver.licenseExpiry);
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      if (expiryDate > thirtyDaysFromNow) {
        return false;
      }
    }
    return true;
  });

  const handleNewDriver = useCallback(() => {
    setEditingDriver(null);
    setDialogOpen(true);
  }, []);

  const handleEdit = useCallback((driver: Driver) => {
    setEditingDriver(driver);
    setDialogOpen(true);
  }, []);

  const handleView = useCallback((driver: Driver) => {
    setViewingDriver(driver);
  }, []);

  const handleDelete = useCallback((driverId: string) => {
    if (confirm("Are you sure you want to delete this driver? This action cannot be undone.")) {
      const { deleteDriver } = useDeliveryStore.getState();
      const success = deleteDriver(driverId);
      if (success) {
        toast({ title: "Driver deleted successfully" });
      }
    }
  }, []);

  const handleSuccess = useCallback(() => {
    setEditingDriver(null);
    setViewingDriver(null);
    setDialogOpen(false);
  }, []);

  if (!isHydrated) {
    return (
      <Suspense fallback={
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-10 bg-muted rounded w-1/3" />
          <div className="h-64 bg-muted rounded" />
        </div>
      }>
        <DriversPageContent />
      </Suspense>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Driver Management</h1>
          <p className="text-muted-foreground">Manage drivers, licenses, assignments, and emergency contacts</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleNewDriver}>
          <Plus className="w-4 h-4 mr-2" />
          Add Driver
        </Button>
      </div>

      {/* Filters */}
      <DriverFilters
        drivers={drivers.map(d => ({ id: d.id, name: d.name }))}
        filters={filters}
        onFiltersChange={setFilters}
      />

      {/* Driver Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Drivers ({filteredDrivers.length} of {drivers.length})
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <DriverTable
            drivers={filteredDrivers}
            onEdit={handleEdit}
            onView={handleView}
            onDelete={handleDelete}
          />
        </CardContent>
      </Card>

      {/* Edit/Add Driver Dialog */}
      <DriverDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        driver={editingDriver}
        onSuccess={handleSuccess}
      />

      {/* View Driver Dialog */}
      {viewingDriver && (
        <DriverDetailDialog
          open={!!viewingDriver}
          onOpenChange={() => setViewingDriver(null)}
          driver={viewingDriver}
        />
      )}
    </div>
  );
}

// Driver Detail Dialog Component
function DriverDetailDialog({
  open,
  onOpenChange,
  driver,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver: Driver;
}) {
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

  const isLicenseExpiringSoon = () => {
    const expiryDate = new Date(driver.licenseExpiry);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiryDate <= thirtyDaysFromNow && expiryDate >= new Date();
  };

  const isLicenseExpired = () => {
    return new Date(driver.licenseExpiry) < new Date();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            {driver.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status Badges */}
          <div className="flex flex-wrap items-center gap-3">
            <Badge
              variant={driverStatusVariants[driver.status]}
              className="text-sm"
            >
              {driverStatusLabels[driver.status]}
            </Badge>
            {driver.isGpsActive ? (
              <Badge variant="success" className="text-sm">
                <CheckCircle className="w-3 h-3 mr-1" />
                GPS Active
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-sm">
                <XCircle className="w-3 h-3 mr-1" />
                GPS Inactive
              </Badge>
            )}
            {isLicenseExpired() && (
              <Badge variant="destructive" className="text-sm">
                <AlertTriangle className="w-3 h-3 mr-1" />
                License Expired
              </Badge>
            )}
            {isLicenseExpiringSoon() && !isLicenseExpired() && (
              <Badge variant="warning" className="text-sm">
                <AlertTriangle className="w-3 h-3 mr-1" />
                License Expiring Soon
              </Badge>
            )}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Phone</p>
              <p className="font-medium flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground" />
                {driver.phone}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Email</p>
              <p className="font-medium flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                {driver.email || "Not provided"}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">License Number</p>
              <p className="font-medium font-mono text-sm flex items-center gap-2">
                <IdCard className="w-4 h-4 text-muted-foreground" />
                {driver.licenseNumber}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">License Expiry</p>
              <p className="font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                {format(new Date(driver.licenseExpiry), "MMM d, yyyy")}
                {isLicenseExpired() && (
                  <span className="ml-2 text-xs text-destructive">
                    <AlertTriangle className="w-3 h-3 inline mr-1" />
                    EXPIRED
                  </span>
                )}
                {isLicenseExpiringSoon() && !isLicenseExpired() && (
                  <span className="ml-2 text-xs text-yellow-600">
                    <AlertTriangle className="w-3 h-3 inline mr-1" />
                    Expires in {"<30 days"}
                  </span>
                )}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Address</p>
              <p className="font-medium text-sm flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                {driver.address}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Assigned Truck</p>
              <p className="font-medium flex items-center gap-2">
                <Truck className="w-4 h-4 text-muted-foreground" />
                {driver.assignedTruckPlate ? (
                  <>
                    {driver.assignedTruckPlate}
                    {driver.assignedTruckId && (
                      <span className="ml-2 text-xs text-muted-foreground">({driver.assignedTruckId})</span>
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground">Unassigned</span>
                )}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Hire Date</p>
              <p className="font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                {format(new Date(driver.hireDate), "MMM d, yyyy")}
                <span className="text-xs text-muted-foreground">
                  ({formatDistanceToNow(new Date(driver.hireDate), { addSuffix: true })})
                </span>
              </p>
            </div>
            <div className="space-y-2">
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
                {driver.lastGpsUpdate && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    Last update: {formatDistanceToNow(new Date(driver.lastGpsUpdate), { addSuffix: true })}
                  </span>
                )}
              </p>
            </div>
          </div>

          {driver.emergencyContact && (
            <div className="space-y-2 p-4 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Emergency Contact</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="font-medium">{driver.emergencyContact.name}</p>
                  <p className="text-muted-foreground">{driver.emergencyContact.relationship}</p>
                </div>
                <div>
                  <p className="font-medium">{driver.emergencyContact.phone}</p>
                </div>
              </div>
            </div>
          )}

          {/* Created/Updated */}
          <div className="pt-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
            <span>Created: {format(new Date(driver.createdAt), "MMM d, yyyy h:mm a")}</span>
            <span>Updated: {format(new Date(driver.updatedAt), "MMM d, yyyy h:mm a")}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Wrapper with Suspense for hydration
export default function DriversPage() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <DriversPageContent />
    </Suspense>
  );
}