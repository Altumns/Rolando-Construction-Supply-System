"use client";

import { useState, useMemo } from "react";
import { useFinancialStore, useFinancialStoreHydrated } from "@/lib/store/useFinancialStore";
import { usePOSStore, usePOSStoreHydrated } from "@/lib/store/usePOSStore";
import { useInventoryStore, useInventoryStoreHydrated } from "@/lib/store/useInventoryStore";
import { useDeliveryStore, useDeliveryStoreHydrated } from "@/lib/store/useDeliveryStore";
import { useProductStore, useProductStoreHydrated } from "@/lib/store/useProductStore";
import { useSupplierStore, useSupplierStoreHydrated } from "@/lib/store/useSupplierStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  DollarSign,
  Package,
  Boxes,
  CreditCard,
  Truck,
  Building2,
  Receipt,
  BarChart3,
  Download,
  Calendar,
  FileText,
} from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";

const REPORT_TYPES = [
  { value: "sales", label: "Sales Report", icon: DollarSign, description: "Revenue by period, in-store vs online" },
  { value: "product-sales", label: "Product Sales Report", icon: Package, description: "Top/bottom selling products, quantities, revenue" },
  { value: "inventory", label: "Inventory Report", icon: Boxes, description: "Stock levels, movements, low stock alerts" },
  { value: "payment", label: "Payment Report", icon: CreditCard, description: "Payments by method, status, period" },
  { value: "delivery", label: "Delivery Report", icon: Truck, description: "Deliveries by status, driver, truck, completion rate" },
  { value: "supplier", label: "Supplier Report", icon: Building2, description: "Purchase orders, payments, outstanding balances" },
  { value: "expense", label: "Expense Report", icon: Receipt, description: "Expenses by category, status, recurring vs one-time" },
  { value: "cash-flow", label: "Cash Flow Report", icon: BarChart3, description: "Cash inflows/outflows, running balance, trends" },
];

const DATE_RANGES = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this-week", label: "This Week" },
  { value: "last-week", label: "Last Week" },
  { value: "this-month", label: "This Month" },
  { value: "last-month", label: "Last Month" },
  { value: "this-year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

function getPeriodFromRange(range: string, customStart?: string, customEnd?: string) {
  const now = new Date();
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);
  let start = new Date(now);

  switch (range) {
    case "today":
      start.setHours(0, 0, 0, 0);
      break;
    case "yesterday":
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case "this-week":
      start.setDate(start.getDate() - start.getDay());
      start.setHours(0, 0, 0, 0);
      break;
    case "last-week":
      start.setDate(start.getDate() - start.getDay() - 7);
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() - end.getDay() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case "this-month":
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      break;
    case "last-month":
      start.setMonth(start.getMonth() - 1);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(end.getMonth() - 1);
      end.setDate(0);
      end.setHours(23, 59, 59, 999);
      break;
    case "this-year":
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      break;
    case "custom":
      if (customStart && customEnd) {
        start = new Date(customStart);
        start.setHours(0, 0, 0, 0);
        end = new Date(customEnd);
        end.setHours(23, 59, 59, 999);
      } else {
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
      }
      break;
  }

  return {
    start: start.toISOString().split("T")[0],
    end: end.toISOString().split("T")[0],
  };
}

