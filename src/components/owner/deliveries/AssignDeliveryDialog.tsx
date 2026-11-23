"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { Truck, User, Calendar as CalendarIcon, AlertCircle, CheckCircle, Loader2, AlertTriangle, MapPin, ChevronUp, ChevronDown, Trash2, GripVertical, Route, Clock, Map, X } from "lucide-react";
import { useTrucks, useDrivers, useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { Truck as TruckType, Driver, Delivery, DeliveryStop } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { cn } from "@/lib/utils";

interface AssignDeliveryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  delivery: Delivery | null;
  onSuccess?: () => void;
}

interface RouteSuggestion {
  id: string;
  name: string;
  stops: {
    address: string;
    latitude?: number;
    longitude?: number;
    sequence: number;
    estimatedArrival?: string;
    estimatedTravelTime?: number; // minutes from previous stop
    distanceFromPrevious?: number; // km from previous stop
  }[];
  totalDistance: number; // km
  estimatedDuration: number; // minutes
  isSimulated: boolean;
}

const SIMULATED_ROUTES: RouteSuggestion[] = [
  {
    id: "route-qc-makati",
    name: "Quezon City → Makati",
    stops: [
      { address: "Quezon City Hall", latitude: 14.6488, longitude: 121.0456, sequence: 1, estimatedTravelTime: 0, distanceFromPrevious: 0 },
      { address: "SM North EDSA", latitude: 14.6558, longitude: 121.0344, sequence: 2, estimatedTravelTime: 15, distanceFromPrevious: 4.2 },
      { address: "Trinoma", latitude: 14.6547, longitude: 121.0333, sequence: 3, estimatedTravelTime: 5, distanceFromPrevious: 1.1 },
      { address: "Ayala Avenue, Makati", latitude: 14.5547, longitude: 121.0244, sequence: 4, estimatedTravelTime: 35, distanceFromPrevious: 12.8 },
    ],
    totalDistance: 18.1,
    estimatedDuration: 55,
    isSimulated: true,
  },
  {
    id: "route-qc-loop",
    name: "Quezon City Loop",
    stops: [
      { address: "Quezon City Hall", latitude: 14.6488, longitude: 121.0456, sequence: 1, estimatedTravelTime: 0, distanceFromPrevious: 0 },
      { address: "SM North EDSA", latitude: 14.6558, longitude: 121.0344, sequence: 2, estimatedTravelTime: 15, distanceFromPrevious: 4.2 },
      { address: "Trinoma", latitude: 14.6547, longitude: 121.0333, sequence: 3, estimatedTravelTime: 5, distanceFromPrevious: 1.1 },
      { address: "Eastwood City", latitude: 14.6189, longitude: 121.0756, sequence: 4, estimatedTravelTime: 20, distanceFromPrevious: 6.5 },
      { address: "Libis", latitude: 14.6142, longitude: 121.0628, sequence: 5, estimatedTravelTime: 8, distanceFromPrevious: 2.3 },
    ],
    totalDistance: 14.1,
    estimatedDuration: 48,
    isSimulated: true,
  },
  {
    id: "route-makati-taguit",
    name: "Makati → Taguig → Parañaque",
    stops: [
      { address: "Ayala Avenue, Makati", latitude: 14.5547, longitude: 121.0244, sequence: 1, estimatedTravelTime: 0, distanceFromPrevious: 0 },
      { address: "BGC, Taguig", latitude: 14.5517, longitude: 121.0378, sequence: 2, estimatedTravelTime: 12, distanceFromPrevious: 3.8 },
      { address: "Alabang, Muntinlupa", latitude: 14.4200, longitude: 121.0361, sequence: 3, estimatedTravelTime: 25, distanceFromPrevious: 15.2 },
      { address: "Sucat, Parañaque", latitude: 14.4878, longitude: 121.0194, sequence: 4, estimatedTravelTime: 15, distanceFromPrevious: 8.1 },
    ],
    totalDistance: 27.1,
    estimatedDuration: 52,
    isSimulated: true,
  },
];

