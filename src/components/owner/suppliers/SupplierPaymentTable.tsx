"use client";

import { useSupplierStore, useSupplierPayments, useSuppliers, usePurchaseOrders } from "@/lib/store/useSupplierStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { formatCurrency, formatDate } from "@/lib/utils";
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
import { Search, Plus, Eye, MoreHorizontal, DollarSign, FileText } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants/statuses";

export function SupplierPaymentTable() {
  const supplierPayments = useSupplierPayments();
  const _getSupplierBalance = useSupplierStore((state) => state.getSupplierBalance);
  const _getPurchaseOrderBalance = useSupplierStore((state) => state.getPurchaseOrderBalance);
  const suppliers = useSuppliers({ status: "active" });
  const purchaseOrders = usePurchaseOrders();
  const { can } = usePermissions();
  const canRecordPayment = can("record_supplier_payments");

  const getPaymentMethodLabel = (method: string) => {
    return PAYMENT_METHOD_LABELS[method as keyof typeof PAYMENT_METHOD_LABELS] || method;
  };

  const getSupplierName = (supplierId: string) => {
    return suppliers.find((s) => s.id === supplierId)?.name || "Unknown Supplier";
  };

  const getPONumber = (poId?: string) => {
    if (!poId) return "—";
    return purchaseOrders.find((p) => p.id === poId)?.poNumber || "Unknown PO";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Supplier Payments</h2>
          <p className="text-muted-foreground">{supplierPayments.length} payment records</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
          {canRecordPayment && (
            <Button asChild>
              <a href="/owner/supplier-payments/new">
                <Plus className="w-4 h-4 mr-2" />
                Record Payment
              </a>
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle>Payment History</CardTitle>
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search payments..."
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
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Supplier</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">PO Number</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Method</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Amount</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Reference</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Recorded By</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {supplierPayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-muted-foreground">
                      No payment records found.
                    </td>
                  </tr>
                ) : (
                  supplierPayments.map((payment) => (
                    <tr key={payment.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                      <td className="p-3 text-sm">{formatDate(payment.paymentDate)}</td>
                      <td className="p-3">
                        <p className="font-medium">{payment.supplierName || getSupplierName(payment.supplierId)}</p>
                      </td>
                      <td className="p-3 text-sm font-mono">{getPONumber(payment.purchaseOrderId)}</td>
                      <td className="p-3">
                        <Badge variant="outline">{getPaymentMethodLabel(payment.method)}</Badge>
                      </td>
                      <td className="p-3 text-right font-medium text-green-600">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="p-3 text-sm">
                        {payment.referenceNumber ? (
                          <span className="font-mono">{payment.referenceNumber}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-3 text-sm">{payment.recordedByName}</td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <a href={`/owner/supplier-payments/${payment.id}`}>
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </a>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                              <a href={`/owner/suppliers/${payment.supplierId}`}>
                                <DollarSign className="w-4 h-4 mr-2" />
                                View Supplier Balance
                              </a>
                            </DropdownMenuItem>
                            {payment.purchaseOrderId && (
                              <DropdownMenuItem asChild>
                                <a href={`/owner/purchase-orders/${payment.purchaseOrderId}`}>
                                  <FileText className="w-4 h-4 mr-2" />
                                  View Purchase Order
                                </a>
                              </DropdownMenuItem>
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