function ReportCard({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function EmptyState({ message = "No data for selected period" }: { message?: string }) {
  return (
    <div className="flex items-center justify-center h-64 text-muted-foreground">
      <FileText className="w-12 h-12 mb-2 opacity-50" />
      <p>{message}</p>
    </div>
  );
}

function SalesReport({ period }: { period: { start: string; end: string } }) {
  const { getUnifiedSalesHistory } = usePOSStore();
  const sales = useMemo(() => getUnifiedSalesHistory({ startDate: period.start, endDate: period.end, source: "all" }), [getUnifiedSalesHistory, period.start, period.end]);

  const posSales = sales.filter(s => s.source === "pos");
  const onlineSales = sales.filter(s => s.source === "online");

  const posTotal = posSales.reduce((sum, s) => sum + s.totalAmount, 0);
  const onlineTotal = onlineSales.reduce((sum, s) => sum + s.totalAmount, 0);
  const total = posTotal + onlineTotal;

  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const dailyData = useMemo(() => {
    const map = new Map<string, { pos: number; online: number }>();
    sales.forEach(s => {
      const date = s.date;
      if (!map.has(date)) map.set(date, { pos: 0, online: 0 });
      const day = map.get(date)!;
      if (s.source === "pos") day.pos += s.totalAmount;
      else day.online += s.totalAmount;
    });
    return Array.from(map.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [sales]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">In-Store Sales</p>
            <p className="text-3xl font-bold text-green-600">{formatCurrency(posTotal)}</p>
            <p className="text-sm text-muted-foreground">{posSales.length} orders</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Online Sales</p>
            <p className="text-3xl font-bold text-blue-600">{formatCurrency(onlineTotal)}</p>
            <p className="text-sm text-muted-foreground">{onlineSales.length} orders</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Total Revenue</p>
            <p className="text-3xl font-bold">{formatCurrency(total)}</p>
            <p className="text-sm text-muted-foreground">{sales.length} total orders</p>
          </CardContent>
        </Card>
      </div>

      <ReportCard title="Daily Sales Trend" action={<SimulatedBadge feature="Sales Report" inline size="sm" />}>
        {dailyData.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" tickFormatter={v => formatDate(v, { month: "short", day: "numeric" })} className="text-xs" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} className="text-xs" tickLine={false} axisLine={false} width={60} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} labelFormatter={v => formatDate(String(v), { month: "short", day: "numeric", year: "numeric" })} />
                <Line type="monotone" dataKey="pos" stroke="#16A34A" strokeWidth={2} dot={false} name="In-Store" />
                <Line type="monotone" dataKey="online" stroke="#00A9E0" strokeWidth={2} dot={false} name="Online" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState />
        )}
      </ReportCard>

      <ReportCard title="Order Details">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.slice(0, 50).map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono">{s.orderNumber}</TableCell>
                  <TableCell><Badge variant={s.source === "pos" ? "default" : "secondary"}>{s.source}</Badge></TableCell>
                  <TableCell>{s.customerName || "Walk-in"}</TableCell>
                  <TableCell>{formatDate(s.date)}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(s.totalAmount)}</TableCell>
                  <TableCell><Badge variant="outline">{s.status}</Badge></TableCell>
                </TableRow>
              ))}
              {sales.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No orders</TableCell></TableRow>}
              {sales.length > 50 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-4">Showing 50 of {sales.length} orders</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

function ProductSalesReport({ period }: { period: { start: string; end: string } }) {
  const { getUnifiedSalesHistory } = usePOSStore();
  const { getProducts } = useProductStore();
  const sales = useMemo(() => getUnifiedSalesHistory({ startDate: period.start, endDate: period.end, source: "all" }), [getUnifiedSalesHistory, period.start, period.end]);
  const products = getProducts();

  const productSales = useMemo(() => {
    const map = new Map<string, { name: string; sku: string; quantity: number; revenue: number; orders: number }>();
    sales.forEach(s => {
      s.items.forEach(item => {
        const key = item.productId;
        if (!map.has(key)) {
          const p = products.find(pr => pr.id === key);
          map.set(key, { name: item.productName, sku: p?.sku || "", quantity: 0, revenue: 0, orders: 0 });
        }
        const ps = map.get(key)!;
        ps.quantity += item.quantity;
        ps.revenue += item.lineTotal;
        ps.orders += 1;
      });
    });
    return Array.from(map.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [sales, products]);

  return (
    <div className="space-y-6">
      <ReportCard title="Top Selling Products" action={<SimulatedBadge feature="Product Sales Report" inline size="sm" />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Qty Sold</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productSales.slice(0, 20).map((p, i) => (
                <TableRow key={p.id}>
                  <TableCell className="font-bold">{i + 1}</TableCell>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell className="font-mono text-sm">{p.sku}</TableCell>
                  <TableCell>{p.quantity}</TableCell>
                  <TableCell>{p.orders}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(p.revenue)}</TableCell>
                </TableRow>
              ))}
              {productSales.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No sales data</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

function InventoryReport({ period }: { period: { start: string; end: string } }) {
  const { getProducts } = useProductStore();
  const { getMovements } = useInventoryStore();
  const products = getProducts();
  const movements = useMemo(() => getMovements({ startDate: period.start, endDate: period.end }), [getMovements, period.start, period.end]);

  const lowStock = products.filter(p => (p.totalStock || 0) <= (p.lowStockThreshold || 10) && p.status === "active");
  const outOfStock = products.filter(p => (p.totalStock || 0) === 0 && p.status === "active");
  const totalValue = products.reduce((sum, p) => sum + (p.totalStock || 0) * p.basePrice, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Products</p><p className="text-3xl font-bold">{products.filter(p=>p.status==="active").length}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Low Stock</p><p className="text-3xl font-bold text-amber-600">{lowStock.length}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Out of Stock</p><p className="text-3xl font-bold text-red-600">{outOfStock.length}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Inventory Value</p><p className="text-3xl font-bold">{formatCurrency(totalValue)}</p></CardContent></Card>
      </div>

      <ReportCard title="Stock Movements" action={<SimulatedBadge feature="Inventory Report" inline size="sm" />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Product</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Before</TableHead><TableHead className="text-right">After</TableHead><TableHead>Reason</TableHead></TableRow></TableHeader>
            <TableBody>
              {movements.slice(0, 50).map(m => (
                <TableRow key={m.id}>
                  <TableCell>{formatDate(m.createdAt)}</TableCell>
                  <TableCell>{m.productName}</TableCell>
                  <TableCell><Badge variant={m.type === "in" ? "success" : m.type === "out" ? "destructive" : "secondary"}>{m.type}</Badge></TableCell>
                  <TableCell className="text-right">{Math.abs(m.quantity)}</TableCell>
                  <TableCell className="text-right">{m.previousStock}</TableCell>
                  <TableCell className="text-right">{m.newStock}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{m.reason}</TableCell>
                </TableRow>
              ))}
              {movements.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No movements</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      {lowStock.length > 0 && (
        <ReportCard title="Low Stock Alerts">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>SKU</TableHead><TableHead className="text-right">Current Stock</TableHead><TableHead className="text-right">Threshold</TableHead></TableRow></TableHeader>
              <TableBody>
                {lowStock.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="font-mono text-sm">{p.sku}</TableCell>
                    <TableCell className="text-right text-amber-600 font-medium">{p.totalStock || 0}</TableCell>
                    <TableCell className="text-right">{p.lowStockThreshold || 10}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ReportCard>
      )}
    </div>
  );
}

function PaymentReport({ period }: { period: { start: string; end: string } }) {
  const { getUnifiedSalesHistory } = usePOSStore();
  const { supplierPayments } = useFinancialStore();
  const sales = useMemo(() => getUnifiedSalesHistory({ startDate: period.start, endDate: period.end, source: "all" }), [getUnifiedSalesHistory, period.start, period.end]);
  const payments = supplierPayments.filter(p => p.paymentDate >= period.start && p.paymentDate <= period.end);

  const posSales = sales.filter(s => s.source === "pos");

  const paymentMethods = useMemo(() => {
    const map: Record<string, { count: number; amount: number }> = {};
    posSales.forEach(s => {
      s.payments.forEach(p => {
        if (!map[p.method]) map[p.method] = { count: 0, amount: 0 };
        map[p.method].count += 1;
        map[p.method].amount += p.amount;
      });
    });
    return map;
  }, [posSales]);

  return (
    <div className="space-y-6">
      <ReportCard title="Payment Methods (POS)" action={<SimulatedBadge feature="Payment Report" inline size="sm" />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Method</TableHead><TableHead className="text-right">Transactions</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody>
              {Object.entries(paymentMethods).map(([method, data]) => (
                <TableRow key={method}>
                  <TableCell className="capitalize">{method.replace("-", " ")}</TableCell>
                  <TableCell className="text-right">{data.count}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(data.amount)}</TableCell>
                </TableRow>
              ))}
              {Object.keys(paymentMethods).length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">No payments</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      <ReportCard title="Online Order Payments">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Order #</TableHead><TableHead>Customer</TableHead><TableHead>Method</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {sales.filter(s => s.source === "online").slice(0, 50).map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono">{s.orderNumber}</TableCell>
                  <TableCell>{s.customerName}</TableCell>
                  <TableCell className="capitalize">{s.payments[0]?.method.replace("-", " ") || "N/A"}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(s.totalAmount)}</TableCell>
                  <TableCell><Badge variant="outline">{s.status}</Badge></TableCell>
                </TableRow>
              ))}
              {sales.filter(s => s.source === "online").length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No online orders</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      <ReportCard title="Supplier Payments">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Supplier</TableHead><TableHead>PO #</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Method</TableHead></TableRow></TableHeader>
            <TableBody>
              {payments.slice(0, 50).map(p => (
                <TableRow key={p.id}>
                  <TableCell>{formatDate(p.paymentDate)}</TableCell>
                  <TableCell>{p.supplierName}</TableCell>
                  <TableCell>{p.poNumber}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(p.amount)}</TableCell>
                  <TableCell className="capitalize">{p.method.replace("-", " ")}</TableCell>
                </TableRow>
              ))}
              {payments.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No supplier payments</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

function DeliveryReport({ period }: { period: { start: string; end: string } }) {
  const { getDeliveries } = useDeliveryStore();
  const deliveries = useMemo(() => getDeliveries({ startDate: period.start, endDate: period.end }), [getDeliveries, period.start, period.end]);

  const completed = deliveries.filter(d => d.status === "delivered").length;
  const onDelivery = deliveries.filter(d => d.status === "on-delivery").length;
  const failed = deliveries.filter(d => d.status === "failed").length;
  const _pending = deliveries.filter(d => d.status === "pending" || d.status === "preparing" || d.status === "ready" || d.status === "assigned").length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Deliveries</p><p className="text-3xl font-bold">{deliveries.length}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Completed</p><p className="text-3xl font-bold text-green-600">{completed}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">In Progress</p><p className="text-3xl font-bold text-blue-600">{onDelivery}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Failed</p><p className="text-3xl font-bold text-red-600">{failed}</p></CardContent></Card>
      </div>

      <ReportCard title="Delivery Details" action={<SimulatedBadge feature="Delivery Report" inline size="sm" />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Delivery #</TableHead><TableHead>Order Type</TableHead><TableHead>Driver</TableHead><TableHead>Truck</TableHead><TableHead>Stops</TableHead><TableHead>Status</TableHead><TableHead>Scheduled</TableHead></TableRow></TableHeader>
            <TableBody>
              {deliveries.slice(0, 50).map(d => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono">{d.deliveryNumber}</TableCell>
                  <TableCell><Badge variant={d.orderType === "pos" ? "default" : "secondary"}>{d.orderType}</Badge></TableCell>
                  <TableCell>{d.driverName}</TableCell>
                  <TableCell>{d.truckPlateNumber}</TableCell>
                  <TableCell>{d.stops.length}</TableCell>
                  <TableCell><Badge variant={d.status === "delivered" ? "success" : d.status === "on-delivery" ? "default" : d.status === "failed" ? "destructive" : "outline"}>{d.status}</Badge></TableCell>
                  <TableCell>{d.scheduledAt ? formatDate(d.scheduledAt) : "N/A"}</TableCell>
                </TableRow>
              ))}
              {deliveries.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No deliveries</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

function SupplierReport({ period }: { period: { start: string; end: string } }) {
  const { getPurchaseOrders, getSupplierPayments } = useSupplierStore();
  const pos = useMemo(() => getPurchaseOrders({ startDate: period.start, endDate: period.end }), [getPurchaseOrders, period.start, period.end]);
  const payments = getSupplierPayments({ startDate: period.start, endDate: period.end });

  return (
    <div className="space-y-6">
      <ReportCard title="Purchase Orders" action={<SimulatedBadge feature="Supplier Report" inline size="sm" />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>PO #</TableHead><TableHead>Supplier</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {pos.slice(0, 50).map(po => (
                <TableRow key={po.id}>
                  <TableCell className="font-mono">{po.poNumber}</TableCell>
                  <TableCell>{po.supplierName}</TableCell>
                  <TableCell>{formatDate(po.createdAt)}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(po.totalAmount)}</TableCell>
                  <TableCell><Badge variant="outline">{po.status}</Badge></TableCell>
                </TableRow>
              ))}
              {pos.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No purchase orders</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      <ReportCard title="Supplier Payments">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Supplier</TableHead><TableHead>PO #</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Method</TableHead></TableRow></TableHeader>
            <TableBody>
              {payments.slice(0, 50).map(p => (
                <TableRow key={p.id}>
                  <TableCell>{formatDate(p.paymentDate)}</TableCell>
                  <TableCell>{p.supplierName}</TableCell>
                  <TableCell>{p.poNumber || "N/A"}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(p.amount)}</TableCell>
                  <TableCell className="capitalize">{p.method.replace("-", " ")}</TableCell>
                </TableRow>
              ))}
              {payments.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No payments</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

function ExpenseReport({ period }: { period: { start: string; end: string } }) {
  const { getExpenses } = useFinancialStore();
  const expenses = useMemo(() => getExpenses({ startDate: period.start, endDate: period.end }), [getExpenses, period.start, period.end]);

  const byCategory = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    expenses.forEach(e => {
      if (!map[e.category]) map[e.category] = { amount: 0, count: 0 };
      map[e.category].amount += e.amount;
      map[e.category].count += 1;
    });
    return map;
  }, [expenses]);

  const byStatus = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    expenses.forEach(e => {
      if (!map[e.status]) map[e.status] = { amount: 0, count: 0 };
      map[e.status].amount += e.amount;
      map[e.status].count += 1;
    });
    return map;
  }, [expenses]);

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const recurring = expenses.filter(e => e.isRecurring).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Expenses</p><p className="text-3xl font-bold text-red-600">{formatCurrency(total)}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Transactions</p><p className="text-3xl font-bold">{expenses.length}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Recurring</p><p className="text-3xl font-bold text-blue-600">{recurring}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Categories</p><p className="text-3xl font-bold">{Object.keys(byCategory).length}</p></CardContent></Card>
      </div>

      <ReportCard title="By Category" action={<SimulatedBadge feature="Expense Report" inline size="sm" />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Category</TableHead><TableHead>Count</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody>
              {Object.entries(byCategory).sort((a,b) => b[1].amount - a[1].amount).map(([cat, data]) => (
                <TableRow key={cat}>
                  <TableCell className="capitalize">{cat.replace("-", " ")}</TableCell>
                  <TableCell>{data.count}</TableCell>
                  <TableCell className="text-right font-medium text-red-600">{formatCurrency(data.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      <ReportCard title="By Status">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Status</TableHead><TableHead>Count</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody>
              {Object.entries(byStatus).map(([status, data]) => (
                <TableRow key={status}>
                  <TableCell><Badge variant="outline">{status}</Badge></TableCell>
                  <TableCell>{data.count}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(data.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      <ReportCard title="Expense Details">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Name</TableHead><TableHead className="hidden md:table-cell">Category</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {expenses.slice(0, 50).map(e => (
                <TableRow key={e.id}>
                  <TableCell>{formatDate(e.date)}</TableCell>
                  <TableCell className="font-medium">{e.name}</TableCell>
                  <TableCell className="hidden md:table-cell capitalize">{e.category.replace("-", " ")}</TableCell>
                  <TableCell className="text-right font-medium text-red-600">{formatCurrency(e.amount)}</TableCell>
                  <TableCell><Badge variant="outline">{e.status}</Badge></TableCell>
                </TableRow>
              ))}
              {expenses.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No expenses</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

function CashFlowReport({ period }: { period: { start: string; end: string } }) {
  const { getCashFlowSummary } = useFinancialStore();
  const summary = getCashFlowSummary(period.start, period.end);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Income</p><p className="text-3xl font-bold text-green-600">{formatCurrency(summary.totalIncome)}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Expense</p><p className="text-3xl font-bold text-red-600">{formatCurrency(summary.totalExpense)}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Net Cash Flow</p><p className={cn("text-3xl font-bold", summary.netCashFlow >= 0 ? "text-green-600" : "text-red-600")}>{formatCurrency(summary.netCashFlow)}</p></CardContent></Card>
        <Card className="border-border/50"><CardContent className="p-6"><p className="text-sm text-muted-foreground">Closing Balance</p><p className="text-3xl font-bold text-blue-600">{formatCurrency(summary.closingBalance)}</p></CardContent></Card>
      </div>

      <ReportCard title="Daily Cash Flow" action={<SimulatedBadge feature="Cash Flow Report" inline size="sm" />}>
        {summary.dailyBreakdown.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary.dailyBreakdown.sort((a,b) => a.date.localeCompare(b.date))} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" tickFormatter={v => formatDate(v, { month: "short", day: "numeric" })} className="text-xs" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} className="text-xs" tickLine={false} axisLine={false} width={60} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} labelFormatter={v => formatDate(String(v), { month: "short", day: "numeric", year: "numeric" })} />
                <Line type="monotone" dataKey="income" stroke="#16A34A" strokeWidth={2} dot={false} name="Income" />
                <Line type="monotone" dataKey="expense" stroke="#EF4444" strokeWidth={2} dot={false} name="Expense" />
                <Line type="monotone" dataKey="balance" stroke="#1E5F9E" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Balance" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState />
        )}
      </ReportCard>

      <ReportCard title="Income by Category">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Category</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody>
              {Object.entries(summary.incomeByCategory).sort((a,b) => b[1] - a[1]).map(([cat, amt]) => (
                <TableRow key={cat}>
                  <TableCell>{cat}</TableCell>
                  <TableCell className="text-right font-medium text-green-600">{formatCurrency(amt)}</TableCell>
                </TableRow>
              ))}
              {Object.keys(summary.incomeByCategory).length === 0 && <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground py-8">No income data</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      <ReportCard title="Expense by Category">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Category</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody>
              {Object.entries(summary.expenseByCategory).sort((a,b) => b[1] - a[1]).map(([cat, amt]) => (
                <TableRow key={cat}>
                  <TableCell>{cat}</TableCell>
                  <TableCell className="text-right font-medium text-red-600">{formatCurrency(amt)}</TableCell>
                </TableRow>
              ))}
              {Object.keys(summary.expenseByCategory).length === 0 && <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground py-8">No expense data</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </ReportCard>
    </div>
  );
}

export default function ReportsPage() {
  const financialHydrated = useFinancialStoreHydrated();
  const posHydrated = usePOSStoreHydrated();
  const inventoryHydrated = useInventoryStoreHydrated();
  const deliveryHydrated = useDeliveryStoreHydrated();
  const productHydrated = useProductStoreHydrated();
  const supplierHydrated = useSupplierStoreHydrated();
  const hydrated = financialHydrated && posHydrated && inventoryHydrated && deliveryHydrated && productHydrated && supplierHydrated;
  const { can } = usePermissions();
  const [selectedReport, setSelectedReport] = useState("sales");
  const [dateRange, setDateRange] = useState("this-month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [showCustomDialog, setShowCustomDialog] = useState(false);

  const period = useMemo(() => getPeriodFromRange(dateRange, customStart, customEnd), [dateRange, customStart, customEnd]);

  const handleCustomRange = () => {
    if (customStart && customEnd) {
      setDateRange("custom");
      setShowCustomDialog(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Reports</h1>
            <p className="text-muted-foreground">Generate and view business reports</p>
          </div>
          <SimulatedBadge label="Reports" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1,2,3,4].map(i => (
            <Card key={i} className="border-border/50">
              <CardContent className="p-6">
                <div className="h-8 w-3/4 bg-muted animate-pulse rounded" />
                <div className="h-12 w-1/2 bg-muted animate-pulse rounded mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const canView = can("view_sales_reports");

  if (!canView) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-8 h-8 text-destructive" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don&apos;t have permission to view reports.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground">Generate and view business reports</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Reports" inline size="sm" />
          <Button variant="outline" className="gap-2" onClick={() => alert("Export to Excel/PDF - Simulated")}>
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Report Selector & Date Range */}
      <Card className="border-border/50">
        <CardContent className="p-4 pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium">Report:</Label>
              <Select value={selectedReport} onValueChange={setSelectedReport}>
                <SelectTrigger className="w-[280px]">
                  <SelectValue placeholder="Select report" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map(rt => (
                    <SelectItem key={rt.value} value={rt.value}>{rt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium">Period:</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  {DATE_RANGES.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {dateRange === "custom" && (
                <>
                  <Input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="w-[160px]" max={customEnd || new Date().toISOString().split("T")[0]} />
                  <span className="text-muted-foreground">to</span>
                  <Input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="w-[160px]" min={customStart} max={new Date().toISOString().split("T")[0]} />
                </>
              )}

              {dateRange !== "custom" && (
                <Button variant="outline" onClick={() => { setCustomStart(""); setCustomEnd(""); setShowCustomDialog(true); }}>
                  <Calendar className="w-4 h-4 mr-2" />
                  Custom Range
                </Button>
              )}
            </div>

            <div className="flex-1" />
            <div className="text-sm text-muted-foreground">
              {formatDate(period.start, { month: "short", day: "numeric", year: "numeric" })} -
              {formatDate(period.end, { month: "short", day: "numeric", year: "numeric" })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Custom Range Dialog */}
      <Dialog open={showCustomDialog} onOpenChange={setShowCustomDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Custom Date Range</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="custom-start">Start Date</Label>
              <Input id="custom-start" type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} max={customEnd || new Date().toISOString().split("T")[0]} />
            </div>
            <div>
              <Label htmlFor="custom-end">End Date</Label>
              <Input id="custom-end" type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} min={customStart} max={new Date().toISOString().split("T")[0]} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCustomDialog(false)}>Cancel</Button>
            <Button onClick={handleCustomRange}>Apply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Content */}
      <div className="space-y-6">
        {selectedReport === "sales" && <SalesReport period={period} />}
        {selectedReport === "product-sales" && <ProductSalesReport period={period} />}
        {selectedReport === "inventory" && <InventoryReport period={period} />}
        {selectedReport === "payment" && <PaymentReport period={period} />}
        {selectedReport === "delivery" && <DeliveryReport period={period} />}
        {selectedReport === "supplier" && <SupplierReport period={period} />}
        {selectedReport === "expense" && <ExpenseReport period={period} />}
        {selectedReport === "cash-flow" && <CashFlowReport period={period} />}
      </div>
    </div>
  );
}