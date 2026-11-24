"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  Delivery,
  DeliveryStop,
  DeliveryRoute,
  Truck,
  Driver,
} from "@/types/entities";
import { generateId } from "@/lib/utils";

interface DeliveryState {
  // State
  deliveries: Delivery[];
  trucks: Truck[];
  drivers: Driver[];
  routes: DeliveryRoute[];
  isLoading: boolean;
  error: string | null;
  hydrated: boolean;

  // Memoized filtered results (to prevent infinite re-renders with useShallow)
  _filteredTrucksCache: Map<string, Truck[]>;
  _filteredDriversCache: Map<string, Driver[]>;

  // Actions - Deliveries
  getDeliveries: (filters?: {
    status?: Delivery["status"];
    truckId?: string;
    driverId?: string;
    startDate?: string;
    endDate?: string;
  }) => Delivery[];
  getDelivery: (id: string) => Delivery | undefined;
  createDelivery: (data: Partial<Delivery>) => Delivery;
  updateDelivery: (id: string, updates: Partial<Delivery>) => Delivery | null;
  updateDeliveryStatus: (id: string, status: Delivery["status"], updatedBy: string) => boolean;
  assignDelivery: (deliveryId: string, truckId: string, driverId: string) => boolean;
  addDeliveryStop: (deliveryId: string, stop: Omit<DeliveryStop, "id" | "sequence">) => DeliveryStop;
  updateDeliveryStop: (deliveryId: string, stopId: string, updates: Partial<DeliveryStop>) => boolean;
  completeDeliveryStop: (deliveryId: string, stopId: string, proofPhotoId?: string, notes?: string) => boolean;
  failDeliveryStop: (deliveryId: string, stopId: string, reason: string, notes?: string) => boolean;

  // Actions - Trucks
  getTrucks: (filters?: { status?: Truck["status"] }) => Truck[];
  getTruck: (id: string) => Truck | undefined;
  createTruck: (data: Omit<Truck, "id" | "createdAt" | "updatedAt">) => Truck;
  updateTruck: (id: string, updates: Partial<Truck>) => Truck | null;
  deleteTruck: (id: string) => boolean;

  // Actions - Drivers
  getDrivers: (filters?: { status?: Driver["status"] }) => Driver[];
  getDriver: (id: string) => Driver | undefined;
  createDriver: (data: Omit<Driver, "id" | "createdAt" | "updatedAt">) => Driver;
  updateDriver: (id: string, updates: Partial<Driver>) => Driver | null;
  deleteDriver: (id: string) => boolean;

  // Actions - Routes
  getRoutes: () => DeliveryRoute[];
  getRoute: (id: string) => DeliveryRoute | undefined;
  createRoute: (data: Omit<DeliveryRoute, "id" | "createdAt" | "updatedAt">) => DeliveryRoute;
  updateRoute: (id: string, updates: Partial<DeliveryRoute>) => DeliveryRoute | null;

  // GPS Simulation
  simulateGPSUpdate: (deliveryId: string) => void;
  startGPSSimulation: (deliveryId: string) => void;
  stopGPSSimulation: (deliveryId: string) => void;
}

// Initial data
const INITIAL_TRUCKS: Truck[] = [
  {
    id: "truck-1",
    plateNumber: "ABC-1234",
    name: "Truck 1",
    model: "Isuzu NPR",
    capacity: 3000,
    status: "available",
    driverId: "user-driver-1",
    lastMaintenanceAt: "2024-01-15T08:00:00Z",
    nextMaintenanceAt: "2024-07-15T08:00:00Z",
    gpsDeviceId: "gps-001",
    isActive: true,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "truck-2",
    plateNumber: "XYZ-5678",
    name: "Truck 2",
    model: "Mitsubishi Canter",
    capacity: 2500,
    status: "available",
    driverId: "user-driver-2",
    lastMaintenanceAt: "2024-02-01T08:00:00Z",
    nextMaintenanceAt: "2024-08-01T08:00:00Z",
    gpsDeviceId: "gps-002",
    isActive: true,
    createdAt: "2024-02-01T08:00:00Z",
    updatedAt: "2024-02-01T08:00:00Z",
  },
];

