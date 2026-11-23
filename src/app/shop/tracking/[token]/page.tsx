"use client";

import * as React from "react";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { useOrderStoreHydrated, useOrderByGuestToken } from "@/lib/store/useOrderStore";
import { useDeliveryStore, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { MiniTrackingMapClient } from "@/components/maps/MiniTrackingMapClient";
import {
  Package,
  Truck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  MapPin,
  Calendar,
  Map,
  Home,
  Shield,
  HelpCircle,
  CreditCard,
} from "lucide-react";
import type { OnlineOrderStatus, OnlineOrder, OnlineOrderItem, DeliveryStop } from "@/types/entities";

const statusConfig: Record<OnlineOrderStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: "Pending Approval", color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: <Clock className="w-3 h-3" /> },
  approved: { label: "Approved", color: "bg-blue-100 text-blue-800 border-blue-200", icon: <CheckCircle className="w-3 h-3" /> },
  preparing: { label: "Preparing", color: "bg-purple-100 text-purple-800 border-purple-200", icon: <Package className="w-3 h-3" /> },
  ready: { label: "Ready for Delivery", color: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: <Truck className="w-3 h-3" /> },
  assigned: { label: "Assigned", color: "bg-cyan-100 text-cyan-800 border-cyan-200", icon: <Truck className="w-3 h-3" /> },
  "on-delivery": { label: "Out for Delivery", color: "bg-orange-100 text-orange-800 border-orange-200", icon: <Truck className="w-3 h-3" /> },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800 border-green-200", icon: <CheckCircle className="w-3 h-3" /> },
  completed: { label: "Completed", color: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: <CheckCircle className="w-3 h-3" /> },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800 border-red-200", icon: <XCircle className="w-3 h-3" /> },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800 border-red-200", icon: <XCircle className="w-3 h-3" /> },
  expired: { label: "Expired", color: "bg-gray-100 text-gray-800 border-gray-200", icon: <Clock className="w-3 h-3" /> },
};

const statusTimeline: OnlineOrderStatus[] = ["pending", "approved", "preparing", "ready", "assigned", "on-delivery", "delivered", "completed"];

