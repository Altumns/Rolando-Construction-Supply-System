"use client";

import { usePurchaseOrders } from "@/lib/store/useSupplierStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PurchaseOrder } from "@/types/entities";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { FileText, Search, Plus, Eye, Truck, CreditCard, MoreHorizontal, AlertTriangle } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

interface PurchaseOrderTableProps {
  onReceiveClick?: (po: PurchaseOrder) => void;
}

export function PurchaseOrderTable({ onReceiveClick }: PurchaseOrderTableProps) {
  const purchaseOrders = usePurchaseOrders();
  const { can } = usePermissions();
  const canCreatePO = can("create_purchase_orders");
  const canManagePO = can("manage_purchase_orders");
  const canReceivePO = can("receive_purchase_orders");
  const canViewPayments = can("view_supplier_payments");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="gray">Draft</Badge>;
      case "sent":
        return <Badge variant="info">Sent</Badge>;
      case "partially-received":
        return <Badge variant="warning">Partially Received</Badge>;
      case "received":
        return <Badge variant="success">Received</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge variant="success">Paid</Badge>;
      case "partially-paid":
        return <Badge variant="warning">Partial</Badge>;
      case "unpaid":
        return <Badge variant="destructive">Unpaid</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDateForDisplay = (dateStr?: string) => {
    if (!dateStr) return "—";
    return formatDate(dateStr);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Purchase Orders</h2>
          <p className="text-muted-foreground">{purchaseOrders.length} total orders</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
          {canCreatePO && (
            <Button asChild>
              <a href="/owner/purchase-orders/new">
                <Plus className="w-4 h-4 mr-2" />
                Create PO
              </a>
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle>Purchase Order List</CardTitle>
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search POs..."
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">PO Number</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Supplier</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Expected Delivery</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Total Amount</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">PO Status</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Payment Status</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-muted-foreground">
                      No purchase orders found.
                    </td>
                  </tr>
                ) : (
                  purchaseOrders.map((po) => (
                    <tr key={po.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                      <td className="p-3 font-mono text-sm">{po.poNumber}</td>
                      <td className="p-3">
                        <p className="font-medium">{po.supplierName}</p>
                        <p className="text-xs text-muted-foreground">{po.items.length} item(s)</p>
                      </td>
                      <td className="p-3 text-sm">{formatDateForDisplay(po.createdAt)}</td>
                      <td className="p-3 text-sm">{formatDateForDisplay(po.expectedDeliveryDate)}</td>
                      <td className="p-3 text-right font-medium">{formatCurrency(po.totalAmount)}</td>
                      <td className="p-3">{getStatusBadge(po.status)}</td>
                      <td className="p-3">{getPaymentStatusBadge(po.paymentStatus)}</td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <a href={`/owner/purchase-orders/${po.id}`}>
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </a>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {po.status === "draft" && canManagePO && (
                              <>
                                <DropdownMenuItem asChild>
                                  <a href={`/owner/purchase-orders/${po.id}/edit`}>
                                    <FileText className="w-4 h-4 mr-2" />
                                    Edit
                                  </a>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    if (confirm(`Send PO ${po.poNumber} to supplier?`)) {
                                      alert("Send PO functionality - implement with store action");
                                    }
                                  }}
                                >
                                  <FileText className="w-4 h-4 mr-2" />
                                  Send to Supplier
                                </DropdownMenuItem>
                              </>
                            )}
                            {po.status === "sent" && canReceivePO && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => onReceiveClick?.(po)}
                                >
                                  <Truck className="w-4 h-4 mr-2" />
                                  Receive Items
                                </DropdownMenuItem>
                              </>
                            )}
                            {po.status === "partially-received" && canReceivePO && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => onReceiveClick?.(po)}
                                >
                                  <Truck className="w-4 h-4 mr-2" />
                                  Receive More
                                </DropdownMenuItem>
                              </>
                            )}
                            {po.paymentStatus !== "paid" && canViewPayments && (
                              <>
                                <DropdownMenuItem asChild>
                                  <a href={`/owner/supplier-payments?po=${po.id}`}>
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    Record Payment
                                  </a>
                                </DropdownMenuItem>
                              </>
                            )}
                            {po.status !== "cancelled" && po.status !== "received" && canManagePO && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => {
                                    if (confirm(`Cancel PO ${po.poNumber}? This cannot be undone.`)) {
                                      alert("Cancel PO functionality - implement with store action");
                                    }
                                  }}
                                  className="text-destructive"
                                >
                                  <AlertTriangle className="w-4 h-4 mr-2" />
                                  Cancel PO
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}