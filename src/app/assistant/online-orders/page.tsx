"use client";

import { useState, useCallback, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import {
  Package,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Edit3,
  Clock,
  AlertTriangle,
  Truck,
  RefreshCw,
  Printer,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useOrders, useOrderActions, useOrderStoreHydrated } from "@/lib/store/useOrderStore";
import { formatCurrency, formatDateTime, formatDate } from "@/lib/utils";
import { OnlineOrderStatus, ONLINE_ORDER_STATUS_LABELS } from "@/lib/constants/statuses";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { toast } from "@/components/ui/use-toast";
import type { OnlineOrder, OnlineOrderItem } from "@/types/entities";

const ITEMS_PER_PAGE = 10;

const STATUS_COLORS: Record<OnlineOrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-blue-100 text-blue-800",
  preparing: "bg-purple-100 text-purple-800",
  ready: "bg-green-100 text-green-800",
  assigned: "bg-indigo-100 text-indigo-800",
  "on-delivery": "bg-orange-100 text-orange-800",
  delivered: "bg-emerald-100 text-emerald-800",
  completed: "bg-gray-100 text-gray-800",
  cancelled: "bg-red-100 text-red-800",
  rejected: "bg-red-100 text-red-800",
  expired: "bg-gray-100 text-gray-600",
};

const STATUS_ICONS: Record<OnlineOrderStatus, React.ReactNode> = {
  pending: <Clock className="w-4 h-4" />,
  approved: <CheckCircle className="w-4 h-4" />,
  preparing: <Package className="w-4 h-4" />,
  ready: <Truck className="w-4 h-4" />,
  assigned: <Truck className="w-4 h-4" />,
  "on-delivery": <Truck className="w-4 h-4" />,
  delivered: <CheckCircle className="w-4 h-4" />,
  completed: <CheckCircle className="w-4 h-4" />,
  cancelled: <XCircle className="w-4 h-4" />,
  rejected: <XCircle className="w-4 h-4" />,
  expired: <AlertTriangle className="w-4 h-4" />,
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  gcash: "GCash",
  maya: "Maya",
  "bank-transfer": "Bank Transfer",
  cod: "Cash on Delivery",
  cop: "Cash on Pickup",
  card: "Card",
  check: "Check",
  other: "Other",
};

interface OrderPrepDialogProps {
  order: OnlineOrder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateStatus: (status: OnlineOrderStatus) => void;
  onPrintPackingSlip: () => void;
}

