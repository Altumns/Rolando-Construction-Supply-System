"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { CheckCircle, Map as MapIcon } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Delivery, DeliveryStop } from "@/types/entities";
import { format } from "date-fns";

// Fix for Leaflet marker icons - run only on client side
import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

if (typeof window !== "undefined") {
  // Leaflet workaround: delete private _getIconUrl to use custom marker icons
   
  delete (L.Icon.Default.prototype as { _getIconUrl?: () => string })._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
  });
}

interface TrackingMapProps {
  delivery: Delivery | null;
  stops: DeliveryStop[];
  isActive?: boolean;
  className?: string;
  height?: string;
  showSimulatedBadge?: boolean;
  onStartTracking?: (deliveryId: string) => void;
  onStopTracking?: (deliveryId: string) => void;
}

const DEFAULT_CENTER: [number, number] = [14.5995, 120.9842]; // Manila
const DEFAULT_ZOOM = 12;

function MapComponent({
  delivery,
  stops,
  height,
}: {
  delivery: Delivery | null;
  stops: DeliveryStop[];
  height: string;
}) {
  const mapRef = useRef<L.Map | null>(null);

  // Calculate route info for "Simulated Route" label position
  const routeMidpoint = useMemo(() => {
    const stopsWithCoords = stops
      .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
      .sort((a, b) => a.sequence - b.sequence);
    if (stopsWithCoords.length < 2) return null;
    const midIndex = Math.floor(stopsWithCoords.length / 2);
    const stop = stopsWithCoords[midIndex];
    return [stop.latitude!, stop.longitude!] as [number, number];
  }, [stops]);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.invalidateSize();
    }
  }, [delivery, stops]);

  // Fit bounds to show all stops
  useEffect(() => {
    if (!mapRef.current || stops.length === 0) return;

    const bounds = L.latLngBounds([]);

    stops.forEach((stop) => {
      if (stop.latitude !== undefined && stop.longitude !== undefined) {
        bounds.extend([stop.latitude, stop.longitude]);
      }
    });

    if (bounds.isValid()) {
      mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [stops]);

  if (stops.length === 0) {
    return (
      <div className={cn("w-full h-full rounded-lg border border-border bg-muted/30 flex items-center justify-center", height)}>
        <div className="text-center text-muted-foreground p-4">
          <MapIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No stops with coordinates available</p>
          <p className="text-sm">Add stops with GPS coordinates to see the route</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-full rounded-lg border border-border overflow-hidden", height)}>
      <MapContainer
        ref={mapRef}
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        className="w-full h-full"
        preferCanvas={true}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />

        {/* Route polyline connecting stops in sequence - dashed blue line */}
        {stops.length > 1 && (
          <Polyline
            positions={stops
              .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
              .sort((a, b) => a.sequence - b.sequence)
              .map((s) => [s.latitude!, s.longitude!] as [number, number])}
            color="#3b82f6"
            weight={3}
            opacity={0.7}
            dashArray="10, 5"
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* "Simulated Route" label overlay on the map */}
        {routeMidpoint && (
          <Marker
            position={routeMidpoint}
            icon={L.divIcon({
              className: "simulated-route-label",
              html: `
                <div class="bg-blue-600 text-white text-xs font-medium px-2 py-1 rounded shadow-lg whitespace-nowrap border-2 border-white">
                  Simulated Route
                </div>
              `,
              iconSize: [100, 24],
              iconAnchor: [50, 12],
            })}
          />
        )}

        {/* Delivery Stops - numbered markers */}
        {stops
          .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
          .sort((a, b) => a.sequence - b.sequence)
          .map((stop, index) => (
            <Marker
              key={stop.id}
              position={[stop.latitude!, stop.longitude!]}
              icon={L.divIcon({
                className: "custom-stop-marker",
                html: `
                  <div class="relative">
                    <div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-lg">
                      ${index + 1}
                    </div>
                    ${stop.status === "delivered" ? '<div class="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg></div>' : ''}
                    ${stop.status === "failed" ? '<div class="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></div>' : ''}
                    ${stop.status === "arrived" ? '<div class="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 9s2.343-2 3.657-3.657a8 8 0 1111.314 11.314z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg></div>' : ''}
                  </div>
                `,
                iconSize: [32, 32],
                iconAnchor: [16, 16],
              })}
            >
              <Popup>
                <div className="min-w-[200px] space-y-1">
                  <p className="font-medium flex items-center gap-1">
                    <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-white text-xs">{index + 1}</span>
                    {stop.customerName}
                  </p>
                  <p className="text-sm text-muted-foreground">{stop.address.addressLine1}</p>
                  <p className="text-xs text-muted-foreground">{stop.address.city}, {stop.address.province}</p>
                  <Badge variant={
                    stop.status === "delivered" ? "success" :
                    stop.status === "failed" ? "destructive" :
                    stop.status === "arrived" ? "info" : "warning"
                  } className="text-xs capitalize">
                    {stop.status.replace("-", " ")}
                  </Badge>
                  {stop.estimatedArrival && (
                    <p className="text-xs text-muted-foreground">
                      Est: {format(new Date(stop.estimatedArrival), "MMM d, h:mm a")}
                    </p>
                  )}
                  {stop.actualArrival && (
                    <p className="text-xs text-success">
                      Arrived: {format(new Date(stop.actualArrival), "MMM d, h:mm a")}
                    </p>
                  )}
                  {stop.proofOfDelivery && (
                    <p className="text-xs text-success flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Proof captured
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

        {/* Static truck marker at first stop (current location) - no animation */}
        {stops.length > 0 && (
          <Marker
            position={[
              stops.filter((s) => s.latitude !== undefined && s.longitude !== undefined)
                .sort((a, b) => a.sequence - b.sequence)[0].latitude!,
              stops.filter((s) => s.latitude !== undefined && s.longitude !== undefined)
                .sort((a, b) => a.sequence - b.sequence)[0].longitude!
            ]}
            icon={L.divIcon({
              className: "custom-truck-marker",
              html: `
                <div class="relative">
                  <div class="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg border-2 border-white">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.8 19.2L16 11l4-6-4-6 9 6-9 6-4 6Z"></path></svg>
                  </div>
                  <div class="absolute -bottom-2 left-1/2 -translate-x-1/2 w-2 h-2 bg-green-500 rounded-full opacity-75"></div>
                  <div class="absolute -top-8 left-1/2 -translate-x-1/2 bg-white text-xs font-medium px-1.5 py-0.5 rounded shadow whitespace-nowrap border border-gray-200">Current</div>
                </div>
              `,
              iconSize: [40, 50],
              iconAnchor: [20, 35],
            })}
          >
            <Popup>
              <div className="space-y-1">
                <p className="font-medium flex items-center gap-2 text-green-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.8 19.2L16 11l4-6-4-6 9 6-9 6-4 6Z"></path></svg>
                  Current Location (Simulated)
                </p>
                <p className="text-xs text-muted-foreground">Static prototype marker at first stop</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* "Simulated Tracking" badge overlay on map */}
        <Marker
          position={DEFAULT_CENTER}
          icon={L.divIcon({
            className: "simulated-tracking-badge",
            html: `
              <div class="absolute top-4 left-4 z-50">
                <span class="inline-flex items-center gap-1.5 bg-red-600 text-white text-xs font-medium px-2.5 py-1.5 rounded-full shadow-lg border-2 border-white">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  Simulated Tracking
                </span>
              </div>
            `,
            iconSize: [180, 40],
            iconAnchor: [0, 0],
          })}
        />
      </MapContainer>
    </div>
  );
}

export function TrackingMap({
  delivery,
  stops,
  className,
  height = "h-96",
  showSimulatedBadge = true,
}: TrackingMapProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {/* Map Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapIcon className="w-5 h-5" />
          <h3 className="font-medium">Delivery Tracking</h3>
        </div>
        <div className="flex items-center gap-2">
          {showSimulatedBadge && (
            <SimulatedBadge feature={["GPS Tracking", "Route Visualization", "Simulated ETA/Distance"].join(", ")} size="sm" inline />
          )}
        </div>
      </div>

      {/* Map */}
      <MapComponent
        delivery={delivery}
        stops={stops}
        height={height}
      />

      {/* Legend & Info - static, no live status */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/30 rounded-lg border border-border">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary text-xs font-bold">1</span>
            </div>
            <span className="text-muted-foreground">Stops in sequence</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-1 bg-blue-500 border-t-2 border-dashed border-blue-500" />
            <span className="text-muted-foreground">Simulated Route</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center">
              <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.8 19.2L16 11l4-6-4-6 9 6-9 6-4 6Z"></path></svg>
            </div>
            <span className="text-muted-foreground">Current Location (Static)</span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-1">
          <span>Prototype: </span>
          <span className="font-mono">Static map — no live updates</span>
        </div>
      </div>
    </div>
  );
}

// Mini map for list views - static version
export function MiniTrackingMap({
  stops,
  height = "h-40",
}: {
  stops: DeliveryStop[];
  className?: string;
  height?: string;
}) {
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (mapRef.current && stops.length > 0) {
      const bounds = L.latLngBounds([]);
      stops.forEach((stop) => {
        if (stop.latitude !== undefined && stop.longitude !== undefined) {
          bounds.extend([stop.latitude, stop.longitude]);
        }
      });
      if (bounds.isValid()) {
        mapRef.current.fitBounds(bounds, { padding: [20, 20], maxZoom: 16 });
      }
    }
  }, [stops]);

  if (stops.length === 0) {
    return (
      <div className={cn("w-full rounded-lg border border-border bg-muted/30 flex items-center justify-center", height)}>
        <MapIcon className="w-8 h-8 opacity-50" />
      </div>
    );
  }

  return (
    <div className={cn("w-full rounded-lg border border-border overflow-hidden", height)}>
      <MapContainer
        ref={mapRef}
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        className="w-full h-full"
        preferCanvas={true}
        attributionControl={false}
        zoomControl={false}
        scrollWheelZoom={false}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />

        {/* Route polyline */}
        {stops.length > 1 && (
          <Polyline
            positions={stops
              .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
              .sort((a, b) => a.sequence - b.sequence)
              .map((s) => [s.latitude!, s.longitude!] as [number, number])}
            color="#3b82f6"
            weight={2}
            opacity={0.6}
            dashArray="8, 4"
          />
        )}

        {/* Stops */}
        {stops
          .filter((s) => s.latitude !== undefined && s.longitude !== undefined)
          .sort((a, b) => a.sequence - b.sequence)
          .map((stop, index) => (
            <CircleMarker
              key={stop.id}
              center={[stop.latitude!, stop.longitude!]}
              radius={8}
              color="#3b82f6"
              fillColor={stop.status === "delivered" ? "#22c55e" : stop.status === "failed" ? "#ef4444" : "#3b82f6"}
              fillOpacity={1}
              weight={2}
            >
              <div className="text-center text-white text-[9px] font-bold leading-none mt-[1px]">
                {index + 1}
              </div>
            </CircleMarker>
          ))}
      </MapContainer>
    </div>
  );
}

// Hook for getting GPS state from store (simplified version - returns static mock)
export function useDeliveryGPS(deliveryId: string | null) {
  const [gpsState, setGpsState] = useState<{
    currentLocation: { lat: number; lng: number } | null;
    connectionLost: boolean;
    lastUpdate: string | null;
    gpsHistory: never[];
    isActive: boolean;
  }>({
    currentLocation: null,
    connectionLost: false,
    lastUpdate: null,
    gpsHistory: [],
    isActive: false,
  });

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: initialize GPS state */
  useEffect(() => {
    if (!deliveryId) {
      setGpsState({
        currentLocation: null,
        connectionLost: false,
        lastUpdate: null,
        gpsHistory: [],
        isActive: false,
      });
      return;
    }

    // Return static mock state - no live updates in prototype
    setGpsState({
      currentLocation: null,
      connectionLost: false,
      lastUpdate: new Date().toISOString(),
      gpsHistory: [],
      isActive: false,
    });
  }, [deliveryId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return gpsState;
}