function ShopGuestTrackingContent() {
  const params = useParams();
  const token = params.token as string;

  const hydrated = useOrderStoreHydrated();
  const deliveryHydrated = useDeliveryStoreHydrated();
  // Find order by guestToken (for guest tracking links)
  const order = useOrderByGuestToken(token);
  const { getDeliveries } = useDeliveryStore();
  const { toast: _toast } = useToast();

  // Demo token handling - create mock order for known demo tokens
  const isDemoToken = ["TRK-DEMO001", "TRK-DEMO002", "GUEST-ABC123"].includes(token);
  // Use a fixed timestamp for demo orders to avoid React purity violations
  const demoOrderCreatedAt = React.useMemo(
    () => new Date("2024-01-15T10:00:00.000Z").toISOString(),
    []
  );
  const demoOrder = React.useMemo((): OnlineOrder | null => {
    if (!isDemoToken) return null;
    // Return mock order data for demo tokens
    const now = new Date().toISOString();
    return {
      id: `demo-${token}`,
      createdAt: demoOrderCreatedAt,
      updatedAt: now,
      orderNumber: `ORD-${token}`,
      customerId: "guest",
      customerName: "Guest Customer",
      customerEmail: "guest@example.com",
      customerPhone: "+63 917 000 0000",
      guestToken: token,
      trackingUrl: `/shop/tracking/${token}`,
      status: "on-delivery",
      items: [
        { id: "1", productId: "1", productName: "Portland Cement 40kg", quantity: 10, unitPrice: 280, lineTotal: 2800, reservedQuantity: 10, deliveredQuantity: 0, sku: "CEM-40" },
        { id: "2", productId: "2", productName: "Deformed Bar 10mm", quantity: 20, unitPrice: 180, lineTotal: 3600, reservedQuantity: 20, deliveredQuantity: 0, sku: "REB-10" },
      ] as OnlineOrderItem[],
      shippingAddress: {
        id: "demo-addr-1",
        label: "Home",
        isDefault: true,
        recipientName: "Guest Customer",
        phone: "+63 917 000 0000",
        addressLine1: "123 Sample Street",
        addressLine2: "",
        city: "Manila",
        province: "Metro Manila",
        postalCode: "1000",
      },
      deliveryDate: new Date().toISOString().split("T")[0],
      deliveryTimeSlot: "morning",
      driverName: "Juan Reyes",
      driverPhone: "+63 919 345 6789",
      truckPlateNumber: "ABC-1234",
      subtotal: 6400,
      discountAmount: 0,
      discountValue: 0,
      taxAmount: 768,
      deliveryFee: 250,
      totalAmount: 7418,
      paymentMethod: "cod",
      paymentStatus: "pending",
      paymentReference: "DEMO-REF-001",
    };
  }, [isDemoToken, token, demoOrderCreatedAt]);

  // Use demo order if token is demo and no real order found
  const displayOrder = order || demoOrder;

  // Find delivery for this order (by orderId)
  const delivery = React.useMemo(() => {
    if (!displayOrder) return undefined;
    const deliveries = getDeliveries();
    return deliveries.find((d) => d.orderId === displayOrder.id);
  }, [displayOrder, getDeliveries]);

  // Filter stops with coordinates
  const stopsWithCoords = React.useMemo(() => {
    if (!delivery) return [] as DeliveryStop[];
    return delivery.stops.filter((s) => s.latitude !== undefined && s.longitude !== undefined);
  }, [delivery]);

  // Check if delivery is actively tracking
  const isTracking = delivery?.isGpsActive && ["assigned", "on-delivery"].includes(delivery.status || "");

  if (!hydrated || !deliveryHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!displayOrder) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Order Not Found</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          The tracking link you used doesn&apos;t match any order. Please check the link or contact support.
        </p>
        <Button asChild>
          <a href="/shop">Return to Home</a>
        </Button>
        <SimulatedBadge feature="Guest Tracking" inline size="sm" className="mt-6" />
      </div>
    );
  }

  const config = statusConfig[displayOrder.status];
  const progress = statusTimeline.indexOf(displayOrder.status);
  const isDelivered = ["delivered", "completed"].includes(displayOrder.status);
  const isActive = ["approved", "preparing", "ready", "assigned", "on-delivery"].includes(displayOrder.status);

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Track Order</h1>
          <p className="text-muted-foreground mt-1">
            Order {displayOrder.orderNumber}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="GPS Tracking" inline size="sm" />
        </div>
      </div>

      {/* Order Status Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className={cn("w-16 h-16 rounded-full flex items-center justify-center", config.color.replace("bg-", "bg-").replace("text-", "text-").replace("border-", "border-"))}>
                {config.icon}
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-sm font-medium text-primary">{displayOrder.orderNumber}</span>
                  <Badge className={cn("gap-1.5 capitalize text-base", config.color)}>
                    {config.icon}
                    {config.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Placed {formatDate(displayOrder.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" />
                    {displayOrder.paymentMethod.toUpperCase()}
                  </span>
                  <span className="font-bold text-lg text-foreground ml-2">
                    {formatCurrency(displayOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-border lg:left-[2.5rem]" />
              <div className="space-y-4">
                {statusTimeline.map((status, index) => {
                  const isCompleted = index <= progress;
                  const isCurrent = index === progress;
                  const statusConfigItem = statusConfig[status];

                  return (
                    <div key={status} className="relative flex items-start gap-4 lg:pl-14">
                      <div className={cn("flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center z-10 transition-all", isCompleted ? "bg-primary border-primary text-primary-foreground" : isCurrent ? "bg-primary border-primary bg-white ring-4 ring-primary/20" : "bg-white border-border")}>
                        {isCompleted ? <CheckCircle className="w-3.5 h-3.5" /> : statusConfigItem.icon}
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <div className={cn("font-medium text-sm", isCompleted || isCurrent ? "text-foreground" : "text-muted-foreground")}>
                          {statusConfigItem.label}
                        </div>
                        {isCurrent && (
                          <div className="text-xs text-primary mt-0.5 animate-pulse">Current Status</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delivery Tracking Map - Always show for active deliveries */}
      {delivery && stopsWithCoords.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Map className="w-5 h-5" />
              Delivery Route
            </CardTitle>
            <SimulatedBadge feature="Route Visualization" inline size="sm" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-800">
                    <p className="font-medium mb-1">Simulated Tracking</p>
                    <p>This map shows a simulated delivery route for demonstration purposes. The route, positions, and ETAs are not real GPS data. Actual tracking would require integration with a mapping service and real GPS hardware.</p>
                  </div>
                </div>
              </div>

              <MiniTrackingMapClient
                stops={stopsWithCoords}
                height="h-64"
              />

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {stopsWithCoords.map((stop, index) => {
                  const isCompleted = stop.status === "delivered";
                  const isCurrent = stop.status === "arrived";
                  const isDestination = index === stopsWithCoords.length - 1;

                  return (
                    <div key={stop.id} className={cn("flex items-start gap-4 p-3 rounded-lg transition-all", isCurrent ? "bg-primary/5 border border-primary" : "bg-muted/30")}>
                      <div className={cn("flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all", isCompleted ? "bg-green-500 border-green-500 text-white" : isCurrent ? "bg-primary border-primary text-primary-foreground ring-4 ring-primary/20 animate-pulse" : "bg-white border-border")}>
                        {isCompleted ? <CheckCircle className="w-5 h-5" /> : isDestination ? <Home className="w-5 h-5" /> : <Package className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={cn("font-medium", isCurrent ? "text-primary" : "")}>{stop.customerName}</span>
                          {isCurrent && <Badge variant="secondary" className="text-xs animate-pulse">Current Stop</Badge>}
                          {isCompleted && <Badge variant="success" className="text-xs">Delivered</Badge>}
                          {isDestination && !isCompleted && !isCurrent && <Badge variant="outline" className="text-xs">Destination</Badge>}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {stop.address.addressLine1}, {stop.address.city}
                          </span>
                          {stop.estimatedArrival && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Est. {formatDate(stop.estimatedArrival, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                            </span>
                          )}
                        </div>
                        {isCurrent && (
                          <div className="mt-2 flex items-center gap-2 text-primary text-sm">
                            <Truck className="w-4 h-4" />
                            <span>Driver is at this location (simulated)</span>
                          </div>
                        )}
                        {isCompleted && stop.proofOfDelivery && (
                          <div className="mt-2 flex items-center gap-2 text-green-600 text-sm">
                            <CheckCircle className="w-4 h-4" />
                            <span>Proof of delivery captured</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isTracking && delivery && (
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Truck className="w-6 h-6 text-primary" />
                    <div>
                      <p className="font-medium">Live Tracking Active</p>
                      <p className="text-sm text-muted-foreground">
                        Simulated GPS updates every 15 seconds. Driver: {delivery.driverName || "Unknown"}
                        {delivery.lastGpsUpdate && ` • Last update: ${formatDate(delivery.lastGpsUpdate, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Order Details */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5" /> Order Items ({displayOrder.items.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {displayOrder.items.map((item: OnlineOrderItem) => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                    <Package className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium line-clamp-1">{item.productName}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.variationName || "Default"} • Qty: {item.quantity} • {formatCurrency(item.unitPrice)} each
                    </p>
                    {item.deliveredQuantity > 0 && (
                      <p className="text-xs text-blue-600 mt-0.5">
                        Delivered: {item.deliveredQuantity} of {item.quantity}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-foreground whitespace-nowrap">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(displayOrder.subtotal)}</span>
              </div>
              {displayOrder.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-{formatCurrency(displayOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT (12%)</span>
                <span>{formatCurrency(displayOrder.taxAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span>{displayOrder.deliveryFee > 0 ? formatCurrency(displayOrder.deliveryFee) : "Free"}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>{formatCurrency(displayOrder.totalAmount)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Delivery & Payment Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Truck className="w-5 h-5" /> Delivery Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Recipient</label>
                <p className="font-medium">{displayOrder.shippingAddress?.recipientName || "N/A"}</p>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone</label>
                <p className="font-medium">{displayOrder.shippingAddress?.phone || "N/A"}</p>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Address</label>
                <p className="text-sm text-muted-foreground">
                  {displayOrder.shippingAddress?.addressLine1}
                  {displayOrder.shippingAddress?.addressLine2 && `, ${displayOrder.shippingAddress.addressLine2}`}
                  {`, ${displayOrder.shippingAddress?.city}, ${displayOrder.shippingAddress?.province} ${displayOrder.shippingAddress?.postalCode}`}
                </p>
              </div>
              {displayOrder.deliveryDate && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Scheduled</label>
                  <p className="font-medium">
                    {formatDate(displayOrder.deliveryDate)}
                    {displayOrder.deliveryTimeSlot && ` • ${displayOrder.deliveryTimeSlot}`}
                  </p>
                </div>
              )}
              {delivery && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Driver</label>
                  <p className="font-medium">{delivery.driverName || "Not assigned"}</p>
                </div>
              )}
              {delivery && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Vehicle</label>
                  <p className="font-medium">{delivery.truckPlateNumber || "Not assigned"}</p>
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Payment Method</label>
                <p className="font-medium capitalize">{displayOrder.paymentMethod}</p>
              </div>
              {displayOrder.paymentReference && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Reference</label>
                  <p className="font-mono text-sm">{displayOrder.paymentReference}</p>
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Payment Status</label>
                <Badge variant={displayOrder.paymentStatus === "paid" ? "success" : displayOrder.paymentStatus === "partial" ? "warning" : displayOrder.paymentStatus === "failed" ? "destructive" : "outline"}>
                  {displayOrder.paymentStatus}
                </Badge>
              </div>
            </div>

            {/* Notes field not in OnlineOrder type, using deliveryInstructions from address or rejection/cancellation reason */}

            {isActive && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-blue-600" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">Delivery in Progress</p>
                    <p>Your order is being prepared for delivery. You&apos;ll receive updates as the status changes.</p>
                  </div>
                </div>
              </div>
            )}

            {isDelivered && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div className="text-sm text-green-800">
                    <p className="font-medium">Order Delivered</p>
                    <p>Your order has been successfully delivered. Thank you for shopping with RCS!</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Help */}
      <Card className="border-border/50">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 text-center">
            <HelpCircle className="w-6 h-6 text-muted-foreground" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium">Need Help?</p>
              <p>Contact us at <a href="tel:+63281234567" className="text-primary hover:underline">+63 2 8123 4567</a> or <a href="mailto:info@rcs.com.ph" className="text-primary hover:underline">info@rcs.com.ph</a></p>
              <p className="mt-2">Reference Order: <span className="font-mono">{displayOrder.orderNumber}</span></p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Wrapper component with Suspense for useParams
export default function ShopGuestTracking() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ShopGuestTrackingContent />
    </Suspense>
  );
}