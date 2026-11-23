"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Button } from "@/components/ui/button";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Package,
  Truck,
  Users,
  AlertTriangle,
  ShoppingCart,
  CreditCard,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useProducts, useProductStoreHydrated } from "@/lib/store/useProductStore";
import { useStockMovements, useLowStockAlerts, useInventoryStoreHydrated } from "@/lib/store/useInventoryStore";
import { useDeliveries, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { formatCurrency } from "@/lib/utils";
import { formatDistanceToNow, parseISO } from "date-fns";
import type { DeliveryStatus } from "@/types/entities";
import { Suspense } from "react";

function DashboardContent() {
  const productHydrated = useProductStoreHydrated();
  const inventoryHydrated = useInventoryStoreHydrated();
  const deliveryHydrated = useDeliveryStoreHydrated();

  // Compute hydrated state directly - no need for useEffect
  const isHydrated = productHydrated && inventoryHydrated && deliveryHydrated;

  // Calculate date 30 days ago for filtering
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Get real data from stores - hooks must be called unconditionally
  const products = useProducts();
  const movements = useStockMovements({ startDate: thirtyDaysAgo.toISOString() }); // Last 30 days
  const lowStockAlerts = useLowStockAlerts({ acknowledged: false });
  const allDeliveries = useDeliveries({});

  if (!isHydrated) {
    return null; // Will be handled by Suspense fallback
  }

  // Calculate today's date for filtering (inside component to avoid static generation issues)
  const today = new Date().toISOString().split("T")[0];
  const todayMovements = movements.filter(m => m.createdAt.startsWith(today) && m.type === "out");
  const todaysSales = todayMovements.reduce((sum, m) => {
    const product = products.find(p => p.id === m.productId);
    const variation = product?.variations.find(v => v.id === m.variationId) || product?.variations.find(v => v.isDefault);
    return sum + (Math.abs(m.quantity) * (variation?.price || 0));
  }, 0);

  // Calculate monthly revenue
  const monthlyMovements = movements.filter(m => m.type === "out");
  const monthlyRevenue = monthlyMovements.reduce((sum, m) => {
    const product = products.find(p => p.id === m.productId);
    const variation = product?.variations.find(v => v.id === m.variationId) || product?.variations.find(v => v.isDefault);
    return sum + (Math.abs(m.quantity) * (variation?.price || 0));
  }, 0);

  // Pending online orders (simulated - would come from order store)
  const pendingOrdersCount = 5; // Placeholder - would connect to order store

  // Low stock items from alerts
  const lowStockItems = lowStockAlerts.slice(0, 5);

  // Recent orders (simulated from stock movements out)
  const recentOrders = todayMovements.slice(0, 5).map(m => {
    const product = products.find(p => p.id === m.productId);
    const variation = product?.variations.find(v => v.id === m.variationId) || product?.variations.find(v => v.isDefault);
    return {
      id: m.id,
      customer: "Walk-in Customer", // Would come from order
      amount: formatCurrency(Math.abs(m.quantity) * (variation?.price || 0)),
      status: "completed",
      time: formatDistanceToNow(parseISO(m.createdAt), { addSuffix: true }),
    };
  });

  // Active deliveries - get all active statuses
  const activeDeliveryStatuses: DeliveryStatus[] = ["pending", "preparing", "ready", "assigned", "on-delivery"];
  const activeDeliveries = allDeliveries.filter(d => activeDeliveryStatuses.includes(d.status));
  const recentDeliveries = activeDeliveries.slice(0, 4);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
      pending: "warning",
      approved: "default",
      preparing: "secondary",
      delivered: "success",
      cancelled: "destructive",
      "on-delivery": "default",
      completed: "success",
      failed: "destructive",
    };
    return variants[status] || "default";
  };

  const getSeverityBadge = (severity: string) => {
    return severity === "critical" ? "destructive" : "warning";
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your business performance</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card className="relative">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Today&apos;s Sales</p>
                <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(todaysSales)}</p>
                <p className="text-xs text-muted-foreground mt-1">vs yesterday</p>
              </div>
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", "bg-primary/10 text-primary")}>
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-success/10 text-success">
                <TrendingUp className="w-3 h-3 inline" />
                +12.5%
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Revenue</p>
                <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(monthlyRevenue)}</p>
                <p className="text-xs text-muted-foreground mt-1">vs last month</p>
              </div>
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", "bg-primary/10 text-primary")}>
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-success/10 text-success">
                <TrendingUp className="w-3 h-3 inline" />
                +8.2%
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Orders</p>
                <p className="text-2xl font-bold text-foreground mt-1">{pendingOrdersCount}</p>
                <p className="text-xs text-muted-foreground mt-1">awaiting approval</p>
              </div>
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", "bg-primary/10 text-primary")}>
                <ShoppingCart className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-warning/10 text-warning">
                5 urgent
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Low Stock Items</p>
                <p className="text-2xl font-bold text-foreground mt-1">{lowStockAlerts.length}</p>
                <p className="text-xs text-muted-foreground mt-1">below threshold</p>
              </div>
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", "bg-primary/10 text-primary")}>
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-destructive/10 text-destructive">
                <TrendingDown className="w-3 h-3 inline" />
                {lowStockAlerts.filter(a => a.severity === "critical").length} critical
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Deliveries</p>
                <p className="text-2xl font-bold text-foreground mt-1">{activeDeliveries.length}</p>
                <p className="text-xs text-muted-foreground mt-1">in progress</p>
              </div>
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", "bg-primary/10 text-primary")}>
                <Truck className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-muted/10 text-muted-foreground">
                {activeDeliveries.filter(d => d.status === "on-delivery").length} on route
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Customers</p>
                <p className="text-2xl font-bold text-foreground mt-1">1,234</p>
                <p className="text-xs text-muted-foreground mt-1">registered</p>
              </div>
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", "bg-primary/10 text-primary")}>
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-success/10 text-success">
                <TrendingUp className="w-3 h-3 inline" />
                +15 this month
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Orders & Deliveries */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Orders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Recent Orders
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <a href="/owner/sales-history">View All</a>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Order ID</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Customer</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Amount</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.length > 0 ? (
                      recentOrders.map((order) => (
                        <tr key={order.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                          <td className="p-3 text-sm font-mono">{order.id}</td>
                          <td className="p-3 text-sm">{order.customer}</td>
                          <td className="p-3 text-sm font-medium">{order.amount}</td>
                          <td className="p-3">
                            <Badge variant={getStatusBadge(order.status)} className="text-xs">
                              {order.status.charAt(0).toUpperCase() + order.status.slice(1).replace("-", " ")}
                            </Badge>
                          </td>
                          <td className="p-3 text-sm text-muted-foreground">{order.time}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-muted-foreground">
                          No recent orders
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Active Deliveries */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Truck className="w-5 h-5" />
                Active Deliveries
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <a href="/owner/deliveries">View All</a>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Delivery ID</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Customer</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Address</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Driver</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">ETA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentDeliveries.length > 0 ? (
                      recentDeliveries.map((delivery) => (
                        <tr key={delivery.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                          <td className="p-3 text-sm font-mono">{delivery.id}</td>
                          <td className="p-3 text-sm">{delivery.stops[0]?.customerName || "N/A"}</td>
                          <td className="p-3 text-sm">{delivery.stops[0]?.address?.addressLine1 || delivery.stops[0]?.address?.city || "N/A"}</td>
                          <td className="p-3 text-sm">{delivery.driverName || "Unassigned"}</td>
                          <td className="p-3">
                            <Badge variant={getStatusBadge(delivery.status)} className="text-xs">
                              {delivery.status.charAt(0).toUpperCase() + delivery.status.slice(1).replace("-", " ")}
                            </Badge>
                          </td>
                          <td className="p-3 text-sm font-medium">{delivery.stops[0]?.estimatedArrival ? formatDistanceToNow(parseISO(delivery.stops[0].estimatedArrival), { addSuffix: true }) : "N/A"}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-muted-foreground">
                          No active deliveries
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Low Stock & Quick Actions */}
        <div className="space-y-6">
          {/* Low Stock Alerts */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning" />
                Low Stock Alerts
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <a href="/owner/inventory">View All</a>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {lowStockItems.length > 0 ? (
                  lowStockItems.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">{item.sku}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium">
                          {item.currentStock} / {item.threshold}
                        </span>
                        <Badge variant={getSeverityBadge(item.severity)} className="text-xs">
                          {item.severity}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-8 text-muted-foreground">No low stock alerts</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                  <a href="/owner/pos">
                    <ShoppingCart className="w-6 h-6" />
                    <span>New POS Sale</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                  <a href="/owner/online-orders">
                    <ShoppingCart className="w-6 h-6" />
                    <span>Review Orders</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                  <a href="/owner/inventory">
                    <Package className="w-6 h-6" />
                    <span>Stock In</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                  <a href="/owner/deliveries">
                    <Truck className="w-6 h-6" />
                    <span>Assign Delivery</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                  <a href="/owner/expenses">
                    <CreditCard className="w-6 h-6" />
                    <span>Add Expense</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                  <a href="/owner/reports">
                    <BarChart3 className="w-6 h-6" />
                    <span>Generate Report</span>
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function OwnerDashboardPage() {
  return (
    <Suspense fallback={<div className="animate-pulse space-y-6"><div className="h-8 bg-muted rounded w-1/4" /><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4"><div className="h-24 bg-muted rounded" /><div className="h-24 bg-muted rounded" /><div className="h-24 bg-muted rounded" /><div className="h-24 bg-muted rounded" /><div className="h-24 bg-muted rounded" /><div className="h-24 bg-muted rounded" /></div></div>}>
      <DashboardContent />
    </Suspense>
  );
}