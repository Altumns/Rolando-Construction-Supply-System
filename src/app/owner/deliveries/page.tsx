"use client";

import { useState, useCallback, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Truck, Plus, Package, Users } from "lucide-react";
import { useDeliveries, useTrucks, useDrivers, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { DeliveryFilters } from "@/components/owner/deliveries/DeliveryFilters";
import { DeliveryTable } from "@/components/owner/deliveries/DeliveryTable";
import { AssignDeliveryDialog } from "@/components/owner/deliveries/AssignDeliveryDialog";
import { DeliveryDetailDialog } from "@/components/owner/deliveries/DeliveryDetailDialog";
import { Truck as TruckType, Driver } from "@/types/entities";

function DeliveriesPageContent() {
  const deliveryHydrated = useDeliveryStoreHydrated();

  // Compute hydrated state directly - no need for useEffect
  const isHydrated = deliveryHydrated;

  const deliveries = useDeliveries({});
  const trucks = useTrucks();
  const drivers = useDrivers();

  const [activeTab, setActiveTab] = useState<"deliveries" | "trucks" | "drivers">("deliveries");
  const [assignOpen, setAssignOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null);

  // Filters state
  const [filters, setFilters] = useState<{
    search: string;
    status: string;
    truckId: string;
    driverId: string;
    startDate: string;
    endDate: string;
  }>({
    search: "",
    status: "all",
    truckId: "",
    driverId: "",
    startDate: "",
    endDate: "",
  });

  const filteredDeliveries = deliveries.filter((delivery) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const customerName = delivery.stops[0]?.customerName?.toLowerCase() || "";
      if (
        !delivery.deliveryNumber.toLowerCase().includes(q) &&
        !customerName.includes(q) &&
        !delivery.orderId.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filters.status !== "all" && delivery.status !== filters.status) {
      return false;
    }
    if (filters.truckId && delivery.truckId !== filters.truckId) {
      return false;
    }
    if (filters.driverId && delivery.driverId !== filters.driverId) {
      return false;
    }
    if (filters.startDate && delivery.scheduledAt < filters.startDate) {
      return false;
    }
    if (filters.endDate && delivery.scheduledAt > filters.endDate) {
      return false;
    }
    return true;
  });

  const handleAssign = useCallback((deliveryId: string) => {
    setSelectedDeliveryId(deliveryId);
    setAssignOpen(true);
  }, []);

  const handleView = useCallback((deliveryId: string) => {
    setSelectedDeliveryId(deliveryId);
    setDetailOpen(true);
  }, []);

  const handleSuccess = useCallback(() => {
    setSelectedDeliveryId(null);
  }, []);

  const selectedDelivery = selectedDeliveryId ? deliveries.find(d => d.id === selectedDeliveryId) || null : null;

  if (!isHydrated) {
    return (
      <Suspense fallback={
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-10 bg-muted rounded w-1/3" />
          <div className="h-64 bg-muted rounded" />
        </div>
      }>
        <DeliveriesPageContent />
      </Suspense>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Delivery Management</h1>
          <p className="text-muted-foreground">Manage deliveries, trucks, and drivers</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { setSelectedDeliveryId(null); setAssignOpen(true); }} disabled={filteredDeliveries.filter(d => d.status === "pending").length === 0}>
          <Plus className="w-4 h-4 mr-2" />
          Assign Delivery
        </Button>
        <Button variant="outline" onClick={() => setActiveTab("trucks")}>
          <Truck className="w-4 h-4 mr-2" />
          Trucks
        </Button>
        <Button variant="outline" onClick={() => setActiveTab("drivers")}>
          <Users className="w-4 h-4 mr-2" />
          Drivers
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value: "deliveries" | "trucks" | "drivers") => setActiveTab(value)} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="deliveries">
            <Package className="w-4 h-4 mr-2" />
            Deliveries ({filteredDeliveries.length})
          </TabsTrigger>
          <TabsTrigger value="trucks">
            <Truck className="w-4 h-4 mr-2" />
            Trucks ({trucks.length})
          </TabsTrigger>
          <TabsTrigger value="drivers">
            <Users className="w-4 h-4 mr-2" />
            Drivers ({drivers.length})
          </TabsTrigger>
        </TabsList>

        {/* Deliveries Tab */}
        <TabsContent value="deliveries">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Deliveries
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <DeliveryFilters
                trucks={trucks.map(t => ({ id: t.id, plateNumber: t.plateNumber, name: t.name }))}
                drivers={drivers.map(d => ({ id: d.id, name: d.name }))}
                filters={filters}
                onFiltersChange={setFilters}
              />
              <DeliveryTable
                deliveries={filteredDeliveries}
                onAssign={handleAssign}
                onView={handleView}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trucks Tab */}
        <TabsContent value="trucks">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Truck Management
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <TrucksTable trucks={trucks} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Drivers Tab */}
        <TabsContent value="drivers">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Driver Management
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <DriversTable drivers={drivers} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Assign Delivery Dialog */}
      <AssignDeliveryDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        delivery={selectedDelivery}
        onSuccess={handleSuccess}
      />

      {/* Delivery Detail Dialog */}
      <DeliveryDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        delivery={selectedDelivery}
      />
    </div>
  );
}