const INITIAL_DRIVERS: Driver[] = [
  {
    id: "user-driver-1",
    name: "Juan Reyes",
    phone: "+63 919 345 6789",
    email: "driver1@rcs.com",
    licenseNumber: "N12-34-567890",
    licenseExpiry: "2026-03-15",
    address: "Quezon City",
    assignedTruckId: "truck-1",
    status: "active",
    hireDate: "2024-03-01",
    isGpsActive: false,
    currentLocation: { lat: 14.5995, lng: 120.9842 }, // Quezon City
    createdAt: "2024-03-01T08:00:00Z",
    updatedAt: "2024-03-01T08:00:00Z",
  },
  {
    id: "user-driver-2",
    name: "Pedro Garcia",
    phone: "+63 920 456 7890",
    email: "driver2@rcs.com",
    licenseNumber: "N12-34-567891",
    licenseExpiry: "2026-04-20",
    address: "Makati",
    assignedTruckId: "truck-2",
    status: "active",
    hireDate: "2024-03-15",
    isGpsActive: false,
    currentLocation: { lat: 14.5547, lng: 121.0244 }, // Makati
    createdAt: "2024-03-15T08:00:00Z",
    updatedAt: "2024-03-15T08:00:00Z",
  },
];

const INITIAL_DELIVERIES: Delivery[] = [
  {
    id: "DEL-2024-015",
    deliveryNumber: "DEL-2024-015",
    orderId: "ORD-2024-045",
    orderType: "online",
    truckId: "truck-1",
    truckPlateNumber: "ABC-1234",
    driverId: "user-driver-1",
    driverName: "Juan Reyes",
    status: "assigned",
    scheduledAt: "2024-12-15T08:00:00Z",
    stops: [
      {
        id: "stop-1",
        orderId: "ORD-2024-045",
        orderNumber: "ORD-2024-045",
        customerId: "cust-1",
        customerName: "Maria Santos",
        customerPhone: "+63 917 123 4567",
        address: {
          id: "addr-1",
          label: "Home",
          recipientName: "Maria Santos",
          phone: "+63 917 123 4567",
          addressLine1: "123 Epifanio delos Santos Ave",
          city: "Quezon City",
          province: "Metro Manila",
          postalCode: "1100",
          isDefault: true,
        },
        sequence: 1,
        status: "pending",
        instructions: "Call upon arrival",
        estimatedArrival: "2024-12-15T08:30:00Z",
        latitude: 14.5995,
        longitude: 120.9842,
        statusHistory: [],
      },
    ],
    totalDistance: 12.5,
    estimatedDuration: 45,
    deliveryFee: 200,
    isGpsActive: false,
    createdAt: "2024-12-14T10:00:00Z",
    updatedAt: "2024-12-14T10:00:00Z",
    gpsHistory: [],
  },
  {
    id: "DEL-2024-016",
    deliveryNumber: "DEL-2024-016",
    orderId: "ORD-2024-046",
    orderType: "online",
    truckId: "truck-2",
    truckPlateNumber: "XYZ-5678",
    driverId: "user-driver-2",
    driverName: "Pedro Garcia",
    status: "pending",
    scheduledAt: "2024-12-15T10:00:00Z",
    stops: [
      {
        id: "stop-2",
        orderId: "ORD-2024-046",
        orderNumber: "ORD-2024-046",
        customerId: "cust-2",
        customerName: "Construction Co.",
        customerPhone: "+63 918 234 5678",
        address: {
          id: "addr-2",
          label: "Warehouse",
          recipientName: "Construction Co.",
          phone: "+63 918 234 5678",
          addressLine1: "456 Ayala Ave",
          city: "Makati",
          province: "Metro Manila",
          postalCode: "1200",
          isDefault: true,
        },
        sequence: 1,
        status: "pending",
        instructions: "Deliver to warehouse entrance",
        estimatedArrival: "2024-12-15T10:30:00Z",
        latitude: 14.5547,
        longitude: 121.0244,
        statusHistory: [],
      },
    ],
    totalDistance: 8.2,
    estimatedDuration: 30,
    deliveryFee: 150,
    isGpsActive: false,
    createdAt: "2024-12-14T11:00:00Z",
    updatedAt: "2024-12-14T11:00:00Z",
    gpsHistory: [],
  },
];

