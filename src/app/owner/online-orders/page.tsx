"use client";

import { useState, useCallback, useEffect, useRef, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useOrders, useOrdersRequiringApproval, useOrderActions, useOrderStoreHydrated } from "@/lib/store/useOrderStore";
import { useProductStoreHydrated } from "@/lib/store/useProductStore";
import { useInventoryStoreHydrated } from "@/lib/store/useInventoryStore";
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

interface OrderDetailDialogProps {
  order: OnlineOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApprove: (adjustments?: { itemId: string; quantity: number }[]) => void;
  onReject: (reason: string) => void;
  onAdjust: (adjustments: { itemId: string; quantity: number }[]) => void;
}

function OrderDetailDialog({ order, open, onOpenChange, onApprove, onReject, onAdjust }: OrderDetailDialogProps) {
  const { currentUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<"details" | "items" | "actions">("details");
  const [adjustments, setAdjustments] = useState<Record<string, number>>({});
  const [rejectReason, setRejectReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initializedRef = useRef(false);

  useEffect(() => {
    if (!order || initializedRef.current) return;
    initializedRef.current = true;

    const initial: Record<string, number> = {};
    order.items.forEach((item: OnlineOrderItem) => {
      initial[item.id] = item.quantity;
    });
    setAdjustments(initial);
  }, [order]);

  const handleApprove = async () => {
    if (!order || !currentUser) return;
    setIsSubmitting(true);
    try {
      const hasAdjustments = Object.entries(adjustments).some(([id, qty]) => {
        const item = order.items.find((i: OnlineOrderItem) => i.id === id);
        return item && item.quantity !== qty && qty > 0;
      });

      if (hasAdjustments) {
        const adjArray = Object.entries(adjustments)
          .filter(([id, qty]) => {
            const item = order.items.find((i: OnlineOrderItem) => i.id === id);
            return item && item.quantity !== qty && qty > 0;
          })
          .map(([id, qty]) => ({ itemId: id, quantity: qty }));
        onApprove(adjArray);
      } else {
        onApprove([]);
      }
      onOpenChange(false);
      toast({ title: "Order approved", description: `${order.orderNumber} has been approved.` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!order || !currentUser || !rejectReason.trim()) return;
    setIsSubmitting(true);
    try {
      onReject(rejectReason.trim());
      onOpenChange(false);
      toast({ title: "Order rejected", description: `${order.orderNumber} has been rejected.` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdjust = async () => {
    if (!order || !currentUser) return;
    setIsSubmitting(true);
    try {
      const adjArray = Object.entries(adjustments)
        .filter(([id, qty]) => {
          const item = order.items.find((i: OnlineOrderItem) => i.id === id);
          return item && item.quantity !== qty && qty > 0;
        })
        .map(([id, qty]) => ({ itemId: id, quantity: qty }));

      if (adjArray.length === 0) {
        toast({ title: "No changes", description: "No quantity adjustments were made." });
        return;
      }

      onAdjust(adjArray);
      onOpenChange(false);
      toast({ title: "Order adjusted", description: `${order.orderNumber} quantities updated.` });
    } finally {
      setIsSubmitting(false);
    }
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

        <Tabs value={activeTab} onValueChange={(v: string) => setActiveTab(v as "details" | "items" | "actions")} className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="items">Items ({order.items.length})</TabsTrigger>
            <TabsTrigger value="actions">Actions</TabsTrigger>
          </TabsList>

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
              {order.rejectedAt && (
                <div>
                  <Label className="text-xs text-muted-foreground">Rejected</Label>
                  <p>{formatDateTime(order.rejectedAt)} by {order.rejectedBy}</p>
                  <p className="text-sm text-destructive">{order.rejectionReason}</p>
                </div>
              )}
              {order.expiresAt && (
                <div>
                  <Label className="text-xs text-muted-foreground">Expires</Label>
                  <p className={new Date(order.expiresAt) < new Date() ? "text-destructive" : ""}>
                    {formatDateTime(order.expiresAt)}
                  </p>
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

            {order.billingAddress && order.billingAddress.id !== order.shippingAddress?.id && (
              <div className="p-4 bg-muted/50 rounded-lg">
                <Label className="text-xs text-muted-foreground">Billing Address</Label>
                <address className="not-italic">
                  <p>{order.billingAddress.recipientName}</p>
                  <p>{order.billingAddress.addressLine1}</p>
                  {order.billingAddress.addressLine2 && <p>{order.billingAddress.addressLine2}</p>}
                  <p>{order.billingAddress.city}, {order.billingAddress.province} {order.billingAddress.postalCode || ""}</p>
                </address>
              </div>
            )}
          </TabsContent>

          {/* Items Tab */}
          <TabsContent value="items" className="space-y-4">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Reserved</TableHead>
                    <TableHead className="text-right">Delivered</TableHead>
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
                        <Badge variant="outline" className="bg-blue-50 text-blue-700">
                          {item.reservedQuantity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className={item.deliveredQuantity > 0 ? "bg-green-50 text-green-700" : "bg-muted text-muted-foreground"}>
                          {item.deliveredQuantity}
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
            {order.status === "pending" && (
              <div className="space-y-4">
                <Alert>
                  <AlertDescription>
                    This order is pending approval. Review the items and stock availability before approving.
                    <strong> Approving will confirm the stock reservation.</strong>
                  </AlertDescription>
                </Alert>

                <div>
                  <Label className="block text-sm font-medium mb-2">Adjust Quantities (Optional)</Label>
                  <p className="text-sm text-muted-foreground mb-2">Modify quantities if needed. Set to 0 to remove item. Changes will re-validate stock availability.</p>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {order.items.map((item: OnlineOrderItem) => (
                      <div key={item.id} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{item.productName}</p>
                          <p className="text-xs text-muted-foreground">{item.variationName || item.sku}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`qty-${item.id}`} className="text-sm">Qty:</Label>
                          <Input
                            id={`qty-${item.id}`}
                            type="number"
                            min="0"
                            max={999}
                            value={adjustments[item.id] || item.quantity}
                            onChange={(e) => setAdjustments((prev) => ({ ...prev, [item.id]: parseInt(e.target.value) || 0 }))}
                            className="w-24"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="destructive"
                    onClick={() => {
                      const reason = prompt("Enter rejection reason:");
                      if (reason !== null && reason.trim()) {
                        setRejectReason(reason.trim());
                        handleReject();
                      }
                    }}
                    disabled={isSubmitting}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                  <Button
                    onClick={handleApprove}
                    disabled={isSubmitting}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {isSubmitting ? "Approving..." : "Approve Order"}
                  </Button>
                </div>
              </div>
            )}

            {["approved", "preparing"].includes(order.status) && (
              <div className="space-y-4">
                <Alert>
                  <AlertDescription>
                    Order is <strong>{getStatusLabel(order.status)}</strong>. You can adjust quantities if stock levels have changed.
                  </AlertDescription>
                </Alert>

                <div>
                  <Label className="block text-sm font-medium mb-2">Adjust Quantities</Label>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {order.items.map((item: OnlineOrderItem) => (
                      <div key={item.id} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{item.productName}</p>
                          <p className="text-xs text-muted-foreground">{item.variationName || item.sku}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`adj-${item.id}`} className="text-sm">Qty:</Label>
                          <Input
                            id={`adj-${item.id}`}
                            type="number"
                            min="0"
                            max={999}
                            value={adjustments[item.id] || item.quantity}
                            onChange={(e) => setAdjustments((prev) => ({ ...prev, [item.id]: parseInt(e.target.value) || 0 }))}
                            className="w-24"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={handleAdjust}
                    disabled={isSubmitting}
                  >
                    <Edit3 className="w-4 h-4 mr-2" />
                    {isSubmitting ? "Adjusting..." : "Save Adjustments"}
                  </Button>
                </div>
              </div>
            )}

            {order.status === "rejected" && (
              <Alert variant="destructive">
                <AlertDescription>
                  This order was rejected. Reason: {order.rejectionReason}
                </AlertDescription>
              </Alert>
            )}

            {order.status === "cancelled" && (
              <Alert variant="destructive">
                <AlertDescription>
                  This order was cancelled. Reason: {order.cancellationReason}
                </AlertDescription>
              </Alert>
            )}

            {order.status === "expired" && (
              <Alert>
                <AlertDescription>
                  This order expired automatically after the pending period elapsed. Stock has been released.
                </AlertDescription>
              </Alert>
            )}

            {["ready", "assigned", "on-delivery", "delivered", "completed"].includes(order.status) && (
              <Alert>
                <AlertDescription>
                  Order is <strong>{getStatusLabel(order.status)}</strong>. No further actions available from this screen.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function OwnerOnlineOrdersContent() {
  const orderHydrated = useOrderStoreHydrated();
  const productHydrated = useProductStoreHydrated();
  const inventoryHydrated = useInventoryStoreHydrated();

  const [isHydrated, setIsHydrated] = useState(false);

  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    if (orderHydrated && productHydrated && inventoryHydrated) {
      initializedRef.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsHydrated(true);
    }
  }, [orderHydrated, productHydrated, inventoryHydrated]);

  const { currentUser } = useAuthStore();
  const orders = useOrders({});
  const pendingOrders = useOrdersRequiringApproval();
  const actions = useOrderActions();

  const [activeTab, setActiveTab] = useState<"all" | "pending" | "approved" | "preparing" | "ready" | "completed" | "cancelled">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OnlineOrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OnlineOrder | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const filteredOrders = orders.filter((order) => {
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

  const handleApprove = useCallback((adjustments?: { itemId: string; quantity: number }[]) => {
    if (selectedOrder && currentUser) {
      actions.approveOrder(selectedOrder.id, currentUser.id, currentUser.name, adjustments);
    }
  }, [selectedOrder, currentUser, actions]);

  const handleReject = useCallback((reason: string) => {
    if (selectedOrder && currentUser) {
      actions.rejectOrder(selectedOrder.id, currentUser.id, currentUser.name, reason);
    }
  }, [selectedOrder, currentUser, actions]);

  const handleAdjust = useCallback((adjustments: { itemId: string; quantity: number }[]) => {
    if (selectedOrder && currentUser) {
      actions.adjustOrder(selectedOrder.id, currentUser.id, currentUser.name, adjustments);
    }
  }, [selectedOrder, currentUser, actions]);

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

  if (!isHydrated) {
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
          <p className="text-muted-foreground">Manage customer online orders and approvals</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingOrders.length}</p>
                <p className="text-sm text-muted-foreground">Pending Approval</p>
              </div>
            </div>
          </CardContent>
        </Card>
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
                <p className="text-2xl font-bold">{orders.filter((o) => ["ready", "assigned", "on-delivery"].includes(o.status)).length}</p>
                <p className="text-sm text-muted-foreground">Out for Delivery</p>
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
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="preparing">Preparing</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="on-delivery">On Delivery</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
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
      <Tabs value={activeTab} onValueChange={(v: string) => { setActiveTab(v as "all" | "pending" | "approved" | "preparing" | "ready" | "completed" | "cancelled"); setPage(1); }} className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="all">All ({orders.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({orders.filter((o) => o.status === "pending").length})</TabsTrigger>
          <TabsTrigger value="approved">Approved ({orders.filter((o) => o.status === "approved").length})</TabsTrigger>
          <TabsTrigger value="preparing">Preparing ({orders.filter((o) => o.status === "preparing").length})</TabsTrigger>
          <TabsTrigger value="ready">Ready ({orders.filter((o) => o.status === "ready").length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({orders.filter((o) => ["delivered", "completed"].includes(o.status)).length})</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled ({orders.filter((o) => ["cancelled", "rejected", "expired"].includes(o.status)).length})</TabsTrigger>
        </TabsList>

        {/* Orders Table */}
        <TabsContent value={activeTab}>
          <Card>
            <CardContent className="p-0">
              {paginatedOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium">No orders found</h3>
                  <p className="text-muted-foreground">Try adjusting your filters or search query.</p>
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

      {/* Order Detail Dialog */}
      {selectedOrder && (
        <OrderDetailDialog
          order={selectedOrder}
          open={detailOpen}
          onOpenChange={closeOrderDetail}
          onApprove={handleApprove}
          onReject={handleReject}
          onAdjust={handleAdjust}
        />
      )}
    </div>
  );
}

export default function OwnerOnlineOrders() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-4 bg-muted rounded w-1/3" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
        </div>
        <div className="h-48 bg-muted rounded" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <OwnerOnlineOrdersContent />
    </Suspense>
  );
}