export function AssignDeliveryDialog({
  open,
  onOpenChange,
  delivery,
  onSuccess,
}: AssignDeliveryDialogProps) {
  const { toast } = useToast();
  const trucks = useTrucks({ status: "available" });
  const drivers = useDrivers({ status: "active" });
  const assignDelivery = useDeliveryStore((state) => state.assignDelivery);
  const updateDelivery = useDeliveryStore((state) => state.updateDelivery);
  const addDeliveryStop = useDeliveryStore((state) => state.addDeliveryStop);

  const [selectedTruckId, setSelectedTruckId] = useState("");
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("08:00");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"assignment" | "route">("assignment");
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [showRoutePreview, setShowRoutePreview] = useState(false);
  const [customStops, setCustomStops] = useState<Omit<DeliveryStop, "id" | "sequence">[]>([]);

  // Reset form when delivery changes
  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: form initialization from props */
  useEffect(() => {
    if (delivery) {
      setSelectedTruckId(delivery.truckId || "");
      setSelectedDriverId(delivery.driverId || "");
      if (delivery.scheduledAt) {
        setScheduledDate(format(new Date(delivery.scheduledAt), "yyyy-MM-dd"));
        setScheduledTime(format(new Date(delivery.scheduledAt), "HH:mm"));
      } else {
        setScheduledDate(format(new Date(), "yyyy-MM-dd"));
        setScheduledTime("08:00");
      }
      // Load existing stops for editing
      if (delivery.stops.length > 0) {
        setCustomStops(delivery.stops.map((s, _i) => ({
          orderId: s.orderId,
          orderNumber: s.orderNumber,
          customerId: s.customerId,
          customerName: s.customerName,
          customerPhone: s.customerPhone,
          address: s.address,
          status: "pending" as const,
          instructions: s.instructions,
          latitude: s.latitude,
          longitude: s.longitude,
          statusHistory: s.statusHistory || [],
        })));
      }
    } else {
      setSelectedTruckId("");
      setSelectedDriverId("");
      setScheduledDate(format(new Date(), "yyyy-MM-dd"));
      setScheduledTime("08:00");
      setCustomStops([]);
    }
    setErrors({});
    setSelectedRouteId(null);
  }, [delivery, open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Check for truck conflicts (both active and scheduled overlapping)
  const checkTruckConflict = (truckId: string, scheduledAt: string): { hasConflict: boolean; conflictingDelivery?: Delivery } => {
    const state = useDeliveryStore.getState();
    const scheduledTime = new Date(scheduledAt).getTime();
    // Assume delivery takes estimatedDuration minutes + 30 min buffer
    const deliveryDuration = delivery?.estimatedDuration || 60;
    const endTime = scheduledTime + (deliveryDuration + 30) * 60 * 1000;

    const conflictingDelivery = state.deliveries.find((d) => {
      if (d.truckId !== truckId || d.id === delivery?.id) return false;

      // Check if truck is currently on delivery
      if (d.status === "on-delivery") return true;

      // Check if truck has a scheduled delivery that overlaps
      if (["pending", "preparing", "ready", "assigned"].includes(d.status)) {
        const otherStart = new Date(d.scheduledAt).getTime();
        const otherDuration = d.estimatedDuration || 60;
        const otherEnd = otherStart + (otherDuration + 30) * 60 * 1000;

        // Check for overlap
        if (scheduledTime < otherEnd && endTime > otherStart) {
          return true;
        }
      }
      return false;
    });

    return { hasConflict: !!conflictingDelivery, conflictingDelivery };
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!selectedTruckId) {
      newErrors.truck = "Please select a truck";
    }

    if (!selectedDriverId) {
      newErrors.driver = "Please select a driver";
    }

    if (!scheduledDate) {
      newErrors.date = "Please select a date";
    }

    // Check for truck conflicts
    if (selectedTruckId && scheduledDate) {
      const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();
      const { hasConflict, conflictingDelivery } = checkTruckConflict(selectedTruckId, scheduledAt);
      if (hasConflict && conflictingDelivery) {
        newErrors.truck = `Truck is already scheduled for delivery ${conflictingDelivery.deliveryNumber} at ${format(new Date(conflictingDelivery.scheduledAt), "MMM d, h:mm a")}`;
      }
    }

    // Validate at least one stop
    if (customStops.length === 0 && !delivery) {
      newErrors.stops = "Please add at least one delivery stop";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Calculate route totals
  const routeTotals = useMemo(() => {
    if (!selectedRouteId) return { totalDistance: 0, estimatedDuration: 0 };
    const route = SIMULATED_ROUTES.find(r => r.id === selectedRouteId);
    return route ? { totalDistance: route.totalDistance, estimatedDuration: route.estimatedDuration } : { totalDistance: 0, estimatedDuration: 0 };
  }, [selectedRouteId]);

  const handleSubmit = async () => {
    if (!delivery || !validateForm()) return;

    setIsSubmitting(true);

    try {
      const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();

      // Update delivery with scheduled date and route info
      const updates: Partial<Delivery> = {
        scheduledAt,
        updatedAt: new Date().toISOString(),
      };

      if (selectedRouteId) {
        const route = SIMULATED_ROUTES.find(r => r.id === selectedRouteId);
        if (route) {
          updates.route = {
            id: generateId("route"),
            name: route.name,
            description: `Simulated route: ${route.name}`,
            stops: route.stops.map(s => ({ ...s, id: generateId("rstop") })),
            totalDistance: route.totalDistance,
            estimatedDuration: route.estimatedDuration,
            isSimulated: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          updates.totalDistance = route.totalDistance;
          updates.estimatedDuration = route.estimatedDuration;
        }
      }

      updateDelivery(delivery.id, updates);

      // Add custom stops if provided
      if (customStops.length > 0) {
        for (const stop of customStops) {
          addDeliveryStop(delivery.id, stop);
        }
      }

      // Assign truck and driver
      const success = assignDelivery(delivery.id, selectedTruckId, selectedDriverId);

      if (success) {
        toast({
          title: "Delivery assigned",
          description: `${delivery.deliveryNumber} has been assigned to truck and driver.`,
        });
        onOpenChange(false);
        onSuccess?.();
      } else {
        toast({
          title: "Assignment failed",
          description: "Truck may already be assigned to another active delivery.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to assign delivery. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddStop = () => {
    setCustomStops(prev => [...prev, {
      orderId: "",
      orderNumber: "",
      customerId: "",
      customerName: "",
      customerPhone: "",
      address: {
        id: "",
        label: "Delivery",
        recipientName: "",
        phone: "",
        addressLine1: "",
        city: "",
        province: "",
        postalCode: "",
        isDefault: false,
      },
      status: "pending",
      instructions: "",
      statusHistory: [],
    }]);
  };

  const handleRemoveStop = (index: number) => {
    setCustomStops(prev => prev.filter((_, i) => i !== index));
  };

  const handleStopChange = (index: number, field: string, value: unknown) => {
    setCustomStops(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddressChange = (index: number, field: string, value: string) => {
    setCustomStops(prev => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        address: { ...next[index].address, [field]: value }
      };
      return next;
    });
  };

  const moveStopUp = (index: number) => {
    if (index === 0) return;
    setCustomStops(prev => {
      const next = [...prev];
      [next[index], next[index - 1]] = [next[index - 1], next[index]];
      return next;
    });
  };

  const moveStopDown = (index: number) => {
    if (index >= customStops.length - 1) return;
    setCustomStops(prev => {
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5" />
            Assign Delivery
            <SimulatedBadge feature="Truck/Driver Assignment + Route Planning" size="sm" inline />
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value: string) => setActiveTab(value as "assignment" | "route")} className="h-[calc(100%-100px)] flex flex-col">
          <TabsList className="grid w-full grid-cols-2 border-b">
            <TabsTrigger value="assignment">
              <Truck className="w-4 h-4 mr-2" />
              Assignment
            </TabsTrigger>
            <TabsTrigger value="route">
              <Route className="w-4 h-4 mr-2" />
              Route & Stops
            </TabsTrigger>
          </TabsList>

          {/* Assignment Tab */}
          <TabsContent value="assignment" className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Truck Selection */}
            <div className="space-y-2">
              <Label htmlFor="truck" className="flex items-center gap-2">
                <Truck className="w-4 h-4" />
                Truck
              </Label>
              <Select
                value={selectedTruckId}
                onValueChange={setSelectedTruckId}
                disabled={isSubmitting}
              >
                <SelectTrigger id="truck" className={cn(errors.truck && "border-destructive")}>
                  <SelectValue placeholder="Select a truck" />
                </SelectTrigger>
                <SelectContent>
                  {trucks.length === 0 ? (
                    <SelectItem value="" disabled className="text-muted-foreground text-center py-4">
                      No available trucks
                    </SelectItem>
                  ) : (
                    trucks.map((truck: TruckType) => (
                      <SelectItem key={truck.id} value={truck.id} className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <span className="font-medium">{truck.plateNumber}</span>
                          <span className="text-xs text-muted-foreground">{truck.name} - {truck.model || "N/A"} ({truck.capacity.toLocaleString()} kg)</span>
                        </div>
                        <Badge
                          variant={truck.status === "available" ? "success" : "warning"}
                          className="ml-auto"
                        >
                          {truck.status}
                        </Badge>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {errors.truck && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.truck}
                </p>
              )}
            </div>

            {/* Driver Selection */}
            <div className="space-y-2">
              <Label htmlFor="driver" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Driver
              </Label>
              <Select
                value={selectedDriverId}
                onValueChange={setSelectedDriverId}
                disabled={isSubmitting}
              >
                <SelectTrigger id="driver" className={cn(errors.driver && "border-destructive")}>
                  <SelectValue placeholder="Select a driver" />
                </SelectTrigger>
                <SelectContent>
                  {drivers.length === 0 ? (
                    <SelectItem value="" disabled className="text-muted-foreground text-center py-4">
                      No active drivers
                    </SelectItem>
                  ) : (
                    drivers.map((driver: Driver) => (
                      <SelectItem key={driver.id} value={driver.id} className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <span className="font-medium">{driver.name}</span>
                          <span className="text-xs text-muted-foreground">License: {driver.licenseNumber}</span>
                        </div>
                        <Badge
                          variant={driver.status === "active" ? "success" : "secondary"}
                          className="ml-auto"
                        >
                          {driver.status}
                        </Badge>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {errors.driver && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.driver}
                </p>
              )}
            </div>

            {/* Scheduled Date & Time */}
            <div className="space-y-2">
              <Label htmlFor="scheduled" className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4" />
                Scheduled Date & Time
              </Label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("flex-1 justify-start", !scheduledDate && "text-muted-foreground", errors.date && "border-destructive")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {scheduledDate ? format(new Date(scheduledDate), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={scheduledDate ? new Date(scheduledDate) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setScheduledDate(date.toISOString().split("T")[0]);
                        } else {
                          setScheduledDate("");
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>

                <Select
                  value={scheduledTime}
                  onValueChange={setScheduledTime}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="Time" />
                  </SelectTrigger>
                  <SelectContent>
                    {["06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((time) => (
                      <SelectItem key={time} value={time}>
                        {format(new Date(`2000-01-01T${time}`), "h:mm a")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {errors.date && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.date}
                </p>
              )}
            </div>

            {/* Conflict Warning */}
            {selectedTruckId && scheduledDate && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium">Conflict Check Active</p>
                    <p className="mt-1">
                      The system prevents assigning a truck that is already on an active delivery or has a scheduled delivery
                      that overlaps with the selected time. If a conflict exists, the assignment will fail.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Simulated Badge Notice */}
            <SimulatedBadge
              feature={["Truck Assignment Conflict Prevention", "Route Optimization", "GPS Tracking"].join(", ")}
              description="Truck assignment conflict checking and route planning are simulated. In production, this would validate against real-time delivery schedules and use a routing engine."
              size="sm"
              inline={false}
            />
          </TabsContent>

          {/* Route & Stops Tab */}
          <TabsContent value="route" className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Route Suggestions */}
            <div className="space-y-4">
              <Label className="flex items-center gap-2">
                <Route className="w-4 h-4" />
                Suggested Routes (Simulated)
              </Label>

              <SimulatedBadge
                feature="Route Optimization"
                description="Routes are hardcoded sequences with static distances/ETAs. No actual routing engine is integrated. All routes are labeled as simulated."
                size="sm"
                inline={false}
              />

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {SIMULATED_ROUTES.map((route) => (
                  <Button
                    key={route.id}
                    variant={selectedRouteId === route.id ? "default" : "outline"}
                    className="h-auto p-4 text-left justify-start gap-3"
                    onClick={() => {
                      setSelectedRouteId(selectedRouteId === route.id ? null : route.id);
                      setShowRoutePreview(true);
                    }}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Route className={cn("w-5 h-5", selectedRouteId === route.id ? "text-primary" : "text-muted-foreground")} />
                        <span className="font-medium">{route.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{route.stops.length - 1} stops • {route.totalDistance} km • {route.estimatedDuration} min</p>
                      <div className="flex items-center gap-1 mt-1">
                        <Badge variant="secondary" className="text-xs">
                          <MapPin className="w-2.5 h-2.5 mr-1" />
                          {route.stops.length} stops
                        </Badge>
                        <Badge variant="secondary" className="text-xs" style={{backgroundColor: '#fef3c7', color: '#92400e'}}>
                          <Map className="w-2.5 h-2.5 mr-1" />
                          Simulated
                        </Badge>
                      </div>
                    </div>
                    {selectedRouteId === route.id && (
                      <CheckCircle className="w-5 h-5 text-primary" />
                    )}
                  </Button>
                ))}
              </div>

              {selectedRouteId && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Route className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-medium text-blue-800">
                          {SIMULATED_ROUTES.find(r => r.id === selectedRouteId)?.name}
                        </p>
                        <p className="text-sm text-blue-700">
                          {routeTotals.totalDistance} km • {routeTotals.estimatedDuration} min estimated
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedRouteId(null)}>
                      <X className="w-4 h-4" />
                      Clear
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Route Preview */}
            {showRoutePreview && selectedRouteId && (
              <div className="bg-muted/30 border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <Route className="w-4 h-4" />
                    Route Preview
                  </h4>
                  <Button variant="ghost" size="sm" onClick={() => setShowRoutePreview(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {SIMULATED_ROUTES.find(r => r.id === selectedRouteId)?.stops.map((stop, index) => (
                    <div key={stop.address} className="flex items-center gap-3 text-sm p-2 bg-background rounded">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-mono text-xs">
                        {stop.sequence}
                      </span>
                      <div className="flex-1">
                        <p className="font-medium">{stop.address}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          {index > 0 && (
                            <>
                              <Clock className="w-3 h-3" />
                              ~{stop.estimatedTravelTime} min from previous
                              <span className="mx-1">•</span>
                              <MapPin className="w-3 h-3" />
                              ~{stop.distanceFromPrevious} km
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Stops */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2 mb-0">
                  <MapPin className="w-4 h-4" />
                  Delivery Stops ({customStops.length})
                </Label>
                <Button variant="outline" size="sm" onClick={handleAddStop}>
                  <MapPin className="w-3 h-3 mr-1" />
                  Add Stop
                </Button>
              </div>

              {errors.stops && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.stops}
                </p>
              )}

              {customStops.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
                  <MapPin className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p>No stops added. Click &quot;Add Stop&quot; to create delivery stops.</p>
                  <p className="text-sm">Or select a suggested route above to auto-populate stops.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {customStops.map((stop, index) => (
                    <Card key={index} className="overflow-hidden">
                      <CardHeader className="pb-2 cursor-move flex items-center justify-between" style={{ cursor: "grab" }}>
                        <div className="flex items-center gap-3">
                          <GripVertical className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing" />
                          <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium">
                            {index + 1}
                          </span>
                          <div>
                            <p className="font-medium">{stop.customerName || `Stop ${index + 1}`}</p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {stop.address.addressLine1}, {stop.address.city}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {index > 0 && (
                            <Button variant="ghost" size="icon" onClick={() => moveStopUp(index)} title="Move up">
                              <ChevronUp className="w-4 h-4" />
                            </Button>
                          )}
                          {index < customStops.length - 1 && (
                            <Button variant="ghost" size="icon" onClick={() => moveStopDown(index)} title="Move down">
                              <ChevronDown className="w-4 h-4" />
                            </Button>
                          )}
                          {customStops.length > 1 && (
                            <Button variant="ghost" size="icon" onClick={() => handleRemoveStop(index)} className="text-destructive hover:text-destructive" title="Remove stop">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3 pt-0">
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="space-y-2 md:col-span-2">
                            <Label htmlFor={`customer-name-${index}`}>Customer Name *</Label>
                            <input
                              id={`customer-name-${index}`}
                              type="text"
                              value={stop.customerName}
                              onChange={(e) => handleStopChange(index, "customerName", e.target.value)}
                              placeholder="Customer name"
                              className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`customer-phone-${index}`}>Phone</Label>
                            <input
                              id={`customer-phone-${index}`}
                              type="tel"
                              value={stop.customerPhone}
                              onChange={(e) => handleStopChange(index, "customerPhone", e.target.value)}
                              placeholder="+63 9XX XXX XXXX"
                              className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`order-number-${index}`}>Order # (optional)</Label>
                            <input
                              id={`order-number-${index}`}
                              type="text"
                              value={stop.orderNumber}
                              onChange={(e) => handleStopChange(index, "orderNumber", e.target.value)}
                              placeholder="ORD-XXXXXX"
                              className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
                            />
                          </div>
                          <div className="space-y-2 md:col-span-2">
                            <Label>Address</Label>
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={stop.address.addressLine1}
                                onChange={(e) => handleAddressChange(index, "addressLine1", e.target.value)}
                                placeholder="Address Line 1"
                                className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
                              />
                              <input
                                type="text"
                                value={stop.address.addressLine2 || ""}
                                onChange={(e) => handleAddressChange(index, "addressLine2", e.target.value)}
                                placeholder="Address Line 2 (optional)"
                                className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
                              />
                              <div className="grid gap-2 sm:grid-cols-3">
                                <input
                                  type="text"
                                  value={stop.address.city}
                                  onChange={(e) => handleAddressChange(index, "city", e.target.value)}
                                  placeholder="City"
                                  className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                                />
                                <input
                                  type="text"
                                  value={stop.address.province}
                                  onChange={(e) => handleAddressChange(index, "province", e.target.value)}
                                  placeholder="Province"
                                  className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                                />
                                <input
                                  type="text"
                                  value={stop.address.postalCode || ""}
                                  onChange={(e) => handleAddressChange(index, "postalCode", e.target.value)}
                                  placeholder="Postal Code"
                                  className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                                />
                              </div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`instructions-${index}`}>Delivery Instructions</Label>
                            <textarea
                              id={`instructions-${index}`}
                              value={stop.instructions}
                              onChange={(e) => handleStopChange(index, "instructions", e.target.value)}
                              placeholder="e.g., Call upon arrival, deliver to warehouse entrance"
                              className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
                              rows={2}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="gap-2 border-t pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Assigning...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Assign Delivery
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Helper function for generating IDs (should be imported from utils)
function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}