const INITIAL_ROUTES: DeliveryRoute[] = [
  {
    id: "route-1",
    name: "Quezon City Loop",
    description: "Standard QC delivery route",
    stops: [
      { id: "stop-1", address: "Quezon City Hall", latitude: 14.6488, longitude: 121.0456, sequence: 1 },
      { id: "stop-2", address: "SM North EDSA", latitude: 14.6558, longitude: 121.0344, sequence: 2 },
      { id: "stop-3", address: "Trinoma", latitude: 14.6547, longitude: 121.0333, sequence: 3 },
    ],
    totalDistance: 15.2,
    estimatedDuration: 60,
    isSimulated: true,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
];

export const useDeliveryStore = create<DeliveryState>()(
  persist(
    (set, get) => ({
      // Initial state
      deliveries: INITIAL_DELIVERIES,
      trucks: INITIAL_TRUCKS,
      drivers: INITIAL_DRIVERS,
      routes: INITIAL_ROUTES,
      isLoading: false,
      error: null,
      hydrated: false,
      _filteredTrucksCache: new Map(),
      _filteredDriversCache: new Map(),

      // Deliveries
      getDeliveries: (filters) => {
        let deliveries = get().deliveries;
        if (filters?.status) {
          deliveries = deliveries.filter((d) => d.status === filters.status);
        }
        if (filters?.truckId) {
          deliveries = deliveries.filter((d) => d.truckId === filters.truckId);
        }
        if (filters?.driverId) {
          deliveries = deliveries.filter((d) => d.driverId === filters.driverId);
        }
        if (filters?.startDate) {
          deliveries = deliveries.filter((d) => d.scheduledAt >= filters.startDate!);
        }
        if (filters?.endDate) {
          deliveries = deliveries.filter((d) => d.scheduledAt <= filters.endDate!);
        }
        return deliveries.sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
      },

      getDelivery: (id) => get().deliveries.find((d) => d.id === id),

      createDelivery: (data) => {
        const truck = data.truckId ? get().getTruck(data.truckId) : undefined;
        const driver = data.driverId ? get().getDriver(data.driverId) : undefined;

        const delivery: Delivery = {
          id: generateId("del"),
          deliveryNumber: `DEL-${generateId("").slice(0, 8).toUpperCase()}`,
          orderId: data.orderId || "",
          orderType: data.orderType || "online",
          truckId: data.truckId || "",
          truckPlateNumber: truck?.plateNumber,
          driverId: data.driverId || "",
          driverName: driver?.name,
          status: data.status || "pending",
          scheduledAt: data.scheduledAt || new Date().toISOString(),
          stops: data.stops || [],
          totalDistance: data.totalDistance || 0,
          estimatedDuration: data.estimatedDuration || 0,
          actualDistance: data.actualDistance,
          actualDuration: data.actualDuration,
          startedAt: data.startedAt,
          completedAt: data.completedAt,
          deliveryFee: data.deliveryFee || 0,
          proofPhotos: data.proofPhotos,
          notes: data.notes,
          isGpsActive: false,
          gpsHistory: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ deliveries: [delivery, ...state.deliveries] }));
        return delivery;
      },

      updateDelivery: (id, updates) => {
        let updatedDelivery: Delivery | null = null;
        set((state) => ({
          deliveries: state.deliveries.map((d) => {
            if (d.id === id) {
              updatedDelivery = { ...d, ...updates, updatedAt: new Date().toISOString() };
              return updatedDelivery;
            }
            return d;
          }),
        }));
        return updatedDelivery;
      },

      updateDeliveryStatus: (id, status, _updatedBy) => {
        const delivery = get().getDelivery(id);
        if (!delivery) return false;

        const updates: Partial<Delivery> = { status, updatedAt: new Date().toISOString() };
        if (status === "on-delivery" && !delivery.startedAt) {
          updates.startedAt = new Date().toISOString();
        }
        if (status === "delivered" || status === "failed") {
          updates.completedAt = new Date().toISOString();
        }

        get().updateDelivery(id, updates);
        return true;
      },

      assignDelivery: (deliveryId, truckId, driverId) => {
        // Check for conflicts
        const conflictingDelivery = get().deliveries.find(
          (d) => d.truckId === truckId && d.status === "on-delivery" && d.id !== deliveryId
        );
        if (conflictingDelivery) return false;

        const updates = {
          truckId,
          driverId,
          status: "assigned" as const,
          updatedAt: new Date().toISOString(),
        };
        get().updateDelivery(deliveryId, updates);

        // Update truck and driver
        get().updateTruck(truckId, { status: "on-delivery", driverId });
        get().updateDriver(driverId, { assignedTruckId: truckId });

        return true;
      },

      addDeliveryStop: (deliveryId, stop) => {
        const delivery = get().getDelivery(deliveryId);
        if (!delivery) throw new Error("Delivery not found");

        const newStop: DeliveryStop = {
          ...stop,
          id: generateId("stop"),
          sequence: delivery.stops.length + 1,
        };

        get().updateDelivery(deliveryId, {
          stops: [...delivery.stops, newStop],
          updatedAt: new Date().toISOString(),
        });
        return newStop;
      },

      updateDeliveryStop: (deliveryId, stopId, updates) => {
        const delivery = get().getDelivery(deliveryId);
        if (!delivery) return false;

        const stopIndex = delivery.stops.findIndex((s) => s.id === stopId);
        if (stopIndex === -1) return false;

        const updatedStops = [...delivery.stops];
        updatedStops[stopIndex] = { ...updatedStops[stopIndex], ...updates };

        get().updateDelivery(deliveryId, { stops: updatedStops, updatedAt: new Date().toISOString() });
        return true;
      },

      completeDeliveryStop: (deliveryId, stopId, proofPhotoKey, notes) => {
        return get().updateDeliveryStop(deliveryId, stopId, {
          status: "delivered",
          actualArrival: new Date().toISOString(),
          proofOfDelivery: proofPhotoKey ? {
            photoKey: proofPhotoKey,
            capturedAt: new Date().toISOString(),
            capturedBy: "driver",
          } : undefined,
          failureNotes: notes,
        });
      },

      failDeliveryStop: (deliveryId, stopId, reason, notes) => {
        return get().updateDeliveryStop(deliveryId, stopId, {
          status: "failed",
          failureReason: reason,
          failureNotes: notes,
        });
      },

      // Trucks
      getTrucks: (filters) => {
        const cacheKey = JSON.stringify(filters || {});
        const cached = get()._filteredTrucksCache.get(cacheKey);
        if (cached) return cached;

        let trucks = get().trucks;
        if (filters?.status) {
          trucks = trucks.filter((t) => t.status === filters.status);
        }
        const result = trucks;
        get()._filteredTrucksCache.set(cacheKey, result);
        return result;
      },

      getTruck: (id) => get().trucks.find((t) => t.id === id),

      createTruck: (data) => {
        const truck: Truck = {
          ...data,
          id: generateId("truck"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ trucks: [...state.trucks, truck], _filteredTrucksCache: new Map() }));
        return truck;
      },

      updateTruck: (id, updates) => {
        let updatedTruck: Truck | null = null;
        set((state) => ({
          trucks: state.trucks.map((t) => {
            if (t.id === id) {
              updatedTruck = { ...t, ...updates, updatedAt: new Date().toISOString() };
              return updatedTruck;
            }
            return t;
          }),
          _filteredTrucksCache: new Map(),
        }));
        return updatedTruck;
      },

      deleteTruck: (id) => {
        const truck = get().getTruck(id);
        if (!truck) return false;
        if (truck.status === "on-delivery") return false;

        set((state) => ({ trucks: state.trucks.filter((t) => t.id !== id), _filteredTrucksCache: new Map() }));
        return true;
      },

      // Drivers
      getDrivers: (filters) => {
        const cacheKey = JSON.stringify(filters || {});
        const cached = get()._filteredDriversCache.get(cacheKey);
        if (cached) return cached;

        let drivers = get().drivers;
        if (filters?.status) {
          drivers = drivers.filter((d) => d.status === filters.status);
        }
        const result = drivers;
        get()._filteredDriversCache.set(cacheKey, result);
        return result;
      },

      getDriver: (id) => get().drivers.find((d) => d.id === id),

      createDriver: (data) => {
        const driver: Driver = {
          ...data,
          id: generateId("driver"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ drivers: [...state.drivers, driver], _filteredDriversCache: new Map() }));
        return driver;
      },

      updateDriver: (id, updates) => {
        let updatedDriver: Driver | null = null;
        set((state) => ({
          drivers: state.drivers.map((d) => {
            if (d.id === id) {
              updatedDriver = { ...d, ...updates, updatedAt: new Date().toISOString() };
              return updatedDriver;
            }
            return d;
          }),
          _filteredDriversCache: new Map(),
        }));
        return updatedDriver;
      },

      deleteDriver: (id) => {
        const driver = get().getDriver(id);
        if (!driver) return false;
        if (driver.assignedTruckId) return false;

        set((state) => ({ drivers: state.drivers.filter((d) => d.id !== id), _filteredDriversCache: new Map() }));
        return true;
      },

      // Routes
      getRoutes: () => get().routes,
      getRoute: (id) => get().routes.find((r) => r.id === id),

      createRoute: (data) => {
        const route: DeliveryRoute = {
          ...data,
          id: generateId("route"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ routes: [...state.routes, route] }));
        return route;
      },

      updateRoute: (id, updates) => {
        let updatedRoute: DeliveryRoute | null = null;
        set((state) => ({
          routes: state.routes.map((r) => {
            if (r.id === id) {
              updatedRoute = { ...r, ...updates, updatedAt: new Date().toISOString() };
              return updatedRoute;
            }
            return r;
          }),
        }));
        return updatedRoute;
      },

      // GPS Simulation
      simulateGPSUpdate: (deliveryId) => {
        const delivery = get().getDelivery(deliveryId);
        if (!delivery || !delivery.driverId) return;

        const driver = get().getDriver(delivery.driverId);
        if (!driver) return;

        // Simulate movement along route
        const nextStop = delivery.stops.find((s) => s.status === "pending");
        if (nextStop && nextStop.latitude !== undefined && nextStop.longitude !== undefined) {
          // Move slightly toward next stop
          const latDiff = nextStop.latitude - (driver.currentLocation?.lat || 0);
          const lngDiff = nextStop.longitude - (driver.currentLocation?.lng || 0);
          const step = 0.001; // Small step

          get().updateDriver(delivery.driverId, {
            currentLocation: {
              lat: (driver.currentLocation?.lat || 0) + latDiff * step,
              lng: (driver.currentLocation?.lng || 0) + lngDiff * step,
            },
          });
        }
      },

      startGPSSimulation: (deliveryId) => {
        // In a real app, this would start an interval
        // For prototype, we just update once
        get().simulateGPSUpdate(deliveryId);
      },

      stopGPSSimulation: (_deliveryId) => {
        // Stop simulation
      },
    }),
    {
      name: "rcs-delivery-storage",
      storage: createJSONStorage(() => {
        // Only use localStorage on client side
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return localStorage;
      }),
      partialize: (state) => ({
        deliveries: state.deliveries,
        trucks: state.trucks,
        drivers: state.drivers,
        routes: state.routes,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
          state._filteredTrucksCache = new Map();
          state._filteredDriversCache = new Map();
        }
      },
    }
  )
);

// Selectors
export const useDeliveries = (filters?: { status?: Delivery["status"]; truckId?: string; driverId?: string; startDate?: string; endDate?: string }) =>
  useDeliveryStore(useShallow((state) => state.getDeliveries(filters)));
export const useDelivery = (id: string) => useDeliveryStore(useShallow((state) => state.getDelivery(id)));
export const useTrucks = (filters?: { status?: Truck["status"] }) =>
  useDeliveryStore(useShallow((state) => state.getTrucks(filters)));
export const useDrivers = (filters?: { status?: Driver["status"] }) =>
  useDeliveryStore(useShallow((state) => state.getDrivers(filters)));
export const useRoutes = () => useDeliveryStore(useShallow((state) => state.getRoutes()));

export const useDeliveryStoreHydrated = () =>
  useDeliveryStore(useShallow((state) => state.hydrated));