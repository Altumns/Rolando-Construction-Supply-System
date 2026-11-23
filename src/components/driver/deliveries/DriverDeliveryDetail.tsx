"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import NextImage from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { format, formatDistanceToNow } from "date-fns";
import {
  MapPin, Truck, Clock, CheckCircle, XCircle, Loader2, AlertTriangle,
  Package, Calendar, Phone, MapPin as MapPinIcon, Warehouse,
  ChevronDown, ChevronUp, Map, Camera, Image as LucideImage, Trash2, Download,
  X, Loader, Wifi, WifiOff, Navigation2
} from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { cn } from "@/lib/utils";
import { useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { useSimulatedGPS } from "@/lib/hooks/useSimulatedGPS";
import { useDeliveryPhotos } from "@/lib/hooks/useDeliveryPhotos";
import { Delivery, DeliveryStop, DeliveryStatus, DeliveryStopStatus } from "@/types/entities";
// DeliveryPhoto imported for type reference in useDeliveryPhotos hook
import { TrackingMap } from "@/components/maps/TrackingMap";
import { toast } from "@/components/ui/use-toast";

const statusVariants: Record<DeliveryStatus, "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
  pending: "warning",
  preparing: "info",
  ready: "info",
  assigned: "info",
  "on-delivery": "default",
  delivered: "success",
  failed: "destructive",
  cancelled: "secondary",
};

const statusLabels: Record<DeliveryStatus, string> = {
  pending: "Pending",
  preparing: "Preparing",
  ready: "Ready",
  assigned: "Assigned",
  "on-delivery": "On Delivery",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
};

const stopStatusVariants: Record<DeliveryStopStatus, "default" | "success" | "destructive" | "warning" | "info" | "secondary"> = {
  pending: "warning",
  arrived: "info",
  delivered: "success",
  failed: "destructive",
  skipped: "secondary",
};

const stopStatusLabels: Record<DeliveryStopStatus, string> = {
  pending: "Pending",
  arrived: "Arrived",
  delivered: "Delivered",
  failed: "Failed",
  skipped: "Skipped",
};

const failureReasons = [
  { value: "customer-unavailable", label: "Customer unavailable" },
  { value: "address-not-found", label: "Address not found / incorrect" },
  { value: "refused-delivery", label: "Customer refused delivery" },
  { value: "vehicle-issue", label: "Vehicle breakdown" },
  { value: "traffic-delay", label: "Traffic / road closure" },
  { value: "weather", label: "Severe weather" },
  { value: "other", label: "Other" },
];

interface DriverDeliveryDetailProps {
  deliveryId: string;
}

