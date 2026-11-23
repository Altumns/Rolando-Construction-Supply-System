"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useHydrated, useIsAuthenticated, useCurrentUser } from "@/lib/store/useAuthStore";
import { useCustomerStore, useCustomerStoreHydrated } from "@/lib/store/useCustomerStore";
import { useOrderStore, useOrderStoreHydrated } from "@/lib/store/useOrderStore";
import { useDeliveryStore, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import type { OnlineOrder, OnlineOrderItem } from "@/types/entities";
import {
  MapPin,
  Search,
  Truck,
  Package,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  User,
  Eye,
  RotateCcw,
  Home,
  Info,
} from "lucide-react";

type StatusIcon = React.ComponentType<{ className?: string }>;

const DELIVERY_STATUSES: readonly {
  value: string;
  label: string;
  icon: StatusIcon;
  color: string;
}[] = [
  { value: "pending", label: "Pending", icon: Clock, color: "bg-muted text-muted-foreground" },
  { value: "approved", label: "Approved", icon: CheckCircle, color: "bg-blue-100 text-blue-700" },
  { value: "preparing", label: "Preparing", icon: Package, color: "bg-amber-100 text-amber-700" },
  { value: "ready", label: "Ready for Delivery", icon: Truck, color: "bg-purple-100 text-purple-700" },
  { value: "on-delivery", label: "On Delivery", icon: Truck, color: "bg-primary/10 text-primary" },
  { value: "delivered", label: "Delivered", icon: CheckCircle, color: "bg-green-100 text-green-700" },
  { value: "completed", label: "Completed", icon: CheckCircle, color: "bg-green-100 text-green-700" },
  { value: "cancelled", label: "Cancelled", icon: AlertCircle, color: "bg-destructive/10 text-destructive" },
] as const;

const STATUS_ORDER = ["pending", "approved", "preparing", "ready", "on-delivery", "delivered", "completed"];

export default function ShopTracking() {
  const hydrated = useHydrated();
  const customerHydrated = useCustomerStoreHydrated();
  const orderHydrated = useOrderStoreHydrated();
  const deliveryHydrated = useDeliveryStoreHydrated();
  const isAuthenticated = useIsAuthenticated();
  const currentUser = useCurrentUser();
  const { getOrders } = useOrderStore();
  const { getDelivery } = useDeliveryStore();
  const { toast: _toast } = useToast();

  const [trackingInput, setTrackingInput] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    orders: OnlineOrder[];
    guestOrder: OnlineOrder | null;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<string>("my-orders");

  // Get customer orders
  const customer = useCustomerStore.getState().findByEmail(currentUser?.email || "");
  const myOrders = useMemo(() => {
    if (!customer) return [];
    return getOrders({ customerId: customer.id }).filter(
      (o) => o.status !== "pending" || o.guestToken // Show all non-draft orders
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [customer, getOrders]);

  const handleGuestTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;

    setIsSearching(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check if it's a guest token format
      const isGuestToken = trackingInput.startsWith("TRK-") || trackingInput.startsWith("GUEST-");

      if (isGuestToken) {
        // Simulate finding guest order
        const guestOrders = getOrders({}).filter((o) => o.guestToken === trackingInput || o.trackingUrl?.includes(trackingInput));
        if (guestOrders.length > 0) {
          setSearchResults({ orders: [], guestOrder: guestOrders[0] });
        } else {
          // Create mock guest order for demo
          const now = new Date().toISOString();
          const mockOrder: OnlineOrder = {
            id: "guest-" + trackingInput,
            createdAt: now,
            updatedAt: now,
            orderNumber: "ORD-" + trackingInput,
            customerId: "guest",
            customerName: "Guest Customer",
            customerEmail: "guest@example.com",
            customerPhone: "+63 917 000 0000",
            guestToken: trackingInput,
            trackingUrl: `/shop/tracking/${trackingInput}`,
            status: "on-delivery",
            items: [
              { id: "1", productId: "1", productName: "Portland Cement 40kg", quantity: 10, unitPrice: 280, lineTotal: 2800, reservedQuantity: 10, deliveredQuantity: 0, sku: "CEM-40" },
              { id: "2", productId: "2", productName: "Deformed Bar 10mm", quantity: 20, unitPrice: 180, lineTotal: 3600, reservedQuantity: 20, deliveredQuantity: 0, sku: "REB-10" },
            ],
            subtotal: 6400,
            discountAmount: 0,
            discountValue: 0,
            taxAmount: 768,
            deliveryFee: 250,
            totalAmount: 7418,
            paymentMethod: "cod",
            paymentStatus: "pending",
            shippingAddress: {
              id: "guest-addr-1",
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
            statusHistory: [
              { status: "pending", timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), note: "Order placed" },
              { status: "approved", timestamp: new Date(Date.now() - 86400000).toISOString(), note: "Order approved by owner" },
              { status: "preparing", timestamp: new Date(Date.now() - 3600000 * 4).toISOString(), note: "Items being prepared" },
              { status: "ready", timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), note: "Ready for pickup" },
              { status: "on-delivery", timestamp: new Date(Date.now() - 3600000).toISOString(), note: "Out for delivery" },
            ],
          };
          setSearchResults({ orders: [], guestOrder: mockOrder });
        }
      } else {
        // Search by order number
        const orders = getOrders({}).filter((o) =>
          o.orderNumber.toLowerCase().includes(trackingInput.toLowerCase())
        );
        setSearchResults({ orders, guestOrder: null });
      }
    } catch {
      _toast({
        title: "Search Failed",
        description: "Failed to search for order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const getStatusInfo = (status: string) => {
    return DELIVERY_STATUSES.find((s) => s.value === status) || DELIVERY_STATUSES[0];
  };

  const getCurrentStatusIndex = (status: string) => {
    return STATUS_ORDER.indexOf(status);
  };

  const formatDateShort = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), "MMM d, yyyy");
    } catch {
      return dateStr;
    }
  };

  if (!hydrated || !customerHydrated || !orderHydrated || !deliveryHydrated) {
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
          <h1 className="text-2xl lg:text-3xl font-bold flex items-center gap-2">
            <MapPin className="w-6 h-6" />
            Track Order
          </h1>
          <p className="text-muted-foreground mt-1">Track your deliveries in real-time</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Order Tracking" inline size="sm" />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="my-orders">
            <Package className="w-4 h-4 mr-2" />
            My Orders
            {isAuthenticated && myOrders.length > 0 && (
              <Badge variant="secondary" className="ml-2">{myOrders.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="guest-tracking">
            <User className="w-4 h-4 mr-2" />
            Guest Tracking
          </TabsTrigger>
        </TabsList>

        {/* My Orders Tab */}
        <TabsContent value="my-orders" className="space-y-6">
          {isAuthenticated ? (
            myOrders.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-6">
                    <Package className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No Orders Yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    You haven&apos;t placed any orders yet. Start shopping to see your orders here.
                  </p>
                  <Button asChild size="lg" className="gap-2">
                    <Link href="/shop/products">
                      <Package className="w-4 h-4" />
                      Start Shopping
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {myOrders.map((order) => {
                  const statusInfo = getStatusInfo(order.status);
                  const StatusIcon = statusInfo.icon;
                  const currentStatusIndex = getCurrentStatusIndex(order.status);
                  const isActive = order.status === "on-delivery";

                  return (
                    <Card key={order.id} className={cn("overflow-hidden", isActive && "border-primary/50 shadow-sm")}>
                      {isActive && (
                        <div className="h-1 bg-primary" />
                      )}
                      <CardContent className="pt-6">
                        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                          {/* Status Timeline */}
                          <div className="flex flex-col items-center lg:items-start lg:w-48 flex-shrink-0">
                            {STATUS_ORDER.map((status, index) => {
                              const statusInfo = getStatusInfo(status);
                              const StatusIcon = statusInfo.icon;
                              const isCompleted = index < currentStatusIndex;
                              const isCurrent = index === currentStatusIndex;
                              const _isFuture = index > currentStatusIndex;

                              return (
                                <div key={status} className="flex items-center gap-3 w-full">
                                  <div className="relative flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0"
                                    style={{
                                      backgroundColor: isCompleted || isCurrent
                                        ? "hsl(var(--primary))"
                                        : "hsl(var(--muted))",
                                      color: isCompleted || isCurrent
                                        ? "hsl(var(--primary-foreground))"
                                        : "hsl(var(--muted-foreground))",
                                    }}
                                  >
                                    {isCompleted ? (
                                      <CheckCircle className="w-5 h-5" />
                                    ) : (
                                      <StatusIcon className="w-5 h-5" />
                                    )}
                                  </div>
                                  <div className="flex-1 text-left">
                                    <p className={cn(
                                      "text-xs font-medium",
                                      isCurrent ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
                                    )}>
                                      {statusInfo.label}
                                    </p>
                                    {isCurrent && order.status !== "delivered" && order.status !== "completed" && order.status !== "cancelled" && (
                                      <p className="text-xs text-muted-foreground">Current</p>
                                    )}
                                  </div>
                                  {index < STATUS_ORDER.length - 1 && (
                                    <div className="absolute left-5 top-10 bottom-0 w-0.5"
                                      style={{ backgroundColor: index < currentStatusIndex ? "hsl(var(--primary))" : "hsl(var(--muted))" }}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Order Details */}
                          <div className="flex-1 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm text-muted-foreground">{order.orderNumber}</span>
                                  <Badge className={cn("capitalize", statusInfo.color)}>
                                    <StatusIcon className="w-3 h-3 mr-1" />
                                    {statusInfo.label}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Placed on {formatDateShort(order.createdAt)} • {order.items.length} item{order.items.length !== 1 ? "s" : ""} • {order.paymentMethod?.toUpperCase() || "COD"}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" asChild>
                                  <Link href={`/shop/account/orders?order=${order.orderNumber}`}>
                                    <Eye className="w-4 h-4 mr-1" />
                                    View Details
                                  </Link>
                                </Button>
                                {order.guestToken && (
                                  <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/shop/tracking/${order.guestToken}`)}>
                                    <RotateCcw className="w-4 h-4 mr-1" />
                                    Share Tracking
                                  </Button>
                                )}
                              </div>
                            </div>

                            {/* Delivery Info for active deliveries */}
                            {(order.status === "on-delivery" || order.status === "ready" || order.status === "delivered") && (
                              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 p-4 bg-muted/50 rounded-lg">
                                <div>
                                  <p className="text-xs text-muted-foreground">Delivery Date</p>
                                  <p className="font-medium">{order.deliveryDate ? formatDateShort(order.deliveryDate) : "Not scheduled"}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Time Slot</p>
                                  <p className="font-medium capitalize">{order.deliveryTimeSlot || "Anytime"}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Driver</p>
                                  <p className="font-medium">
                                    {order.deliveryId ? (getDelivery(order.deliveryId)?.driverName || "Not assigned") : "Not assigned"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Status</p>
                                  <p className="font-medium text-primary">{order.status === "on-delivery" ? "On the way" : order.status === "delivered" ? "Delivered" : "Preparing"}</p>
                                </div>
                              </div>
                            )}

                            {/* Items Preview */}
                            <div className="flex items-center gap-2 flex-wrap">
                              {order.items.slice(0, 3).map((item: OnlineOrderItem, idx: number) => (
                                <Badge key={idx} variant="outline" className="gap-1">
                                  {item.productName} × {item.quantity}
                                </Badge>
                              ))}
                              {order.items.length > 3 && (
                                <Badge variant="outline">+{order.items.length - 3} more</Badge>
                              )}
                            </div>

                            {/* Tracking link for guest sharing */}
                            {order.guestToken && (
                              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-600" />
                                    <span className="text-sm font-medium text-green-800">Guest Tracking Link Available</span>
                                  </div>
                                  <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/shop/tracking/${order.guestToken}`)}>
                                    <RotateCcw className="w-4 h-4 mr-1" />
                                    Copy Link
                                  </Button>
                                </div>
                                <p className="text-xs text-green-700 mt-1">
                                  Share this link with anyone to track without login: <code className="bg-green-100 px-1 rounded">{window.location.origin}/shop/tracking/{order.guestToken}</code>
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-6">
                  <User className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium mb-2">Sign In to View Your Orders</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  Sign in to see your order history and track deliveries.
                </p>
                <Button asChild size="lg" className="gap-2">
                  <Link href="/shop/account/login?callbackUrl=/shop/tracking">
                    <User className="w-4 h-4" />
                    Sign In
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Guest Tracking Tab */}
        <TabsContent value="guest-tracking" className="space-y-6">
          {/* Search Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Track by Order Number or Tracking Link</CardTitle>
              <CardDescription>Enter your order number (e.g., ORD-2024-001) or guest tracking token</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGuestTrack} className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="tracking-input"
                      value={trackingInput}
                      onChange={(e) => setTrackingInput(e.target.value)}
                      placeholder="ORD-2024-001 or TRK-ABC123"
                      className="pl-10"
                      disabled={isSearching}
                    />
                  </div>
                  <Button type="submit" disabled={isSearching || !trackingInput.trim()} className="gap-2 w-full sm:w-auto">
                    {isSearching ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Tracking...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        Track
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Find your tracking number in your order confirmation email/SMS, or use the guest tracking link shared with you.
                </p>
              </form>
            </CardContent>
          </Card>

          {/* Search Results */}
          {searchResults && (
            <div className="space-y-6">
              {/* Guest Order Result */}
              {searchResults.guestOrder && (
                <Card className="border-primary/50 shadow-sm">
                  <CardContent className="pt-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Truck className="w-8 h-8 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm text-muted-foreground">{searchResults.guestOrder.orderNumber}</span>
                          <Badge className={cn("capitalize", getStatusInfo(searchResults.guestOrder.status).color)}>
                            {React.createElement(getStatusInfo(searchResults.guestOrder.status).icon, { className: "w-3 h-3 mr-1" })}
                            {getStatusInfo(searchResults.guestOrder.status).label}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Guest order • {searchResults.guestOrder.items.length} item{searchResults.guestOrder.items.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <Button size="lg" asChild className="gap-2">
                        <Link href={`/shop/tracking/${searchResults.guestOrder.guestToken}`}>
                          <ArrowRight className="w-4 h-4" />
                          View Full Tracking
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Regular Orders Result */}
              {searchResults.orders.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium mb-4">Found {searchResults.orders.length} Order(s)</h3>
                  <div className="space-y-3">
                    {searchResults.orders.map((order) => (
                      <Card key={order.id}>
                        <CardContent className="pt-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center">
                                <Package className="w-5 h-5 text-muted-foreground" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{order.orderNumber}</span>
                                  <Badge className={cn("capitalize", getStatusInfo(order.status).color)}>
                                    {React.createElement(getStatusInfo(order.status).icon, { className: "w-3 h-3 mr-1" })}
                                    {getStatusInfo(order.status).label}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {formatDateShort(order.createdAt)} • ₱{order.totalAmount?.toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={order.guestToken ? `/shop/tracking/${order.guestToken}` : `/shop/account/orders?order=${order.orderNumber}`}>
                                <ArrowRight className="w-4 h-4 mr-1" />
                                Track
                              </Link>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* No Results */}
              {searchResults.guestOrder === null && searchResults.orders.length === 0 && !isSearching && (
                <Card className="border-destructive/50">
                  <CardContent className="py-8 text-center">
                    <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Order Found</h3>
                    <p className="text-muted-foreground mb-4">
                      We couldn&apos;t find an order matching &quot;{trackingInput}&quot;. Please check the number and try again.
                    </p>
                    <Button variant="outline" onClick={() => { setTrackingInput(""); setSearchResults(null); }}>
                      Try Another Search
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* How it Works */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Info className="w-5 h-5" />
                How Guest Tracking Works
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="p-4 bg-muted/50 rounded-lg text-center">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <Search className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-1">Enter Tracking Info</h4>
                  <p className="text-sm text-muted-foreground">Use your order number or the guest tracking token from your confirmation</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg text-center">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <Eye className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-1">View Real-Time Status</h4>
                  <p className="text-sm text-muted-foreground">See delivery progress, driver location (simulated), and estimated arrival</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg text-center">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <Home className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-medium mb-1">No Login Required</h4>
                  <p className="text-sm text-muted-foreground">Track as a guest - no account needed, just the tracking link</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Demo Tracking Links */}
          <Card className="border-amber-200 bg-amber-50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600" />
                Demo Tracking Links
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-amber-800 mb-3">Try these demo tracking tokens to see the tracking page in action:</p>
              <div className="flex flex-wrap gap-2">
                {["TRK-DEMO001", "TRK-DEMO002", "GUEST-ABC123", "ORD-2024-046"].map((token) => (
                  <Button
                    key={token}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTrackingInput(token);
                      handleGuestTrack(new Event("submit") as unknown as React.FormEvent);
                    }}
                    className="gap-1"
                  >
                    <MapPin className="w-3 h-3" />
                    {token}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-amber-700 mt-2">These are simulated demo tokens for testing the tracking interface.</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { useMemo } from "react";