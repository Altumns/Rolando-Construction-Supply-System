"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { GPSPoint } from "@/types/entities";

interface SimulatedGPSState {
  isActive: boolean;
  currentLocation: { lat: number; lng: number } | null;
  lastUpdate: string | null;
  connectionLost: boolean;
  gpsHistory: GPSPoint[];
  speed: number;
  heading: number;
}

interface UseSimulatedGPSReturn {
  state: SimulatedGPSState;
  start: (deliveryId: string) => void;
  stop: (deliveryId: string) => void;
  updatePosition: (deliveryId: string) => void;
}

const UPDATE_INTERVAL = 15000; // 15 seconds
const CONNECTION_TIMEOUT = 60000; // 60 seconds
const INTERPOLATION_STEPS = 10; // Steps between updates for smooth animation

// Predefined route coordinates for simulation (Metro Manila area)
const ROUTE_COORDINATES: Record<string, { lat: number; lng: number }[]> = {
  "DEL-2024-015": [
    { lat: 14.5995, lng: 120.9842 }, // Quezon City warehouse
    { lat: 14.6100, lng: 120.9900 }, // EDSA
    { lat: 14.6200, lng: 120.9950 }, // North Ave
    { lat: 14.6300, lng: 121.0000 }, // Quezon Ave
    { lat: 14.6488, lng: 121.0456 }, // Quezon City Hall (stop)
  ],
  "DEL-2024-016": [
    { lat: 14.5547, lng: 121.0244 }, // Makati warehouse
    { lat: 14.5600, lng: 121.0300 }, // Ayala Ave
    { lat: 14.5650, lng: 121.0350 }, // Buendia
    { lat: 14.5700, lng: 121.0400 }, // Magallanes
    { lat: 14.5547, lng: 121.0244 }, // Back to warehouse
  ],
  default: [
    { lat: 14.5995, lng: 120.9842 },
    { lat: 14.6050, lng: 120.9900 },
    { lat: 14.6100, lng: 120.9950 },
    { lat: 14.6150, lng: 121.0000 },
    { lat: 14.6200, lng: 121.0050 },
  ],
};

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

function calculateHeading(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const dLng = (to.lng - from.lng) * (Math.PI / 180);
  const lat1 = from.lat * (Math.PI / 180);
  const lat2 = to.lat * (Math.PI / 180);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const heading = Math.atan2(y, x) * (180 / Math.PI);
  return (heading + 360) % 360;
}