export function DriverDeliveryDetail({ deliveryId }: DriverDeliveryDetailProps) {
  const delivery = useDeliveryStore(
    (state) => state.getDelivery(deliveryId)
  );

  const { state: gpsState, start: startGPS, stop: stopGPS } = useSimulatedGPS();
  const {
    uploadPhoto,
    removePhoto,
    openPreview,
    closePreview,
    previewUrl,
    previewPhoto,
    hasPhotoForStop,
    loadPhotos,
    getPhotoForStop,
  } = useDeliveryPhotos();

  const [activeTab, setActiveTab] = useState<string>("overview");
  const [expandedStops, setExpandedStops] = useState<Set<string>>(new Set());
  const [showFailedDialog, setShowFailedDialog] = useState<{ stopId: string | null }>({ stopId: null });
  const [failedReason, setFailedReason] = useState<string>("");
  const [failedNotes, setFailedNotes] = useState<string>("");
  const [isSubmittingFailed, setIsSubmittingFailed] = useState(false);

  // Load photos when delivery changes
  useEffect(() => {
    if (delivery) {
      loadPhotos(delivery.id);
    }
  }, [delivery, loadPhotos]);

  // Start GPS when delivery becomes active
  useEffect(() => {
    if (delivery?.status === "on-delivery" && delivery.isGpsActive) {
      startGPS(delivery.id);
    } else {
      stopGPS(deliveryId);
    }
  }, [delivery, deliveryId, startGPS, stopGPS]);

  const toggleStop = useCallback((stopId: string) => {
    setExpandedStops((prev) => {
      const next = new Set(prev);
      if (next.has(stopId)) {
        next.delete(stopId);
      } else {
        next.add(stopId);
      }
      return next;
    });
  }, []);

  const getStatusBadge = (status: DeliveryStatus) => {
    const variant = statusVariants[status] || "default";
    return (
      <Badge variant={variant} className="capitalize text-sm">
        {statusLabels[status] || status}
      </Badge>
    );
  };

  const getStopStatusBadge = (status: DeliveryStopStatus) => {
    const variant = stopStatusVariants[status] || "default";
    return (
      <Badge variant={variant} className="text-xs capitalize">
        {stopStatusLabels[status] || status}
      </Badge>
    );
  };

  const handleStartDelivery = useCallback(async () => {
    if (!delivery) return;
    const { updateDeliveryStatus } = useDeliveryStore.getState();
    const success = updateDeliveryStatus(delivery.id, "on-delivery", "driver");
    if (success) {
      // Start GPS simulation
      startGPS(delivery.id);
      toast({ title: "Delivery started", description: "GPS tracking activated" });
    }
  }, [delivery, startGPS]);

  const handleArriveAtStop = useCallback(async (stopId: string) => {
    if (!delivery) return;
    const { updateDeliveryStop } = useDeliveryStore.getState();
    const success = updateDeliveryStop(delivery.id, stopId, {
      status: "arrived",
      actualArrival: new Date().toISOString(),
    });
    if (success) {
      toast({ title: "Arrived at stop", description: "Ready to deliver" });
    }
  }, [delivery]);

  const handleCompleteStop = useCallback(async (stopId: string, photoFile?: File) => {
    if (!delivery) return;
    const { completeDeliveryStop, updateDeliveryStatus } = useDeliveryStore.getState();

    let photoKey: string | undefined;
    if (photoFile) {
      try {
        const photo = await uploadPhoto(delivery.id, stopId, photoFile, "driver", gpsState.currentLocation?.lat, gpsState.currentLocation?.lng);
        photoKey = photo.id;
      } catch {
        toast({ title: "Photo upload failed", description: "Please try again", variant: "destructive" });
        return;
      }
    }

    const success = completeDeliveryStop(delivery.id, stopId, photoKey);
    if (success) {
      // Check if all stops are delivered
      const updatedDelivery = useDeliveryStore.getState().getDelivery(delivery.id);
      if (updatedDelivery) {
        const allDelivered = updatedDelivery.stops.every(s => s.status === "delivered" || s.status === "skipped");
        if (allDelivered) {
          updateDeliveryStatus(delivery.id, "delivered", "driver");
          stopGPS(delivery.id);
        }
      }
      toast({ title: "Stop completed", description: "Proof of delivery recorded" });
    }
  }, [delivery, uploadPhoto, gpsState.currentLocation, stopGPS]);

  const _handleFailStop = useCallback(async (stopId: string) => {
    if (!delivery) return;
    const { failDeliveryStop: _failDeliveryStop, updateDeliveryStatus } = useDeliveryStore.getState();

    // Check if all stops are failed
    const updatedDelivery = useDeliveryStore.getState().getDelivery(delivery.id);
    if (updatedDelivery) {
      const remainingStops = updatedDelivery.stops.filter(s => s.id !== stopId && s.status !== "delivered" && s.status !== "skipped" && s.status !== "failed");
      if (remainingStops.length === 0) {
        // Last stop failed - mark delivery as failed
        updateDeliveryStatus(delivery.id, "failed", "driver");
        stopGPS(delivery.id);
      }
    }

    toast({ title: "Delivery failed", description: "Owner has been notified" });
  }, [delivery, stopGPS]);

  const handleSubmitFailed = useCallback(async () => {
    if (!delivery || !showFailedDialog.stopId) return;
    setIsSubmittingFailed(true);
    try {
      const { failDeliveryStop } = useDeliveryStore.getState();
      const success = failDeliveryStop(
        delivery.id,
        showFailedDialog.stopId,
        failedReason,
        failedNotes
      );
      if (success) {
        setShowFailedDialog({ stopId: null });
        setFailedReason("");
        setFailedNotes("");
        toast({ title: "Failure reported", description: "Owner has been notified" });
      }
    } catch {
      toast({ title: "Failed to report", variant: "destructive" });
    } finally {
      setIsSubmittingFailed(false);
    }
  }, [delivery, showFailedDialog.stopId, failedReason, failedNotes]);

  const canMarkDelivered = (stop: DeliveryStop) => {
    return hasPhotoForStop(stop.id);
  };

  if (!delivery) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Delivery not found</p>
      </div>
    );
  }

  const isActive = delivery.status === "on-delivery";
  const canStart = delivery.status === "assigned" || delivery.status === "ready";
  const isCompleted = delivery.status === "delivered" || delivery.status === "failed" || delivery.status === "cancelled";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-5 h-5" />
            {delivery.deliveryNumber}
            <SimulatedBadge feature="GPS Tracking" size="sm" inline />
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Order: {delivery.orderId} • {delivery.stops.length} stop{delivery.stops.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {getStatusBadge(delivery.status)}
          {isActive && (
            <Badge variant="success" className="flex items-center gap-1 animate-pulse">
              <Loader2 className="w-3 h-3" />
              Live GPS
            </Badge>
          )}
          {gpsState.connectionLost && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <WifiOff className="w-3 h-3" />
              Connection Lost
            </Badge>
          )}
        </div>
      </div>

      {/* GPS Status Bar */}
      {isActive && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm font-medium text-green-700">GPS Active</span>
                </div>
                {gpsState.currentLocation && (
                  <span className="text-xs text-muted-foreground font-mono">
                    {gpsState.currentLocation.lat.toFixed(6)}, {gpsState.currentLocation.lng.toFixed(6)}
                  </span>
                )}
                {gpsState.lastUpdate && (
                  <span className="text-xs text-muted-foreground">
                    Updated {formatDistanceToNow(new Date(gpsState.lastUpdate), { addSuffix: true })}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  <Wifi className="w-3 h-3 mr-1" />
                  {gpsState.connectionLost ? "Disconnected" : "Connected"}
                </Badge>
                <SimulatedBadge label="Simulated GPS" size="sm" inline />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 border-b">
          <TabsTrigger value="overview">
            <Map className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="stops">
            <Warehouse className="w-4 h-4 mr-2" />
            Stops ({delivery.stops.length})
          </TabsTrigger>
          <TabsTrigger value="tracking">
            <Navigation2 className="w-4 h-4 mr-2" />
            Tracking
          </TabsTrigger>
          <TabsTrigger value="timeline">
            <Clock className="w-4 h-4 mr-2" />
            Timeline
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Delivery Info */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4" />
                  Delivery Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Scheduled</p>
                  <p className="font-medium">{format(new Date(delivery.scheduledAt), "MMMM d, yyyy 'at' h:mm a")}</p>
                </div>
                {delivery.startedAt && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Started</p>
                    <p className="font-medium">{format(new Date(delivery.startedAt), "MMMM d, yyyy 'at' h:mm a")}</p>
                  </div>
                )}
                {delivery.completedAt && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Completed</p>
                    <p className="font-medium">{format(new Date(delivery.completedAt), "MMMM d, yyyy 'at' h:mm a")}</p>
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Delivery Fee</p>
                  <p className="font-medium text-lg">₱{delivery.deliveryFee.toLocaleString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Distance</p>
                  <p className="font-medium">{delivery.totalDistance} km</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Est. Duration</p>
                  <p className="font-medium">{delivery.estimatedDuration} min</p>
                </div>
              </CardContent>
            </Card>

            {/* Truck Info */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Truck className="w-4 h-4" />
                  Truck
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {delivery.truckPlateNumber ? (
                  <>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Plate Number</p>
                      <p className="font-medium font-mono">{delivery.truckPlateNumber}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Driver</p>
                      <p className="font-medium">{delivery.driverName || "Not assigned"}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground text-center py-4">No truck assigned</p>
                )}
              </CardContent>
            </Card>

            {/* Progress */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  {delivery.stops.map((stop, index) => (
                    <div key={stop.id} className="flex items-center gap-2">
                      <span className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium",
                        stop.status === "delivered" ? "bg-green-500 text-white" :
                        stop.status === "failed" ? "bg-red-500 text-white" :
                        stop.status === "arrived" ? "bg-blue-500 text-white" :
                        "bg-muted text-muted-foreground"
                      )}>
                        {index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{stop.customerName}</p>
                        <p className="text-xs text-muted-foreground truncate">{stop.address.addressLine1}</p>
                      </div>
                      <Badge
                        variant={stopStatusVariants[stop.status] || "default"}
                        className="text-xs capitalize whitespace-nowrap"
                      >
                        {stopStatusLabels[stop.status] || stop.status}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${(delivery.stops.filter(s => s.status === "delivered").length / delivery.stops.length) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  {delivery.stops.filter(s => s.status === "delivered").length} of {delivery.stops.length} stops completed
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          {!isCompleted && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex flex-wrap gap-2">
                  {canStart && (
                    <Button
                      onClick={handleStartDelivery}
                      className="w-full sm:w-auto"
                      size="lg"
                    >
                      <Truck className="w-4 h-4 mr-2" />
                      Start Delivery
                    </Button>
                  )}
                  {isActive && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => setActiveTab("stops")}
                        className="w-full sm:w-auto"
                      >
                        <Warehouse className="w-4 h-4 mr-2" />
                        Manage Stops
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <SimulatedBadge
            feature={["GPS Tracking", "Route Visualization", "Proof of Delivery"].join(", ")}
            description="Delivery tracking, GPS simulation, and proof of delivery are prototype features."
            size="sm"
            inline={false}
          />
        </TabsContent>

        {/* Stops Tab */}
        <TabsContent value="stops" className="space-y-4">
          {delivery.stops.length > 0 ? (
            delivery.stops.map((stop, index) => (
              <StopCard
                key={stop.id}
                stop={stop}
                index={index}
                delivery={delivery}
                isActive={isActive}
                expanded={expandedStops.has(stop.id)}
                onToggle={() => toggleStop(stop.id)}
                onArrive={() => handleArriveAtStop(stop.id)}
                onComplete={(file) => handleCompleteStop(stop.id, file)}
                onFail={() => setShowFailedDialog({ stopId: stop.id })}
                canMarkDelivered={canMarkDelivered(stop)}
                hasPhoto={hasPhotoForStop(stop.id)}
                getStopStatusBadge={getStopStatusBadge}
                onViewProof={(deliveryId, stopId) => getPhotoForStop(deliveryId, stopId).then(photo => photo && openPreview(photo))}
              />
            ))
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Warehouse className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No stops for this delivery</p>
            </div>
          )}
        </TabsContent>

        {/* Tracking Tab */}
        <TabsContent value="tracking" className="space-y-4">
          <TrackingMap
            delivery={delivery}
            stops={delivery.stops}
            isActive={isActive}
            height="h-96"
            showSimulatedBadge={true}
          />
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="space-y-4">
          <div className="relative">
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
            {[
              { label: "Created", date: delivery.createdAt, icon: <Package className="w-4 h-4" />, color: "text-primary" },
              { label: "Scheduled", date: delivery.scheduledAt, icon: <Calendar className="w-4 h-4" />, color: "text-blue-500" },
              ...(delivery.startedAt ? [{ label: "Started", date: delivery.startedAt, icon: <Truck className="w-4 h-4" />, color: "text-yellow-500" }] : []),
              ...(delivery.completedAt ? [{
                label: delivery.status === "delivered" ? "Delivered" : "Completed",
                date: delivery.completedAt,
                icon: delivery.status === "delivered" ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />,
                color: delivery.status === "delivered" ? "text-green-500" : "text-red-500"
              }] : []),
            ].map((event, _index) => (
              <div key={event.label} className="relative pl-14 pb-8">
                <div className="absolute left-4 top-1 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center" style={{ backgroundColor: event.color.replace("text-", "bg-") }}>
                  {event.icon}
                </div>
                <div className="bg-card rounded-lg border p-4">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{event.label}</p>
                  <p className="text-sm font-medium">{format(new Date(event.date), "MMMM d, yyyy 'at' h:mm a")}</p>
                  <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(event.date), { addSuffix: true })}</p>
                </div>
              </div>
            ))}
          </div>
          <SimulatedBadge
            feature={["GPS Timeline", "Real-time Status Updates", "Route Visualization"].join(", ")}
            description="Delivery tracking, GPS simulation, and route visualization are prototype features."
            size="sm"
            inline={false}
          />
        </TabsContent>
      </Tabs>

      {/* Photo Preview Dialog */}
      {previewPhoto && previewUrl && (
        <Dialog open={true} onOpenChange={closePreview}>
          <DialogContent className="max-w-2xl max-h-[90vh] p-0">
            <DialogHeader className="border-b pb-4">
              <DialogTitle className="flex items-center justify-between">
                <span>Proof of Delivery Photo</span>
                <Button variant="ghost" size="icon" onClick={closePreview} aria-label="Close photo preview">
                  <X className="w-5 h-5" />
                </Button>
              </DialogTitle>
            </DialogHeader>
            <div className="p-4">
              <NextImage
                src={previewUrl}
                alt="Proof of delivery"
                className="w-full h-auto max-h-[60vh] object-contain rounded-lg"
                fill
                sizes="100vw"
                style={{ objectFit: "contain" }}
              />
              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>Captured: {format(new Date(previewPhoto.capturedAt), "MMM d, yyyy 'at' h:mm a")}</p>
                  <p>By: {previewPhoto.capturedBy}</p>
                  {previewPhoto.latitude && previewPhoto.longitude && (
                    <p className="font-mono">
                      {previewPhoto.latitude.toFixed(6)}, {previewPhoto.longitude.toFixed(6)}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => {
                    const a = document.createElement('a');
                    a.href = previewUrl;
                    a.download = previewPhoto.fileName;
                    a.click();
                  }}>
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                  <Button variant="destructive" onClick={() => removePhoto(previewPhoto.id)}>
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Failed Delivery Dialog */}
      <AlertDialog open={!!showFailedDialog.stopId} onOpenChange={(open: boolean) => !open && setShowFailedDialog({ stopId: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Report Failed Delivery</AlertDialogTitle>
            <AlertDialogDescription>
              Select a reason and add notes for the failed delivery. The owner will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Reason</label>
              <select
                value={failedReason}
                onChange={(e) => setFailedReason(e.target.value)}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select reason...</option>
                {failureReasons.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Notes</label>
              <textarea
                value={failedNotes}
                onChange={(e) => setFailedNotes(e.target.value)}
                rows={3}
                placeholder="Additional details about the failure..."
                className="w-full px-3 py-2 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitFailed} disabled={isSubmittingFailed || !failedReason}>
              {isSubmittingFailed ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Report Failure"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StopCard({
  stop,
  index,
  delivery,
  isActive,
  expanded,
  onToggle,
  onArrive,
  onComplete,
  onFail,
  canMarkDelivered,
  hasPhoto,
  getStopStatusBadge,
  onViewProof,
}: {
  stop: DeliveryStop;
  index: number;
  delivery: Delivery;
  isActive: boolean;
  expanded: boolean;
  onToggle: () => void;
  onArrive: () => void;
  onComplete: (file?: File) => void;
  onFail: () => void;
  canMarkDelivered: boolean;
  hasPhoto: boolean;
  getStopStatusBadge: (status: DeliveryStopStatus) => React.ReactNode;
  onViewProof: (deliveryId: string, stopId: string) => void;
}) {
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [showPhotoInput, setShowPhotoInput] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    setPhotoFile(file);
    setShowPhotoInput(false);
  };

  const handleCompleteWithPhoto = async () => {
    if (!canMarkDelivered && !photoFile) {
      setShowPhotoInput(true);
      return;
    }
    setIsUploading(true);
    await onComplete(photoFile || undefined);
    setPhotoFile(null);
    setIsUploading(false);
  };

  const isCurrentStop = stop.status === "pending" || stop.status === "arrived";
  const isCompleted = stop.status === "delivered";

  return (
    <Card className={cn("overflow-hidden", isCurrentStop && isActive && "ring-2 ring-primary/50")}>
      <CardHeader className={cn("pb-2 cursor-pointer", !expanded && "hover:bg-muted/50")} onClick={onToggle}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center font-medium text-sm",
              stop.status === "delivered" ? "bg-green-500 text-white" :
              stop.status === "failed" ? "bg-red-500 text-white" :
              stop.status === "arrived" ? "bg-blue-500 text-white" :
              "bg-primary/10 text-primary"
            )}>
              {index + 1}
            </span>
            <div>
              <p className="font-medium">{stop.customerName}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <MapPinIcon className="w-3 h-3" />
                {stop.address.addressLine1}, {stop.address.city}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStopStatusBadge(stop.status)}
            {hasPhoto && stop.proofOfDelivery && (
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => { e.stopPropagation(); onViewProof(delivery.id, stop.id); }}
                className="h-6 w-6 p-0 text-green-600 hover:text-green-700"
                aria-label="View proof of delivery"
              >
                <CheckCircle className="w-4 h-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onToggle(); }}
              className="h-6 w-6 p-0"
              aria-label={expanded ? "Collapse" : "Expand"}
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="space-y-4 pt-0">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Address</p>
              <address className="not-italic text-sm">
                <p>{stop.address.addressLine1}</p>
                {stop.address.addressLine2 && <p>{stop.address.addressLine2}</p>}
                <p>{stop.address.city}, {stop.address.province} {stop.address.postalCode || ""}</p>
              </address>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Contact</p>
              <div className="space-y-1 text-sm">
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  {stop.customerPhone || "N/A"}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Timing</p>
              <div className="space-y-1 text-sm">
                {stop.estimatedArrival && (
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    Est: {format(new Date(stop.estimatedArrival), "MMM d, h:mm a")}
                  </p>
                )}
                {stop.actualArrival && (
                  <p className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    Actual: {format(new Date(stop.actualArrival), "MMM d, h:mm a")}
                  </p>
                )}
                {stop.actualDeparture && (
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    Departed: {format(new Date(stop.actualDeparture), "MMM d, h:mm a")}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Status</p>
              <div className="space-y-1">
                {getStopStatusBadge(stop.status)}
                {stop.failureReason && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Failed: {stop.failureReason}
                  </p>
                )}
              </div>
            </div>
          </div>

          {stop.instructions && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Instructions</p>
              <p className="text-sm">{stop.instructions}</p>
            </div>
          )}

          {stop.failureNotes && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <p className="text-xs text-destructive">Failure Notes</p>
              <p className="text-sm">{stop.failureNotes}</p>
            </div>
          )}

          {stop.proofOfDelivery && (
            <div className="bg-success/10 border border-success/20 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-success" />
                <div>
                  <p className="text-xs text-muted-foreground">Proof of Delivery</p>
                  <p className="text-sm">Photo captured at {format(new Date(stop.proofOfDelivery.capturedAt), "MMM d, h:mm a")}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => onViewProof(delivery.id, stop.id)} className="ml-auto" aria-label="View proof of delivery photo">
                  <LucideImage className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Status History */}
          {stop.statusHistory.length > 0 && (
            <div className="border-t pt-4">
              <p className="text-xs text-muted-foreground mb-2">Status History</p>
              <div className="space-y-2">
                {stop.statusHistory.map((history, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                    <span className="text-muted-foreground">{format(new Date(history.timestamp), "MMM d, h:mm a")}</span>
                    <Badge variant="secondary" className="text-xs capitalize">
                      {history.status.replace("-", " ")}
                    </Badge>
                    <span className="text-muted-foreground">by {history.updatedBy}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {!isCompleted && isActive && isCurrentStop && (
            <div className="border-t pt-4 space-y-2">
              <p className="text-xs text-muted-foreground">Actions</p>
              <div className="flex flex-wrap gap-2">
                {stop.status === "pending" && (
                  <Button onClick={onArrive} size="sm" variant="secondary">
                    <MapPin className="w-3.5 h-3.5 mr-1" />
                    Arrive
                  </Button>
                )}
                {stop.status === "arrived" && (
                  <>
                    <Button
                      onClick={() => {
                        if (canMarkDelivered) {
                          handleCompleteWithPhoto();
                        } else {
                          setShowPhotoInput(true);
                        }
                      }}
                      size="sm"
                      disabled={isUploading}
                    >
                      {isUploading ? <Loader className="w-3.5 h-3.5 mr-1 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5 mr-1" />}
                      {canMarkDelivered ? "Complete" : "Complete (Photo Required)"}
                    </Button>
                    {!canMarkDelivered && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowPhotoInput(true)}
                      >
                        <Camera className="w-3.5 h-3.5 mr-1" />
                        Take Photo
                      </Button>
                    )}
                  </>
                )}
                <Button variant="destructive" size="sm" onClick={onFail}>
                  <XCircle className="w-3.5 h-3.5 mr-1" />
                  Report Failed
                </Button>
              </div>

              {showPhotoInput && (
                <div className="space-y-2 p-3 bg-muted/50 rounded-lg border border-border">
                  <p className="text-xs text-muted-foreground">Take or select photo for proof of delivery</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelect(file);
                    }}
                    className="hidden"
                    id={`photo-input-${stop.id}`}
                  />
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      <Camera className="w-3.5 h-3.5 mr-1" />
                      Camera
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) handleFileSelect(file);
                      };
                      input.click();
                    }}>
                      <LucideImage className="w-3.5 h-3.5 mr-1" />
                      Gallery
                    </Button>
                    {photoFile && (
                      <Button variant="outline" size="sm" onClick={() => { setPhotoFile(null); setShowPhotoInput(false); }}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  {photoFile && (
                    <div className="flex items-center gap-2 p-2 bg-background rounded border">
                      <NextImage
                        src={URL.createObjectURL(photoFile)}
                        alt="Preview"
                        width={64}
                        height={64}
                        className="w-16 h-16 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{photoFile.name}</p>
                        <p className="text-xs text-muted-foreground">{(photoFile.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <Button size="sm" onClick={handleCompleteWithPhoto} disabled={isUploading}>
                        {isUploading ? <Loader className="w-3.5 h-3.5 animate-spin" /> : "Confirm"}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}