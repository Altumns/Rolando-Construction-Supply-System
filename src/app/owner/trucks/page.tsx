"use client";

import { useState, useCallback, useEffect, useMemo, Suspense } from "react";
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
import { Truck, Plus, User, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { useTrucks, useDrivers, useDeliveryStoreHydrated, useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { TruckFilters } from "@/components/owner/trucks/TruckFilters";
import { TruckTable } from "@/components/owner/trucks/TruckTable";
import { TruckDialog } from "@/components/owner/trucks/TruckDialog";
import { format } from "date-fns";
import { Truck as TruckType } from "@/types/entities";
import { toast } from "@/components/ui/use-toast";

function TrucksPageContent() {
  const deliveryHydrated = useDeliveryStoreHydrated();

  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (deliveryHydrated) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsHydrated(true);
    }
  }, [deliveryHydrated]);

  const trucks = useTrucks(useMemo(() => ({}), []));
  const drivers = useDrivers(useMemo(() => ({}), []));

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTruck, setEditingTruck] = useState<TruckType | null>(null);
  const [viewingTruck, setViewingTruck] = useState<TruckType | null>(null);

  // Filters state
  const [filters, setFilters] = useState<{
    search: string;
    status: string;
    driverId: string;
    maintenanceOverdue: boolean;
  }>({
    search: "",
    status: "all",
    driverId: "",
    maintenanceOverdue: false,
  });

  // Filter trucks
  const filteredTrucks = trucks.filter((truck) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !truck.name.toLowerCase().includes(q) &&
        !truck.plateNumber.toLowerCase().includes(q) &&
        !(truck.model?.toLowerCase().includes(q))
      ) {
        return false;
      }
    }
    if (filters.status !== "all" && truck.status !== filters.status) {
      return false;
    }
    if (filters.driverId) {
      if (filters.driverId === "unassigned") {
        if (truck.driverId) return false;
      } else if (truck.driverId !== filters.driverId) {
        return false;
      }
    }
    if (filters.maintenanceOverdue) {
      if (!truck.nextMaintenanceAt || new Date(truck.nextMaintenanceAt) >= new Date()) {
        return false;
      }
    }
    return true;
  });

  const handleNewTruck = useCallback(() => {
    setEditingTruck(null);
    setDialogOpen(true);
  }, []);

  const handleEdit = useCallback((truck: TruckType) => {
    setEditingTruck(truck);
    setDialogOpen(true);
  }, []);

  const handleView = useCallback((truck: TruckType) => {
    setViewingTruck(truck);
  }, []);

  const handleDelete = useCallback((truckId: string) => {
    if (confirm("Are you sure you want to delete this truck? This action cannot be undone.")) {
      const { deleteTruck } = useDeliveryStore.getState();
      const success = deleteTruck(truckId);
      if (success) {
        toast({ title: "Truck deleted successfully" });
      }
    }
  }, []);

  const handleSuccess = useCallback(() => {
    setEditingTruck(null);
    setViewingTruck(null);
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
        <TrucksPageContent />
      </Suspense>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Truck Management</h1>
          <p className="text-muted-foreground">Manage fleet trucks, assignments, and maintenance</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleNewTruck}>
          <Plus className="w-4 h-4 mr-2" />
          Add Truck
        </Button>
      </div>

      {/* Filters */}
      <TruckFilters
        trucks={trucks.map(t => ({ id: t.id, plateNumber: t.plateNumber, name: t.name }))}
        drivers={drivers.map(d => ({ id: d.id, name: d.name }))}
        filters={filters}
        onFiltersChange={setFilters}
      />

      {/* Truck Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Truck className="w-5 h-5" />
              Trucks ({filteredTrucks.length} of {trucks.length})
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <TruckTable
            trucks={filteredTrucks}
            onEdit={handleEdit}
            onView={handleView}
            onDelete={handleDelete}
          />
        </CardContent>
      </Card>

      {/* Edit/Add Truck Dialog */}
      <TruckDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        truck={editingTruck}
        onSuccess={handleSuccess}
      />

      {/* View Truck Dialog */}
      {viewingTruck && (
        <TruckDetailDialog
          open={!!viewingTruck}
          onOpenChange={() => setViewingTruck(null)}
          truck={viewingTruck}
        />
      )}
    </div>
  );
}

// Truck Detail Dialog Component
function TruckDetailDialog({
  open,
  onOpenChange,
  truck,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: TruckType;
}) {
  const truckStatusVariants: Record<TruckType["status"], "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
    available: "success",
    "on-delivery": "info",
    maintenance: "warning",
  };

  const truckStatusLabels: Record<TruckType["status"], string> = {
    available: "Available",
    "on-delivery": "On Delivery",
    maintenance: "Maintenance",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5" />
            {truck.name} ({truck.plateNumber})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status Badge */}
          <div className="flex items-center gap-3">
            <Badge
              variant={truckStatusVariants[truck.status]}
              className="text-sm"
            >
              {truckStatusLabels[truck.status]}
            </Badge>
            {truck.isActive ? (
              <Badge variant="success" className="text-sm">
                <CheckCircle className="w-3 h-3 mr-1" />
                Active
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-sm">
                <XCircle className="w-3 h-3 mr-1" />
                Inactive
              </Badge>
            )}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Model</p>
              <p className="font-medium">{truck.model || "Not specified"}</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Capacity</p>
              <p className="font-medium">{truck.capacity.toLocaleString()} kg</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Assigned Driver</p>
              <p className="font-medium flex items-center gap-2">
                {truck.driverName ? (
                  <>
                    <User className="w-4 h-4 text-muted-foreground" />
                    {truck.driverName}
                  </>
                ) : (
                  <span className="text-muted-foreground">Unassigned</span>
                )}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">GPS Device</p>
              <p className="font-medium">{truck.gpsDeviceId || "Not configured"}</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Last Maintenance</p>
              <p className="font-medium">
                {truck.lastMaintenanceAt ? format(new Date(truck.lastMaintenanceAt), "MMM d, yyyy") : "Not recorded"}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Next Maintenance Due</p>
              <p className="font-medium">
                {truck.nextMaintenanceAt ? (
                  <>
                    {format(new Date(truck.nextMaintenanceAt), "MMM d, yyyy")}
                    {new Date(truck.nextMaintenanceAt) < new Date() && (
                      <span className="ml-2 text-xs text-destructive">
                        <AlertTriangle className="w-3 h-3 inline mr-1" />
                        OVERDUE
                      </span>
                    )}
                  </>
                ) : (
                  "Not scheduled"
                )}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Insurance Expiry</p>
              <p className="font-medium">
                {truck.insuranceExpiry ? format(new Date(truck.insuranceExpiry), "MMM d, yyyy") : "Not set"}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Registration Expiry</p>
              <p className="font-medium">
                {truck.registrationExpiry ? format(new Date(truck.registrationExpiry), "MMM d, yyyy") : "Not set"}
              </p>
            </div>
          </div>

          {truck.notes && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Notes</p>
              <p className="font-medium text-sm">{truck.notes}</p>
            </div>
          )}

          {/* Created/Updated */}
          <div className="pt-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
            <span>Created: {format(new Date(truck.createdAt), "MMM d, yyyy h:mm a")}</span>
            <span>Updated: {format(new Date(truck.updatedAt), "MMM d, yyyy h:mm a")}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Wrapper with Suspense for hydration
export default function TrucksPage() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <TrucksPageContent />
    </Suspense>
  );
}