"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { default as dynamicImport } from "next/dynamic";
import { useDeliveryStore, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { Delivery, DeliveryStop } from "@/types/entities";
import { Loader2, AlertTriangle, MapPin, Truck, Clock, Map as MapIcon, CheckCircle, XCircle } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";

// Dynamically import TrackingMap with SSR disabled to avoid window access issues
const TrackingMap = dynamicImport(() => import("@/components/maps/TrackingMap").then((mod) => mod.TrackingMap), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[600px] bg-muted/30 flex items-center justify-center rounded-lg border border-border">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  ),
});

export const dynamic = "force-dynamic";

function computeInitialGpsState(found: Delivery) {
  if (found.currentLocation) {
    return {
      currentLocation: found.currentLocation,
      lastUpdate: found.lastGpsUpdate || new Date().toISOString(),
    };
  }
  if (found.stops.length > 0) {
    const firstStop = found.stops
      .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
      .sort((a, b) => a.sequence - b.sequence)[0];
    if (firstStop) {
      return {
        currentLocation: { lat: firstStop.latitude!, lng: firstStop.longitude! },
        lastUpdate: found.lastGpsUpdate || new Date().toISOString(),
      };
    }
  }
  return {
    currentLocation: null,
    lastUpdate: new Date().toISOString(),
  };
}