// Simple Trucks Table Component
function TrucksTable({ trucks }: { trucks: TruckType[] }) {
  const truckStatusVariants: Record<TruckType["status"], "default" | "success" | "destructive" | "warning" | "info"> = {
    available: "success",
    "on-delivery": "info",
    maintenance: "warning",
  };

  const truckStatusLabels: Record<TruckType["status"], string> = {
    available: "Available",
    "on-delivery": "On Delivery",
    maintenance: "Maintenance",
  };

  if (trucks.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Truck className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No trucks registered</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Truck</th>
              <th className="px-4 py-3 text-left font-medium">Plate</th>
              <th className="px-4 py-3 text-left font-medium">Model</th>
              <th className="px-4 py-3 text-left font-medium">Capacity</th>
              <th className="px-4 py-3 text-center font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Driver</th>
              <th className="px-4 py-3 text-left font-medium">Maintenance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {trucks.map((truck) => (
              <tr key={truck.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{truck.name}</td>
                <td className="px-4 py-3 font-mono">{truck.plateNumber}</td>
                <td className="px-4 py-3 text-muted-foreground">{truck.model || "N/A"}</td>
                <td className="px-4 py-3 text-right font-mono">{truck.capacity.toLocaleString()} kg</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    truckStatusVariants[truck.status] === "success" ? "bg-green-100 text-green-800" :
                    truckStatusVariants[truck.status] === "info" ? "bg-blue-100 text-blue-800" :
                    "bg-yellow-100 text-yellow-800"
                  }`}>
                    {truckStatusLabels[truck.status]}
                  </span>
                </td>
                <td className="px-4 py-3">{truck.driverName || "Unassigned"}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {truck.nextMaintenanceAt ? new Date(truck.nextMaintenanceAt).toLocaleDateString() : "Not scheduled"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Simple Drivers Table Component
function DriversTable({ drivers }: { drivers: Driver[] }) {
  const driverStatusVariants: Record<Driver["status"], "default" | "success" | "destructive" | "warning" | "info"> = {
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

  if (drivers.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No drivers registered</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Driver</th>
              <th className="px-4 py-3 text-left font-medium">Phone</th>
              <th className="px-4 py-3 text-left font-medium">License</th>
              <th className="px-4 py-3 text-center font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Assigned Truck</th>
              <th className="px-4 py-3 text-left font-medium">Hire Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {drivers.map((driver) => (
              <tr key={driver.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{driver.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{driver.phone}</td>
                <td className="px-4 py-3 font-mono text-sm">{driver.licenseNumber}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    driverStatusVariants[driver.status] === "success" ? "bg-green-100 text-green-800" :
                    driverStatusVariants[driver.status] === "info" ? "bg-blue-100 text-blue-800" :
                    driverStatusVariants[driver.status] === "warning" ? "bg-yellow-100 text-yellow-800" :
                    "bg-red-100 text-red-800"
                  }`}>
                    {driverStatusLabels[driver.status]}
                  </span>
                </td>
                <td className="px-4 py-3">{driver.assignedTruckPlate || "Unassigned"}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{new Date(driver.hireDate).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Wrapper with Suspense for hydration
export default function DeliveriesPage() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <DeliveriesPageContent />
    </Suspense>
  );
}