function OrderPrepDialog({ order, open, onOpenChange, onUpdateStatus, onPrintPackingSlip }: OrderPrepDialogProps) {
  const { currentUser } = useAuthStore();
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"items" | "details" | "actions">("items");

  // Initialize preparedQuantities from order items when order changes
  // Component remounts via key changes when order changes
  const initialPreparedQuantities = order
    ? order.items.reduce((acc, item) => ({ ...acc, [item.id]: item.quantity }), {} as Record<string, number>)
    : {};

  const [preparedQuantities, setPreparedQuantities] = useState<Record<string, number>>(initialPreparedQuantities);

  // Guard clause - dialog should only render when order exists
  // This is safe because parent only renders this when selectedOrder exists
  if (!order) return null;

  const allItemsPrepared = order.items.every((item: OnlineOrderItem) => preparedQuantities[item.id] === item.quantity);
  const anyItemsPrepared = order.items.some((item: OnlineOrderItem) => (preparedQuantities[item.id] || 0) > 0);

  const handleStatusUpdate = async (newStatus: OnlineOrderStatus) => {
    if (!order || !currentUser) return;
    setIsSubmitting(true);
    try {
      onUpdateStatus(newStatus);
      onOpenChange(false);
      toast({ title: "Status updated", description: `Order ${order.orderNumber} is now ${ONLINE_ORDER_STATUS_LABELS[newStatus]}.` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintPackingSlip = () => {
    onPrintPackingSlip();
    onOpenChange(false);
  };

  const getStatusColor = (status: OnlineOrderStatus) => STATUS_COLORS[status];
  const getStatusIcon = (status: OnlineOrderStatus) => STATUS_ICONS[status];
  const getStatusLabel = (status: OnlineOrderStatus) => ONLINE_ORDER_STATUS_LABELS[status];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">{order.orderNumber}</h3>
              <p className="text-sm text-muted-foreground">Customer: {order.customerName}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={getStatusColor(order.status)}>
                {getStatusIcon(order.status)}
                {getStatusLabel(order.status)}
              </Badge>
              <SimulatedBadge label="Prototype" size="sm" />
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v: string) => setActiveTab(v as "items" | "details" | "actions")} className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="items">Items to Prepare ({order.items.length})</TabsTrigger>
            <TabsTrigger value="details">Order Details</TabsTrigger>
            <TabsTrigger value="actions">Actions</TabsTrigger>
          </TabsList>

          {/* Items Tab - Preparation Interface */}
          <TabsContent value="items" className="space-y-4">
            <Alert>
              <AlertDescription>
                Mark quantities as prepared. Set to 0 if item is unavailable.
                <strong> All items must be prepared to mark as &ldquo;Ready&rdquo;.</strong>
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              {order.items.map((item: OnlineOrderItem) => (
                <div key={item.id} className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg border">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{item.productName}</p>
                    {item.variationName && <p className="text-sm text-muted-foreground">{item.variationName}</p>}
                    <p className="text-xs text-muted-foreground font-mono">SKU: {item.sku}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right w-24">
                      <p className="text-xs text-muted-foreground">Ordered</p>
                      <p className="font-medium">{item.quantity}</p>
                    </div>
                    <div className="text-right w-24">
                      <p className="text-xs text-muted-foreground">Reserved</p>
                      <p className="font-medium text-blue-600">{item.reservedQuantity}</p>
                    </div>
                    <div className="text-right w-24">
                      <p className="text-xs text-muted-foreground">Delivered</p>
                      <p className="font-medium text-green-600">{item.deliveredQuantity}</p>
                    </div>
                    <div className="w-32">
                      <Label htmlFor={`prep-${item.id}`} className="block text-xs text-muted-foreground">Prepared Qty</Label>
                      <Input
                        id={`prep-${item.id}`}
                        type="number"
                        min="0"
                        max={item.quantity}
                        value={preparedQuantities[item.id] ?? item.quantity}
                        onChange={(e) => setPreparedQuantities((prev) => ({ ...prev, [item.id]: Math.max(0, Math.min(item.quantity, parseInt(e.target.value) || 0)) }))}
                        className="text-center font-medium"
                      />
                    </div>
                    <div className="w-24 text-center">
                      <span className={`text-sm font-medium ${preparedQuantities[item.id] === item.quantity ? "text-green-600" : preparedQuantities[item.id] > 0 ? "text-yellow-600" : "text-muted-foreground"}`}>
                        {preparedQuantities[item.id] === item.quantity ? "✓ Ready" : preparedQuantities[item.id] > 0 ? "Partial" : "Pending"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {order.items.filter((item: OnlineOrderItem) => preparedQuantities[item.id] === item.quantity).length} / {order.items.length} items fully prepared
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrintPackingSlip}
                  disabled={isSubmitting}
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print Packing Slip
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label className="text-xs text-muted-foreground">Order Number</Label>
                <p className="font-mono">{order.orderNumber}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Status</Label>
                <Badge className={getStatusColor(order.status)}>
                  {getStatusLabel(order.status)}
                </Badge>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Customer</Label>
                <p>{order.customerName}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Email / Phone</Label>
                <p>{order.customerEmail} / {order.customerPhone}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Payment Method</Label>
                <p>{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Payment Status</Label>
                <Badge variant={order.paymentStatus === "paid" ? "default" : "outline"}>
                  {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                </Badge>
              </div>
              {order.paymentReference && (
                <div>
                  <Label className="text-xs text-muted-foreground">Payment Reference</Label>
                  <p className="font-mono text-sm">{order.paymentReference}</p>
                </div>
              )}
              <div>
                <Label className="text-xs text-muted-foreground">Delivery Method</Label>
                <p>{order.shippingAddress ? "Delivery" : "Pickup"}</p>
              </div>
              {order.deliveryDate && (
                <div>
                  <Label className="text-xs text-muted-foreground">Delivery Date</Label>
                  <p>{formatDate(order.deliveryDate)} {order.deliveryTimeSlot ? `(${order.deliveryTimeSlot})` : ""}</p>
                </div>
              )}
              <div>
                <Label className="text-xs text-muted-foreground">Created</Label>
                <p>{formatDateTime(order.createdAt)}</p>
              </div>
              {order.approvedAt && (
                <div>
                  <Label className="text-xs text-muted-foreground">Approved</Label>
                  <p>{formatDateTime(order.approvedAt)} by {order.approvedBy}</p>
                </div>
              )}
            </div>

            {order.shippingAddress && (
              <div className="p-4 bg-muted/50 rounded-lg">
                <Label className="text-xs text-muted-foreground">Shipping Address</Label>
                <address className="not-italic">
                  <p>{order.shippingAddress.recipientName}</p>
                  <p>{order.shippingAddress.phone}</p>
                  <p>{order.shippingAddress.addressLine1}</p>
                  {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
                  <p>{order.shippingAddress.city}, {order.shippingAddress.province} {order.shippingAddress.postalCode || ""}</p>
                  {order.shippingAddress.landmark && <p className="text-sm text-muted-foreground">Landmark: {order.shippingAddress.landmark}</p>}
                  {order.shippingAddress.deliveryInstructions && <p className="text-sm text-muted-foreground">Instructions: {order.shippingAddress.deliveryInstructions}</p>}
                </address>
              </div>
            )}

            {/* Order Items Summary */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Ordered</TableHead>
                    <TableHead className="text-right">Prepared</TableHead>
                    <TableHead className="text-right">Reserved</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Line Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item: OnlineOrderItem) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{item.productName}</p>
                          {item.variationName && <p className="text-xs text-muted-foreground">{item.variationName}</p>}
                          <p className="text-xs text-muted-foreground font-mono">SKU: {item.sku}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">{item.quantity}</TableCell>
                      <TableCell className="text-right">
                        <span className={preparedQuantities[item.id] === item.quantity ? "text-green-600 font-medium" : "font-medium"}>
                          {preparedQuantities[item.id] ?? item.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className="bg-blue-50 text-blue-700">
                          {item.reservedQuantity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(item.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex justify-end space-x-4 p-4 border-t">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Subtotal</p>
                <p className="font-medium">{formatCurrency(order.subtotal)}</p>
              </div>
              {order.discountAmount > 0 && (
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Discount</p>
                  <p className="font-medium text-green-600">-{formatCurrency(order.discountAmount)}</p>
                </div>
              )}
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Tax (12%)</p>
                <p className="font-medium">{formatCurrency(order.taxAmount)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Delivery Fee</p>
                <p className="font-medium">{formatCurrency(order.deliveryFee)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-xl font-bold">{formatCurrency(order.totalAmount)}</p>
              </div>
            </div>
          </TabsContent>

          {/* Actions Tab */}
          <TabsContent value="actions" className="space-y-4">
            {order.status === "approved" && (
              <div className="space-y-4">
                <Alert>
                  <AlertDescription>
                    Order is approved and ready for preparation. Mark items as prepared above, then update status to &ldquo;Preparing&rdquo;.
                  </AlertDescription>
                </Alert>

                <div className="flex gap-2 justify-end">
                  <Button
                    onClick={() => handleStatusUpdate("preparing")}
                    disabled={isSubmitting || !anyItemsPrepared}
                  >
                    <Package className="w-4 h-4 mr-2" />
                    {isSubmitting ? "Updating..." : "Start Preparing"}
                  </Button>
                </div>
              </div>
            )}

            {order.status === "preparing" && (
              <div className="space-y-4">
                <Alert>
                  <AlertDescription>
                    Order is being prepared. Continue marking items as prepared. When all items are ready, update status to &ldquo;Ready&rdquo;.
                  </AlertDescription>
                </Alert>

                <div>
                  <Label className="block text-sm font-medium mb-2">Preparation Notes</Label>
                  <Textarea
                    placeholder="Any notes about preparation (substitutions, issues, etc.)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => handleStatusUpdate("approved")}
                    disabled={isSubmitting}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Back to Approved
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate("ready")}
                    disabled={isSubmitting || !allItemsPrepared}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {isSubmitting ? "Marking Ready..." : "Mark as Ready"}
                  </Button>
                </div>
              </div>
            )}

            {order.status === "ready" && (
              <div className="space-y-4">
                <Alert className="bg-green-50 border-green-200">
                  <AlertDescription>
                    <strong>Order is ready for pickup/delivery!</strong> All items have been prepared. Awaiting delivery assignment.
                  </AlertDescription>
                </Alert>

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => handleStatusUpdate("preparing")}
                    disabled={isSubmitting}
                  >
                    <Edit3 className="w-4 h-4 mr-2" />
                    Back to Preparing
                  </Button>
                </div>
              </div>
            )}

            {["assigned", "on-delivery", "delivered", "completed"].includes(order.status) && (
              <Alert>
                <AlertDescription>
                  Order is <strong>{getStatusLabel(order.status)}</strong>. Delivery is in progress or completed.
                </AlertDescription>
              </Alert>
            )}

            {["cancelled", "rejected", "expired"].includes(order.status) && (
              <Alert variant="destructive">
                <AlertDescription>
                  This order was {order.status === "cancelled" ? "cancelled" : order.status === "rejected" ? "rejected" : "expired"}.
                  {order.cancellationReason && <p className="mt-1">Reason: {order.cancellationReason}</p>}
                  {order.rejectionReason && <p className="mt-1">Reason: {order.rejectionReason}</p>}
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function AssistantOnlineOrdersContent() {
  const orderHydrated = useOrderStoreHydrated();
  const { currentUser } = useAuthStore();
  const orders = useOrders({});
  const actions = useOrderActions();

  const [activeTab, setActiveTab] = useState<"all" | "approved" | "preparing" | "ready">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OnlineOrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OnlineOrder | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Define callbacks before early return to satisfy hooks rules
  const handleStatusUpdate = useCallback((status: OnlineOrderStatus) => {
    if (selectedOrder) {
      actions.updateOrderStatus(selectedOrder.id, status);
    }
  }, [selectedOrder, actions]);

  const handlePrintPackingSlip = useCallback(() => {
    if (!selectedOrder) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const itemsHtml = selectedOrder.items.map((item: OnlineOrderItem) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${item.productName}${item.variationName ? ` (${item.variationName})` : ""}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.sku}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Packing Slip - ${selectedOrder.orderNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .info div { width: 48%; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { background: #f3f4f6; text-align: left; padding: 8px; border: 1px solid #ddd; }
            .footer { text-align: center; margin-top: 40px; border-top: 1px solid #ddd; padding-top: 20px; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Rolando Construction Supply</h1>
            <h2>Packing Slip</h2>
            <p class="no-print"><button onclick="window.print()">Print</button></p>
          </div>
          <div class="info">
            <div>
              <strong>Order:</strong> ${selectedOrder.orderNumber}<br>
              <strong>Date:</strong> ${formatDate(selectedOrder.createdAt)}<br>
              <strong>Customer:</strong> ${selectedOrder.customerName}<br>
              <strong>Phone:</strong> ${selectedOrder.customerPhone}
            </div>
            <div>
              <strong>Delivery:</strong> ${selectedOrder.shippingAddress ? "Yes" : "Pickup"}<br>
              ${selectedOrder.shippingAddress ? `
                <strong>Address:</strong> ${selectedOrder.shippingAddress.addressLine1}<br>
                ${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.province}<br>
                ${selectedOrder.shippingAddress.landmark ? `Landmark: ${selectedOrder.shippingAddress.landmark}` : ""}
              ` : ""}
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: center;">SKU</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          <div class="footer">
            <p>Prepared by: ${currentUser?.name || "Assistant"}</p>
            <p>Date: ${new Date().toLocaleDateString()}</p>
            <p class="no-print"><button onclick="window.print()">Print Packing Slip</button></p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  }, [selectedOrder, currentUser]);

  const openOrderDetail = useCallback((order: OnlineOrder) => {
    setSelectedOrder(order);
    setDetailOpen(true);
  }, []);

  const closeOrderDetail = useCallback(() => {
    setDetailOpen(false);
    setSelectedOrder(null);
  }, []);

  const getStatusColor = (status: OnlineOrderStatus) => STATUS_COLORS[status];
  const getStatusIcon = (status: OnlineOrderStatus) => STATUS_ICONS[status];
  const getStatusLabel = (status: OnlineOrderStatus) => ONLINE_ORDER_STATUS_LABELS[status];

  // Compute filtered and paginated orders before early return
  const filteredOrders = orders.filter((order) => {
    if (!["approved", "preparing", "ready", "assigned", "on-delivery", "delivered", "completed"].includes(order.status)) return false;
    if (activeTab !== "all" && order.status !== activeTab) return false;
    if (statusFilter !== "all" && order.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (
        !order.orderNumber.toLowerCase().includes(q) &&
        !order.customerName.toLowerCase().includes(q) &&
        !order.customerEmail.toLowerCase().includes(q) &&
        !order.customerPhone.includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const paginatedOrders = filteredOrders.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Early return for skeleton loading (after all hooks and computed values)
  if (!orderHydrated) {
    return null;
  }

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="px-4 py-3 border-t flex items-center justify-center gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(1)}
          disabled={page === 1}
          aria-label="First page"
        >
          <ChevronLeft className="w-4 h-4" />
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          let pageNum: number;
          if (totalPages <= 5) {
            pageNum = i + 1;
          } else if (page <= 3) {
            pageNum = i + 1;
          } else if (page >= totalPages - 2) {
            pageNum = totalPages - 4 + i;
          } else {
            pageNum = page - 2 + i;
          }
          return (
            <Button
              key={pageNum}
              variant={page === pageNum ? "default" : "outline"}
              size="sm"
              className="w-8 h-8"
              onClick={() => setPage(pageNum)}
            >
              {pageNum}
            </Button>
          );
        })}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(totalPages)}
          disabled={page === totalPages}
          aria-label="Last page"
        >
          <ChevronRight className="w-4 h-4" />
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Online Orders</h1>
          <p className="text-muted-foreground">Prepare approved orders for delivery/pickup</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orders.filter((o) => o.status === "approved").length}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Package className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orders.filter((o) => o.status === "preparing").length}</p>
                <p className="text-sm text-muted-foreground">Preparing</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Truck className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orders.filter((o) => o.status === "ready").length}</p>
                <p className="text-sm text-muted-foreground">Ready for Delivery</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orders.filter((o) => ["delivered", "completed"].includes(o.status)).length}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search orders (number, customer, email, phone)..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v: string) => { setStatusFilter(v as OnlineOrderStatus | "all"); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="preparing">Preparing</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="on-delivery">On Delivery</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { setSearchQuery(""); setStatusFilter("all"); setPage(1); }}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for quick status filtering */}
      <Tabs value={activeTab} onValueChange={(v: string) => { setActiveTab(v as "all" | "approved" | "preparing" | "ready"); setPage(1); }} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all">All ({filteredOrders.length})</TabsTrigger>
          <TabsTrigger value="approved">Approved ({orders.filter((o) => o.status === "approved").length})</TabsTrigger>
          <TabsTrigger value="preparing">Preparing ({orders.filter((o) => o.status === "preparing").length})</TabsTrigger>
          <TabsTrigger value="ready">Ready ({orders.filter((o) => o.status === "ready").length})</TabsTrigger>
        </TabsList>

        {/* Orders Table */}
        <TabsContent value={activeTab}>
          <Card>
            <CardContent className="p-0">
              {paginatedOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium">No orders to prepare</h3>
                  <p className="text-muted-foreground">Approved orders will appear here for preparation.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-36">Order #</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="w-40">Status</TableHead>
                        <TableHead className="w-36 text-right">Items</TableHead>
                        <TableHead className="w-40 text-right">Total</TableHead>
                        <TableHead className="w-40">Date</TableHead>
                        <TableHead className="w-32">Payment</TableHead>
                        <TableHead className="w-24 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedOrders.map((order) => (
                        <TableRow key={order.id} onClick={() => openOrderDetail(order)} className="cursor-pointer hover:bg-muted/50">
                          <TableCell className="font-mono font-medium">{order.orderNumber}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{order.customerName}</p>
                              <p className="text-xs text-muted-foreground">{order.customerEmail || order.customerPhone}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(order.status)} variant="outline">
                              {getStatusIcon(order.status)}
                              {getStatusLabel(order.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">{order.items.length}</TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(order.totalAmount)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={order.paymentStatus === "paid" ? "bg-green-50 text-green-700" : ""}>
                              {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
                              {order.paymentStatus !== "paid" && <span className="ml-1 text-xs">({order.paymentStatus})</span>}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openOrderDetail(order); }} aria-label="View order details">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Pagination */}
              {renderPagination()}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Order Prep Dialog */}
      {selectedOrder && (
        <OrderPrepDialog
          order={selectedOrder}
          open={detailOpen}
          onOpenChange={closeOrderDetail}
          onUpdateStatus={handleStatusUpdate}
          onPrintPackingSlip={handlePrintPackingSlip}
        />
      )}
    </div>
  );
}

export default function AssistantOnlineOrders() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-4 bg-muted rounded w-1/3" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
        </div>
        <div className="h-48 bg-muted rounded" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <AssistantOnlineOrdersContent />
    </Suspense>
  );
}