function calculateDistance(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const R = 6371; // Earth radius in km
  const dLat = (to.lat - from.lat) * (Math.PI / 180);
  const dLng = (to.lng - from.lng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(from.lat * (Math.PI / 180)) *
      Math.cos(to.lat * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function useSimulatedGPS(): UseSimulatedGPSReturn {
  const [state, setState] = useState<SimulatedGPSState>({
    isActive: false,
    currentLocation: null,
    lastUpdate: null,
    connectionLost: false,
    gpsHistory: [],
    speed: 0,
    heading: 0,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const watchdogRef = useRef<NodeJS.Timeout | null>(null);
  const currentDeliveryRef = useRef<string | null>(null);
  const routeProgressRef = useRef<number>(0);
  const currentRouteRef = useRef<{ lat: number; lng: number }[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const interpolationStepRef = useRef<number>(0);
  const lastUpdateTimeRef = useRef<number>(0);

  const { getDelivery, updateDriver } = useDeliveryStore();

  // Initialize lastUpdateTimeRef on mount
  useEffect(() => {
    lastUpdateTimeRef.current = Date.now();
  }, []);

  const stopSimulation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (watchdogRef.current) {
      clearInterval(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    currentDeliveryRef.current = null;
    routeProgressRef.current = 0;
    interpolationStepRef.current = 0;
    setState((prev) => ({ ...prev, isActive: false, connectionLost: false }));
  }, []);

  const updatePosition = useCallback(
    (deliveryId: string) => {
      const delivery = getDelivery(deliveryId);
      if (!delivery || !delivery.driverId) return;

      const driver = useDeliveryStore.getState().getDriver(delivery.driverId);
      if (!driver) return;

      const route = currentRouteRef.current;
      if (route.length < 2) return;

      const progress = routeProgressRef.current;
      if (progress >= route.length - 1) return;

      const from = route[Math.floor(progress)];
      const to = route[Math.ceil(progress)];
      const t = progress - Math.floor(progress);

      const newLat = lerp(from.lat, to.lat, t);
      const newLng = lerp(from.lng, to.lng, t);
      const newHeading = calculateHeading(from, to);
      const distance = calculateDistance(from, to);
      const speed = distance / (UPDATE_INTERVAL / 1000 / 60 / 60); // km/h

      // Update driver location in store
      updateDriver(delivery.driverId, {
        currentLocation: { lat: newLat, lng: newLng },
        lastGpsUpdate: new Date().toISOString(),
      });

      // Add to GPS history
      const gpsPoint: GPSPoint = {
        lat: newLat,
        lng: newLng,
        timestamp: new Date().toISOString(),
        speed,
        heading: newHeading,
        accuracy: 5 + Math.random() * 10, // 5-15m accuracy
        isSimulated: true,
      };

      setState((prev) => ({
        ...prev,
        currentLocation: { lat: newLat, lng: newLng },
        lastUpdate: new Date().toISOString(),
        connectionLost: false,
        gpsHistory: [...prev.gpsHistory.slice(-99), gpsPoint], // Keep last 100 points
        speed,
        heading: newHeading,
      }));

      lastUpdateTimeRef.current = Date.now();

      // Advance progress
      routeProgressRef.current += 1 / (route.length * INTERPOLATION_STEPS);
    },
    [getDelivery, updateDriver]
  );

  // Smooth interpolation animation - use ref to avoid self-reference in useCallback
  const animateInterpolationRef = useRef<() => void>(() => {});

  const animateInterpolation = useCallback(() => {
    if (!currentDeliveryRef.current) return;

    const delivery = getDelivery(currentDeliveryRef.current);
    if (!delivery || !delivery.driverId) return;

    const driver = useDeliveryStore.getState().getDriver(delivery.driverId);
    if (!driver) return;

    const route = currentRouteRef.current;
    if (route.length < 2) return;

    const progress = routeProgressRef.current;
    if (progress >= route.length - 1) return;

    const from = route[Math.floor(progress)];
    const to = route[Math.ceil(progress)];
    const stepProgress = interpolationStepRef.current / INTERPOLATION_STEPS;
    const t = (progress - Math.floor(progress)) + stepProgress / (route.length * INTERPOLATION_STEPS);

    const newLat = lerp(from.lat, to.lat, t);
    const newLng = lerp(from.lng, to.lng, t);
    const newHeading = calculateHeading(from, to);
    const distance = calculateDistance(from, to);
    const speed = distance / (UPDATE_INTERVAL / 1000 / 60 / 60);

    updateDriver(delivery.driverId, {
      currentLocation: { lat: newLat, lng: newLng },
      lastGpsUpdate: new Date().toISOString(),
    });

    setState((prev) => ({
      ...prev,
      currentLocation: { lat: newLat, lng: newLng },
      heading: newHeading,
      speed,
    }));

    interpolationStepRef.current++;
    if (interpolationStepRef.current >= INTERPOLATION_STEPS) {
      interpolationStepRef.current = 0;
    }

    animationFrameRef.current = requestAnimationFrame(animateInterpolationRef.current);
  }, [getDelivery, updateDriver]);

  // Keep ref in sync with callback
  useEffect(() => {
    animateInterpolationRef.current = animateInterpolation;
  }, [animateInterpolation]);

  const start = useCallback(
    (deliveryId: string) => {
      stopSimulation();

      const delivery = getDelivery(deliveryId);
      if (!delivery) return;

      const route = ROUTE_COORDINATES[deliveryId] || ROUTE_COORDINATES.default;
      currentRouteRef.current = route;
      currentDeliveryRef.current = deliveryId;
      routeProgressRef.current = 0;
      interpolationStepRef.current = 0;

      // Set initial position to first route point
      const startPoint = route[0];
      if (delivery.driverId) {
        updateDriver(delivery.driverId, {
          currentLocation: startPoint,
          lastGpsUpdate: new Date().toISOString(),
          isGpsActive: true,
        });
      }

      setState({
        isActive: true,
        currentLocation: startPoint,
        lastUpdate: new Date().toISOString(),
        connectionLost: false,
        gpsHistory: [
          {
            lat: startPoint.lat,
            lng: startPoint.lng,
            timestamp: new Date().toISOString(),
            speed: 0,
            heading: 0,
            accuracy: 5,
            isSimulated: true,
          },
        ],
        speed: 0,
        heading: 0,
      });

      lastUpdateTimeRef.current = Date.now();

      // Start position updates
      intervalRef.current = setInterval(() => {
        updatePosition(deliveryId);
      }, UPDATE_INTERVAL);

      // Start smooth interpolation
      animateInterpolation();

      // Connection watchdog
      watchdogRef.current = setInterval(() => {
        const timeSinceUpdate = Date.now() - lastUpdateTimeRef.current;
        if (timeSinceUpdate > CONNECTION_TIMEOUT) {
          setState((prev) => ({ ...prev, connectionLost: true }));
        }
      }, 5000);
    },
    [getDelivery, updateDriver, stopSimulation, updatePosition, animateInterpolation]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSimulation();
    };
  }, [stopSimulation]);

  return { state, start, stop: stopSimulation, updatePosition };
}

// Hook for getting GPS state without controlling it
export function useGPSSubscription(deliveryId: string | null) {
  const [gpsState, setGpsState] = useState<SimulatedGPSState | null>(() => {
    if (!deliveryId) return null;
    const delivery = useDeliveryStore.getState().getDelivery(deliveryId);
    if (!delivery || !delivery.driverId) return null;
    const driver = useDeliveryStore.getState().getDriver(delivery.driverId);
    if (!driver) return null;

    return {
      isActive: delivery.isGpsActive,
      currentLocation: driver.currentLocation || null,
      lastUpdate: driver.lastGpsUpdate || null,
      connectionLost: false,
      gpsHistory: delivery.gpsHistory || [],
      speed: 0,
      heading: 0,
    };
  });

  useEffect(() => {
    if (!deliveryId) {
      return;
    }

    const delivery = useDeliveryStore.getState().getDelivery(deliveryId);
    if (!delivery || !delivery.driverId) {
      return;
    }

    const driver = useDeliveryStore.getState().getDriver(delivery.driverId);
    if (!driver) {
      return;
    }

    // Subscribe to store changes
    const unsubscribe = useDeliveryStore.subscribe((state) => {
      const updatedDelivery = state.getDelivery(deliveryId);
      const updatedDriver = updatedDelivery?.driverId ? state.getDriver(updatedDelivery.driverId) : null;

      if (updatedDelivery && updatedDriver) {
        setGpsState((prev) => ({
          ...prev,
          isActive: updatedDelivery.isGpsActive,
          currentLocation: updatedDriver.currentLocation || prev?.currentLocation || null,
          lastUpdate: updatedDriver.lastGpsUpdate || prev?.lastUpdate || null,
          connectionLost: prev?.connectionLost ?? false,
          gpsHistory: updatedDelivery.gpsHistory || prev?.gpsHistory || [],
          speed: prev?.speed ?? 0,
          heading: prev?.heading ?? 0,
        }));
      }
    });

    return unsubscribe;
  }, [deliveryId]);

  return gpsState;
}