export default function DeliveryTrackingPage() {
  const params = useParams();
  const router = useRouter();
  const deliveryId = params.id as string;
  const hydrated = useDeliveryStoreHydrated();
  const getDelivery = useDeliveryStore((state) => state.getDelivery);

  // Compute initial state directly to avoid setState in effect
  const initialDelivery = hydrated ? getDelivery(deliveryId) : null;
  const initialGpsState = initialDelivery ? computeInitialGpsState(initialDelivery) : {
    currentLocation: null,
    lastUpdate: new Date().toISOString(),
  };

  const [delivery, _setDelivery] = useState<Delivery | null>(initialDelivery ?? null);
  const [notFound, _setNotFound] = useState(!hydrated ? false : !initialDelivery);
  const [isLoading, _setIsLoading] = useState(!hydrated);

  // Static GPS state for prototype display (no live updates)
  const [gpsState, _setGpsState] = useState<{
    currentLocation: { lat: number; lng: number } | null;
    lastUpdate: string;
  }>(initialGpsState);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-10 bg-muted rounded w-1/3" />
          <div className="h-96 bg-muted rounded" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-32 bg-muted rounded" />
            <div className="h-32 bg-muted rounded" />
            <div className="h-32 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !delivery) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardContent className="py-12 px-6 text-center">
            <MapIcon className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">Delivery Not Found</h2>
            <p className="text-muted-foreground mb-4">
              The delivery with ID <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono">{deliveryId}</code> could not be found.
            </p>
            <SimulatedBadge
              feature={["GPS Tracking", "Route Visualization", "Static Prototype"].join(", ")}
              size="sm"
              inline
              className="mx-auto mb-6"
            />
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => window.history.back()}>
                <AlertTriangle className="w-4 h-4 mr-2" />
                Go Back
              </Button>
              <Button onClick={() => router.push("/owner/deliveries")}>
                <MapPin className="w-4 h-4 mr-2" />
                All Deliveries
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate mock ETA and distance for display
  const calculateRouteInfo = () => {
    const stopsWithCoords = delivery.stops
      .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
      .sort((a, b) => a.sequence - b.sequence);

    if (stopsWithCoords.length < 2) {
      return { totalDistance: delivery.totalDistance || 0, estimatedDuration: delivery.estimatedDuration || 0 };
    }

    // Simple haversine distance calculation
    const getDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const R = 6371; // Earth's radius in km
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLng = ((lng2 - lng1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };

    let totalDistance = 0;
    for (let i = 1; i < stopsWithCoords.length; i++) {
      const prev = stopsWithCoords[i - 1];
      const curr = stopsWithCoords[i];
      totalDistance += getDistance(prev.latitude!, prev.longitude!, curr.latitude!, curr.longitude!);
    }

    // Estimate duration: ~30 km/h average in city traffic
    const estimatedDuration = Math.round((totalDistance / 30) * 60);

    return { totalDistance: Math.round(totalDistance * 10) / 10, estimatedDuration };
  };

  const routeInfo = calculateRouteInfo();

  // Get stops with coordinates for the map
  const stopsWithCoords = delivery.stops
    .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
    .sort((a, b) => a.sequence - b.sequence);

  const getStopStatusVariant = (status: DeliveryStop["status"]) => {
    switch (status) {
      case "delivered":
        return "success";
      case "failed":
        return "destructive";
      case "arrived":
        return "warning";
      default:
        return "secondary";
    }
  };

  const getStopStatusLabel = (status: DeliveryStop["status"]) => {
    switch (status) {
      case "delivered":
        return "Delivered";
      case "failed":
        return "Failed";
      case "arrived":
        return "Arrived";
      default:
        return "Pending";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Page Header */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <MapPin className="w-4 h-4" />
                <span>Delivery Tracking</span>
                <Separator orientation="vertical" className="h-4" />
                <span>{delivery.deliveryNumber}</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">
                {delivery.stops[0]?.customerName || "Delivery"}
              </h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <SimulatedBadge
                feature={["GPS Tracking", "Route Visualization", "Simulated ETA/Distance"].join(", ")}
                size="sm"
                inline
              />
              <Badge
                variant={
                  delivery.status === "delivered"
                    ? "success"
                    : delivery.status === "failed"
                    ? "destructive"
                    : delivery.status === "on-delivery"
                    ? "info"
                    : delivery.status === "assigned"
                    ? "warning"
                    : "secondary"
                }
                className="capitalize"
              >
                {delivery.status.replace("-", " ")}
              </Badge>
              <Badge variant="secondary" className="flex items-center gap-1">
                <MapIcon className="w-3 h-3" />
                Static Preview
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map Column - Full width on mobile, 2/3 on desktop */}
          <div className="lg:col-span-2 space-y-6">
            {/* Main Map */}
            <Card className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <MapIcon className="w-5 h-5" />
                    <CardTitle className="text-lg">Live Tracking Map</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <SimulatedBadge
                      feature="Map is static prototype - no live GPS or routing"
                      size="sm"
                      inline
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <TrackingMap
                  delivery={delivery}
                  stops={delivery.stops}
                  isActive={delivery.status === "on-delivery"}
                  height="h-[600px]"
                  showSimulatedBadge={false}
                />
              </CardContent>
            </Card>

            {/* Route Summary & Connection Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Connection Status - Static Mock */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapIcon className="w-5 h-5 text-muted-foreground" />
                    Connection Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 rounded-lg flex items-center gap-3 bg-blue-50 border border-blue-200">
                    <div className="w-3 h-3 rounded-full bg-blue-500" />
                    <div>
                      <p className="font-medium">Connected (Simulated)</p>
                      <p className="text-sm text-muted-foreground">Static prototype — no live GPS updates</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>Last update: {format(new Date(gpsState.lastUpdate), "MMM d, yyyy h:mm a")}</span>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    <p>Prototype: Connection status is fixed for demonstration</p>
                    <p className="mt-1">No actual GPS device or live updates in this prototype</p>
                  </div>
                </CardContent>
              </Card>

              {/* Route Summary */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Truck className="w-5 h-5" />
                    Route Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold text-foreground">{routeInfo.totalDistance}</p>
                      <p className="text-xs text-muted-foreground">Total Distance (km)</p>
                    </div>
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold text-foreground">{routeInfo.estimatedDuration}</p>
                      <p className="text-xs text-muted-foreground">Est. Duration (min)</p>
                    </div>
                  </div>

                  <div className="text-sm">
                    <p className="font-medium">Stops: {delivery.stops.length}</p>
                    <p className="text-muted-foreground">
                      {stopsWithCoords.length} with coordinates, {delivery.stops.length - stopsWithCoords.length} without
                    </p>
                  </div>

                  {delivery.route && (
                    <div className="text-xs text-muted-foreground pt-2 border-t border-border">
                      <p>Route: {delivery.route.name}</p>
                      <p>{delivery.route.isSimulated ? "⚠ Simulated route (no real routing)" : "Real route"}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Delivery Info */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Scheduled:</span>
                      <span className="font-medium">{format(new Date(delivery.scheduledAt), "MMM d, yyyy h:mm a")}</span>
                    </div>
                    {delivery.startedAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Started:</span>
                        <span className="font-medium">{format(new Date(delivery.startedAt), "MMM d, yyyy h:mm a")}</span>
                      </div>
                    )}
                    {delivery.completedAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Completed:</span>
                        <span className="font-medium">{format(new Date(delivery.completedAt), "MMM d, yyyy h:mm a")}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Fee:</span>
                      <span className="font-medium">₱{delivery.deliveryFee.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Truck className="w-4 h-4 text-muted-foreground" />
                    <span>
                      {delivery.truckPlateNumber || "Unassigned"} · {delivery.driverName || "Unassigned"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Sidebar - Stops List */}
          <div className="space-y-6">
            {/* Stops List */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Delivery Stops ({delivery.stops.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {delivery.stops
                    .sort((a, b) => a.sequence - b.sequence)
                    .map((stop, index) => {
                      const hasCoords = stop.latitude !== undefined && stop.longitude !== undefined;
                      const statusVariant = getStopStatusVariant(stop.status);

                      return (
                        <div
                          key={stop.id}
                          className="p-4 hover:bg-muted/30 transition-colors relative"
                        >
                          <div className="flex items-start gap-3">
                            {/* Stop Number */}
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold">
                              {stop.sequence}
                            </div>

                            {/* Stop Details */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <h4 className="font-medium text-base truncate">{stop.customerName}</h4>
                                <Badge variant={statusVariant} className="text-xs capitalize flex-shrink-0">
                                  {getStopStatusLabel(stop.status)}
                                </Badge>
                                {!hasCoords && (
                                  <Badge variant="outline" className="text-xs text-muted-foreground">
                                    No GPS
                                  </Badge>
                                )}
                              </div>

                              <p className="text-sm text-muted-foreground truncate">
                                {stop.address.addressLine1}, {stop.address.city}, {stop.address.province}
                              </p>

                              {stop.instructions && (
                                <p className="text-xs text-muted-foreground mt-1 italic">
                                  {stop.instructions}
                                </p>
                              )}

                              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                                {stop.estimatedArrival && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Est: {format(new Date(stop.estimatedArrival), "h:mm a")}
                                  </span>
                                )}
                                {stop.actualArrival && (
                                  <span className="flex items-center gap-1 text-success">
                                    <CheckCircle className="w-3 h-3" />
                                    Arrived: {format(new Date(stop.actualArrival), "h:mm a")}
                                  </span>
                                )}
                                {index > 0 && stop.distanceFromPrevious && (
                                  <span className="flex items-center gap-1 font-medium text-foreground">
                                    <MapPin className="w-3 h-3" />
                                    {stop.distanceFromPrevious} km from previous
                                  </span>
                                )}
                                {stop.proofOfDelivery && (
                                  <span className="flex items-center gap-1 text-success">
                                    <CheckCircle className="w-3 h-3" />
                                    Proof captured
                                  </span>
                                )}
                                {stop.failureReason && (
                                  <span className="flex items-center gap-1 text-destructive">
                                    <XCircle className="w-3 h-3" />
                                    Failed: {stop.failureReason}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            {/* Simulated Badges & Notes */}
            <Card className="border-warning/50 bg-warning/5">
              <CardContent className="pt-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-warning" />
                    <p className="font-medium text-warning-foreground">Simulated Tracking Prototype</p>
                  </div>
                  <ul className="text-sm text-warning-foreground/80 space-y-1 pl-7 list-disc">
                    <li>Map uses OpenStreetMap tiles (free, no API key)</li>
                    <li>Routes, distances, ETAs are simulated — no real routing service</li>
                    <li>GPS positions are simulated — no actual device tracking</li>
                    <li>Connection status is simulated for demonstration</li>
                    <li>All data resets on page refresh (prototype only)</li>
                  </ul>
                  <SimulatedBadge
                    feature={[
                      "OpenStreetMap Tiles",
                      "Simulated Route Polyline",
                      "Simulated GPS Positions",
                      "Simulated Connection Status",
                      "Mock ETA/Distance Calculations",
                    ].join(", ")}
                    size="sm"
                    inline
                  />
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex flex-col gap-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => window.history.back()}
                  >
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    Back to Deliveries
                  </Button>
                  <Button variant="ghost" className="w-full justify-start" onClick={() => router.push("/owner/deliveries")}>
                    <MapPin className="w-4 h-4 mr-2" />
                    View All Deliveries
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}