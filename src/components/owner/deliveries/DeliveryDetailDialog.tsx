"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Delivery, DeliveryStatus, DeliveryStopStatus } from "@/types/entities";
import { format, formatDistanceToNow } from "date-fns";
import { MapPin, Truck, User, Clock, CheckCircle, XCircle, AlertTriangle, Map, Package, Calendar, Phone, Mail, Warehouse, ChevronDown, ChevronUp, Map as MapIcon } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency } from "@/lib/utils";

// Dynamic import TrackingMap to avoid SSR issues with Leaflet
const TrackingMap = dynamic(() => import("@/components/maps/TrackingMap").then((mod) => mod.TrackingMap), {
  ssr: false,
  loading: () => (
    <div className="h-96 w-full flex items-center justify-center bg-muted/30 rounded-lg border border-border">
      <div className="text-center text-muted-foreground">
        <MapIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
        <p>Loading map...</p>
      </div>
    </div>
  ),
});

interface DeliveryDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  delivery: Delivery | null;
}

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

export function DeliveryDetailDialog({
  open,
  onOpenChange,
  delivery,
}: DeliveryDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [expandedStops, setExpandedStops] = useState<Set<string>>(new Set());

  if (!delivery) return null;

  const toggleStop = (stopId: string) => {
    setExpandedStops((prev) => {
      const next = new Set(prev);
      if (next.has(stopId)) {
        next.delete(stopId);
      } else {
        next.add(stopId);
      }
      return next;
    });
  };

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

  const firstStop = delivery.stops[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl sm:max-w-[800px] max-h-[90vh] overflow-hidden">
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <Package className="w-5 h-5" />
                {delivery.deliveryNumber}
                <SimulatedBadge feature="Delivery Tracking" size="sm" inline />
              </DialogTitle>
              <p className="text-muted-foreground text-sm mt-1">
                Order: {delivery.orderId} • {delivery.orderType === "online" ? "Online Order" : "POS Order"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {getStatusBadge(delivery.status)}
            </div>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-[calc(100%-120px)] flex flex-col">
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
              <MapIcon className="w-4 h-4 mr-2" />
              Tracking
            </TabsTrigger>
            <TabsTrigger value="timeline">
              <Clock className="w-4 h-4 mr-2" />
              Timeline
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="flex-1 overflow-y-auto p-4 space-y-4">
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
                    <p className="font-medium text-lg">{formatCurrency(delivery.deliveryFee)}</p>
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

              {/* Customer Info (First Stop) */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4" />
                    Customer
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {firstStop ? (
                    <>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">Name</p>
                        <p className="font-medium">{firstStop.customerName}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">Phone</p>
                        <p className="font-medium">{firstStop.customerPhone || "N/A"}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">Address</p>
                        <p className="text-sm text-muted-foreground">
                          {firstStop.address.addressLine1}
                          {firstStop.address.addressLine2 && `, ${firstStop.address.addressLine2}`}
                          <br />
                          {firstStop.address.city}, {firstStop.address.province} {firstStop.address.postalCode}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No stops</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Additional Stops Summary */}
            {delivery.stops.length > 1 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Warehouse className="w-4 h-4" />
                    Additional Stops ({delivery.stops.length - 1})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table className="text-sm">
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {delivery.stops.slice(1).map((stop, index) => (
                        <TableRow key={stop.id}>
                          <TableCell className="font-mono text-center">{index + 2}</TableCell>
                          <TableCell>{stop.customerName}</TableCell>
                          <TableCell>{stop.address.city}</TableCell>
                          <TableCell className="text-center">
                            {getStopStatusBadge(stop.status)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Notes */}
            {delivery.notes && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{delivery.notes}</p>
                </CardContent>
              </Card>
            )}

            <SimulatedBadge
              feature={["GPS Tracking", "Route Optimization", "Real-time Updates"].join(", ")}
              description="Delivery tracking, GPS simulation, and route visualization are prototype features."
              size="sm"
              inline={false}
            />
          </TabsContent>

          {/* Stops Tab */}
          <TabsContent value="stops" className="flex-1 overflow-y-auto p-4 space-y-4">
            {delivery.stops.length > 0 ? (
              delivery.stops.map((stop, index) => (
                <Card key={stop.id} className="overflow-hidden">
                  <CardHeader className="pb-2 cursor-pointer" onClick={() => toggleStop(stop.id)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-medium">{stop.customerName}</p>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {stop.address.addressLine1}, {stop.address.city}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStopStatusBadge(stop.status)}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => { e.stopPropagation(); toggleStop(stop.id); }}
                          className="h-6 w-6 p-0"
                          aria-label={expandedStops.has(stop.id) ? "Collapse" : "Expand"}
                        >
                          {expandedStops.has(stop.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {expandedStops.has(stop.id) && (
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
                            <p className="flex items-center gap-2">
                              <Mail className="w-4 h-4 text-muted-foreground" />
                              {stop.customerName}@example.com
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
                    </CardContent>
                  )}
                </Card>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Warehouse className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No stops for this delivery</p>
              </div>
            )}
          </TabsContent>

          {/* Tracking Tab */}
          <TabsContent value="tracking" className="flex-1 overflow-y-auto p-4 space-y-4">
            <TrackingMap
              delivery={delivery}
              stops={delivery.stops}
              isActive={delivery.status === "on-delivery" || delivery.isGpsActive}
              height="h-[calc(100%-80px)]"
              showSimulatedBadge={true}
            />
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline" className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="relative">
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
              {[
                { label: "Created", date: delivery.createdAt, icon: <Package className="w-4 h-4" />, color: "text-primary" },
                { label: "Scheduled", date: delivery.scheduledAt, icon: <Calendar className="w-4 h-4" />, color: "text-blue-500" },
                ...(delivery.startedAt ? [{ label: "Started", date: delivery.startedAt, icon: <Truck className="w-4 h-4" />, color: "text-yellow-500" }] : []),
                ...(delivery.completedAt ? [{ label: delivery.status === "delivered" ? "Delivered" : "Completed", date: delivery.completedAt, icon: delivery.status === "delivered" ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />, color: delivery.status === "delivered" ? "text-green-500" : "text-red-500" }] : []),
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

        <DialogFooter className="border-t pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}