"use client";

import * as React from "react";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useOrders, useOrderStoreHydrated, useOrderActions } from "@/lib/store/useOrderStore";
import { useCustomerStoreHydrated } from "@/lib/store/useCustomerStore";
import { useAuthStore, useHydrated as useAuthStoreHydrated } from "@/lib/store/useAuthStore";
import { useDeliveryStore, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  CreditCard,
  Phone,
  MapPin,
  Calendar,
  Map,
  Navigation,
} from "lucide-react";
import { OnlineOrderStatus, OnlineOrder, OnlineOrderItem } from "@/types/entities";
import type { Delivery } from "@/types/entities";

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

function ShopOrdersContent() {
  const searchParams = useSearchParams();
  const highlightOrderNumber = searchParams.get("order");

  const hydrated = useOrderStoreHydrated();
  const customerHydrated = useCustomerStoreHydrated();
  const authHydrated = useAuthStoreHydrated();
  const _deliveryHydrated = useDeliveryStoreHydrated();
  const orders = useOrders();
  const { cancelOrder } = useOrderActions();
  const { currentUser, isAuthenticated } = useAuthStore();
  const _getDelivery = useDeliveryStore.getState().getDelivery;
  const { toast } = useToast();

  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [showReceiptOrderId, setShowReceiptOrderId] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  // Find delivery for an order
  const getDeliveryForOrder = (orderId: string): Delivery | undefined => {
    const deliveries = useDeliveryStore.getState().getDeliveries();
    return deliveries.find((d) => d.orderId === orderId);
  };

  // Get current GPS location for a delivery
  const getCurrentLocation = (delivery: Delivery | undefined): { lat: number; lng: number } | null => {
    if (!delivery) return null;
    if (delivery.currentLocation) return delivery.currentLocation;
    // Fallback: use driver's current location
    const driver = useDeliveryStore.getState().getDriver(delivery.driverId);
    return driver?.currentLocation || null;
  };

  // Check if delivery is actively tracking
  const isDeliveryTracking = (delivery: Delivery | undefined): boolean => {
    if (!delivery) return false;
    return ["assigned", "on-delivery"].includes(delivery.status) && delivery.isGpsActive;
  };

  // Auto-expand order from URL param
  useEffect(() => {
    if (highlightOrderNumber) {
      const order = orders.find((o) => o.orderNumber === highlightOrderNumber);
      if (order) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setExpandedOrderId(order.id);
      }
    }
  }, [highlightOrderNumber, orders]);

  // Filter orders for current customer (guest or authenticated)
  const customerOrders = React.useMemo(() => {
    if (!isAuthenticated || !currentUser) {
      // For guest users, we'd filter by guestToken - but since we don't have that context here,
      // we'll show all orders for demo purposes. In production, this would filter by guestToken.
      return orders;
    }
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, isAuthenticated, currentUser]);

  // Sort by most recent first
  const sortedOrders = React.useMemo(() => {
    return [...customerOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [customerOrders]);

  // Check if order can be cancelled
  const canCancel = (status: OnlineOrderStatus) => {
    return ["pending", "approved", "preparing"].includes(status);
  };

  // Get status progress for timeline
  const getStatusProgress = (status: OnlineOrderStatus) => {
    const index = statusTimeline.indexOf(status);
    return index >= 0 ? index : 0;
  };

  const handleCancelOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Are you sure you want to cancel order ${orderNumber}? This will release the stock reservation.`)) {
      return;
    }

    setCancellingOrderId(orderId);
    const success = cancelOrder(orderId, currentUser?.id || "customer", currentUser?.name || "Customer", "Cancelled by customer");

    if (success) {
      toast({
        title: "Order Cancelled",
        description: `Order ${orderNumber} has been cancelled. Stock reservation has been released.`,
      });
      setExpandedOrderId(null);
    } else {
      toast({
        title: "Cannot Cancel Order",
        description: "This order cannot be cancelled at its current status.",
        variant: "destructive",
      });
    }
    setCancellingOrderId(null);
  };

  const handleDownloadReceipt = (order: OnlineOrder) => {
    // In a real app, this would generate a PDF
    // For now, we'll create a simple receipt content and trigger download
    const receiptContent = generateReceiptText(order);
    const blob = new Blob([receiptContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${order.orderNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Receipt Downloaded",
      description: `Receipt for ${order.orderNumber} has been downloaded.`,
    });
  };

  const generateReceiptText = (order: OnlineOrder) => {
    let text = "========================================\n";
    text += "ROLANDO CONSTRUCTION SUPPLY\n";
    text += "123 Rizal Avenue, Manila, Metro Manila\n";
    text += "Tel: +63 2 8123 4567 | VAT ID: 123-456-789-000\n";
    text += "========================================\n\n";
    text += `RECEIPT - ${order.orderNumber}\n`;
    text += `Date: ${formatDate(order.createdAt)}\n`;
    text += `Status: ${statusConfig[order.status]?.label || order.status}\n\n`;

    text += "CUSTOMER:\n";
    text += `${order.customerName}\n`;
    if (order.customerEmail) text += `${order.customerEmail}\n`;
    if (order.customerPhone) text += `${order.customerPhone}\n`;
    text += "\n";

    text += "DELIVERY ADDRESS:\n";
    if (order.shippingAddress) {
      text += `${order.shippingAddress.recipientName}\n`;
      text += `${order.shippingAddress.phone}\n`;
      text += `${order.shippingAddress.addressLine1}\n`;
      if (order.shippingAddress.addressLine2) text += `${order.shippingAddress.addressLine2}\n`;
      text += `${order.shippingAddress.city}, ${order.shippingAddress.province} ${order.shippingAddress.postalCode}\n`;
    }
    text += "\n";

    text += "----------------------------------------\n";
    text += "ITEMS:\n";
    text += "----------------------------------------\n";
    for (const item of order.items) {
      text += `${item.productName}\n`;
      text += `  ${item.variationName || "Default"} x ${item.quantity} @ ${formatCurrency(item.unitPrice)} = ${formatCurrency(item.lineTotal)}\n`;
    }
    text += "----------------------------------------\n";
    text += `Subtotal: ${formatCurrency(order.subtotal)}\n`;
    if (order.discountAmount > 0) {
      text += `Discount: -${formatCurrency(order.discountAmount)}\n`;
    }
    text += `VAT (12%): ${formatCurrency(order.taxAmount)}\n`;
    text += `Delivery: ${order.deliveryFee > 0 ? formatCurrency(order.deliveryFee) : "Free"}\n`;
    text += "========================================\n";
    text += `TOTAL: ${formatCurrency(order.totalAmount)}\n`;
    text += "========================================\n\n";
    text += `Payment Method: ${order.paymentMethod.toUpperCase()}\n`;
    if (order.paymentReference) text += `Reference: ${order.paymentReference}\n`;
    text += `Payment Status: {order.paymentStatus}\n\n`;
    text += "*** SIMULATED PROTOTYPE RECEIPT ***\n";
    text += "This is a prototype receipt.\n";
    text += "Not BIR-compliant. For demonstration only.\n";
    text += "*** NOT A VALID OFFICIAL RECEIPT ***\n\n";
    text += "Thank you for shopping at RCS!\n";

    return text;
  };

  if (!hydrated || !customerHydrated || !authHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">My Orders</h1>
          <p className="text-muted-foreground mt-1">
            Track and manage your orders
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Customer Order History" inline size="sm" />
        </div>
      </div>

      {sortedOrders.length === 0 ? (
        <div className="text-center py-16">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">No orders yet</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Start shopping to see your orders here
          </p>
          <Button asChild className="mt-4 gap-2">
            <Link href="/shop/products">
              <Package className="w-4 h-4" />
              Browse Products
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedOrders.map((order) => {
            const config = statusConfig[order.status];
            const isExpanded = expandedOrderId === order.id;
            const progress = getStatusProgress(order.status);
            const showReceipt = showReceiptOrderId === order.id;

            return (
              <Card key={order.id} className={cn("overflow-hidden transition-all", isExpanded && "shadow-lg")}>
                {/* Order Summary Row */}
                <CardContent className="p-4 pt-4 pb-2">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 flex-shrink-0"
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        aria-label={isExpanded ? "Collapse" : "Expand"}
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </Button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono text-sm font-medium text-primary">{order.orderNumber}</span>
                          <Badge className={cn("gap-1.5 capitalize", config.color)}>
                            {config.icon}
                            {config.label}
                          </Badge>
                          {order.paymentStatus !== "paid" && order.status !== "cancelled" && (
                            <Badge variant="outline" className="gap-1.5 text-xs">
                              <AlertCircle className="w-3 h-3" />
                              Payment: {order.paymentStatus}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(order.createdAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <CreditCard className="w-3.5 h-3.5" />
                            {order.paymentMethod.toUpperCase()}
                          </span>
                          <span className="font-bold text-lg text-foreground ml-2">
                            {formatCurrency(order.totalAmount)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 lg:ml-auto">
                      {canCancel(order.status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelOrder(order.id, order.orderNumber)}
                          disabled={cancellingOrderId === order.id}
                          className="text-destructive border-destructive hover:bg-destructive/10"
                        >
                          {cancellingOrderId === order.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 mr-1" />
                              Cancel
                            </>
                          )}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => setShowReceiptOrderId(showReceipt ? null : order.id)}>
                        {showReceipt ? <Eye className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        <span className="hidden sm:inline">{showReceipt ? "Hide" : "View"} Receipt</span>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDownloadReceipt(order)}>
                        <Download className="w-4 h-4 mr-1" />
                        <span className="hidden sm:inline">Download</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>

                {/* Expanded Order Details */}
                {isExpanded && (
                  <div className="border-t bg-muted/30 animate-in slide-in-from-top-2 fade-in-0">
                    <CardContent className="p-4 pb-6 space-y-6">
                      {/* Status Timeline */}
                      <div>
                        <h4 className="font-medium mb-4">Order Progress</h4>
                        <div className="relative">
                          <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-border" />
                          <div className="space-y-4">
                            {statusTimeline.map((status, index) => {
                              const isCompleted = index <= progress;
                              const isCurrent = index === progress;
                              const statusConfigItem = statusConfig[status];

                              return (
                                <div key={status} className="relative flex items-start gap-4">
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

                      <Separator />

                      {/* Order Details Grid */}
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {/* Items */}
                        <div className="sm:col-span-2 lg:col-span-2 space-y-3">
                          <h4 className="font-medium">Items ({order.items.length})</h4>
                          <div className="space-y-2">
                            {order.items.map((item: OnlineOrderItem) => (
                              <div key={item.id} className="flex items-center gap-3 p-3 bg-white border border-border rounded-lg">
                                <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                                  <Package className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium line-clamp-1">{item.productName}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {item.variationName || "Default"} • Qty: {item.quantity} • {formatCurrency(item.unitPrice)} each
                                  </p>
                                  {item.deliveredQuantity > 0 && item.deliveredQuantity < item.quantity && (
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
                        </div>

                        {/* Delivery Info */}
                        <div className="space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <Truck className="w-4 h-4" /> Delivery
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="w-4 h-4 flex-shrink-0" />
                              <span>{order.shippingAddress?.recipientName || "N/A"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Phone className="w-4 h-4 flex-shrink-0" />
                              <span>{order.shippingAddress?.phone || "N/A"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="w-4 h-4 flex-shrink-0" />
                              <span className="line-clamp-2">
                                {order.shippingAddress?.addressLine1}
                                {order.shippingAddress?.addressLine2 && `, ${order.shippingAddress.addressLine2}`}
                                {`, ${order.shippingAddress?.city}, ${order.shippingAddress?.province} ${order.shippingAddress?.postalCode}`}
                              </span>
                            </div>
                            {order.deliveryDate && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Calendar className="w-4 h-4 flex-shrink-0" />
                                <span>
                                  {formatDate(order.deliveryDate)}
                                  {order.deliveryTimeSlot && ` • ${order.deliveryTimeSlot}`}
                                </span>
                              </div>
                            )}
                            {order.trackingUrl && (
                              <Button variant="link" size="sm" className="justify-start text-primary hover:text-primary" asChild>
                                <Link href={order.trackingUrl} target="_blank" rel="noopener noreferrer">
                                  <Truck className="w-4 h-4 mr-1" />
                                  Track Delivery
                                </Link>
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Payment Info */}
                        <div className="space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <CreditCard className="w-4 h-4" /> Payment
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Method</span>
                              <span className="font-medium capitalize">{order.paymentMethod}</span>
                            </div>
                            {order.paymentReference && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Reference</span>
                                <span className="font-mono text-xs">{order.paymentReference}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Status</span>
                              <Badge variant={order.paymentStatus === "paid" ? "success" : order.paymentStatus === "partial" ? "warning" : order.paymentStatus === "failed" ? "destructive" : "outline"}>
                                {order.paymentStatus}
                              </Badge>
                            </div>
                            <Separator />
                            <div className="flex justify-between text-lg font-bold">
                              <span>Total</span>
                              <span>{formatCurrency(order.totalAmount)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Notes field not in OnlineOrder type, using deliveryInstructions from address or rejection/cancellation reason */}

                      {/* Delivery Tracking Map */}
                      {(order.status === "assigned" || order.status === "on-delivery" || order.status === "ready") && (
                        <div className="border-t pt-6 animate-in slide-in-from-top-2 fade-in-0">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium flex items-center gap-2">
                              <Map className="w-4 h-4" /> Delivery Tracking
                            </h4>
                            <SimulatedBadge feature="GPS Tracking" inline size="sm" />
                          </div>
                          {(() => {
                            const delivery = getDeliveryForOrder(order.id);
                            if (!delivery) {
                              return (
                                <div className="text-center py-8 text-muted-foreground">
                                  <Truck className="w-10 h-10 mx-auto mb-2 opacity-50" />
                                  <p>No delivery assigned yet</p>
                                </div>
                              );
                            }
                            const _currentLocation = getCurrentLocation(delivery);
                            const isTracking = isDeliveryTracking(delivery);
                            const stopsWithCoords = delivery.stops.filter(
                              (s) => s.latitude !== undefined && s.longitude !== undefined
                            );
                            if (stopsWithCoords.length === 0) {
                              return (
                                <div className="text-center py-8 text-muted-foreground">
                                  <MapPin className="w-10 h-10 mx-auto mb-2 opacity-50" />
                                  <p>No location data available for this delivery</p>
                                </div>
                              );
                            }
                            return (
                              <div className="space-y-3">
                                <MiniTrackingMapClient
                                  stops={stopsWithCoords}
                                  height="h-48"
                                />
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5" />
                                    {stopsWithCoords.length} stop{stopsWithCoords.length !== 1 ? "s" : ""}
                                  </span>
                                  {isTracking && (
                                    <span className="flex items-center gap-1 text-primary">
                                      <Navigation className="w-3.5 h-3.5 animate-ping" />
                                      Live tracking active
                                    </span>
                                  )}
                                  {order.trackingUrl && (
                                    <Button variant="link" size="sm" className="justify-start" asChild>
                                      <Link href={order.trackingUrl} target="_blank" rel="noopener noreferrer">
                                        <Navigation className="w-4 h-4 mr-1" />
                                        View Full Tracking
                                      </Link>
                                    </Button>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      {/* Receipt Preview */}
                      {showReceipt && (
                        <div className="border-t pt-6 animate-in slide-in-from-top-2 fade-in-0">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium flex items-center gap-2">
                              <FileText className="w-4 h-4" /> Receipt Preview
                            </h4>
                            <div className="flex items-center gap-2">
                              <SimulatedBadge feature="Receipt Generation" inline size="sm" />
                              <Button variant="outline" size="sm" onClick={() => handleDownloadReceipt(order)}>
                                <Download className="w-4 h-4 mr-1" />
                                Download
                              </Button>
                            </div>
                          </div>
                          <div className="bg-white border border-border rounded-lg p-6 font-mono text-sm max-h-96 overflow-auto" style={{ fontFamily: "ui-monospace, SFMono-Regular, monospace" }}>
                            <pre className="whitespace-pre-wrap">{generateReceiptText(order)}</pre>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Wrapper component with Suspense for useSearchParams
export default function ShopOrders() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ShopOrdersContent />
    </Suspense>
  );
}