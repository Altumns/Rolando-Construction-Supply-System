"use client";

import { useState } from "react";
import { useSupplierStore, useSuppliers, usePurchaseOrders } from "@/lib/store/useSupplierStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { formatCurrency } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { SupplierPayment, PaymentMethod, PurchaseOrderStatus } from "@/types/entities";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants/statuses";
import { toast } from "@/components/ui/use-toast";

interface SupplierPaymentDialogProps {
  payment?: SupplierPayment;
  preselectedSupplierId?: string;
  preselectedPOId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function SupplierPaymentDialog({
  payment,
  preselectedSupplierId,
  preselectedPOId,
  open,
  onOpenChange,
  onSuccess,
}: SupplierPaymentDialogProps) {
  const { currentUser } = useAuthStore();
  const { recordSupplierPayment, updateSupplierPayment, getSupplierBalance, getPurchaseOrderBalance } = useSupplierStore();
  const suppliers = useSuppliers({ status: "active" });
  const purchaseOrders = usePurchaseOrders({ status: ["sent", "partially-received", "received"] as PurchaseOrderStatus[] });
  const isEditing = !!payment;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<{
    supplierId: string;
    purchaseOrderId: string;
    amount: number;
    method: PaymentMethod;
    referenceNumber: string;
    paymentDate: string;
    notes: string;
  }>({
    supplierId: payment?.supplierId || preselectedSupplierId || "",
    purchaseOrderId: payment?.purchaseOrderId || preselectedPOId || "",
    amount: payment?.amount || 0,
    method: (payment?.method as PaymentMethod) || "bank-transfer",
    referenceNumber: payment?.referenceNumber || "",
    paymentDate: payment?.paymentDate || new Date().toISOString().split("T")[0],
    notes: payment?.notes || "",
  });

  const selectedSupplier = suppliers.find((s) => s.id === formData.supplierId);
  const selectedPO = purchaseOrders.find((p) => p.id === formData.purchaseOrderId);

  const supplierBalance = selectedSupplier ? getSupplierBalance(selectedSupplier.id) : null;
  const poBalance = selectedPO ? getPurchaseOrderBalance(selectedPO.id) : null;

  const handleSupplierChange = (supplierId: string) => {
    setFormData((prev) => ({
      ...prev,
      supplierId,
      purchaseOrderId: "",
      amount: 0,
    }));
  };

  const handlePOChange = (poId: string) => {
    setFormData((prev) => ({
      ...prev,
      purchaseOrderId: poId,
      // Auto-fill amount with PO balance if not editing
      amount: poId && !isEditing ? getPurchaseOrderBalance(poId).balance : prev.amount,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierId) {
      toast({ title: "Error", description: "Please select a supplier" });
      return;
    }
    if (formData.amount <= 0) {
      toast({ title: "Error", description: "Amount must be greater than 0" });
      return;
    }
    if (!formData.method) {
      toast({ title: "Error", description: "Please select a payment method" });
      return;
    }

    // Validate against PO balance if linked
    if (formData.purchaseOrderId && poBalance) {
      if (formData.amount > poBalance.balance) {
        toast({
          title: "Error",
          description: `Payment amount exceeds PO balance of ${formatCurrency(poBalance.balance)}`,
        });
        return;
      }
    }

    // Validate against supplier balance
    if (supplierBalance && formData.amount > supplierBalance.balance) {
      if (!confirm(`Payment amount (${formatCurrency(formData.amount)}) exceeds supplier's outstanding balance of ${formatCurrency(supplierBalance.balance)}. Continue?`)) {
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const paymentData = {
        supplierId: formData.supplierId,
        supplierName: selectedSupplier?.name || "",
        purchaseOrderId: formData.purchaseOrderId || undefined,
        poNumber: selectedPO?.poNumber,
        amount: formData.amount,
        method: formData.method as PaymentMethod,
        referenceNumber: formData.referenceNumber || undefined,
        paymentDate: formData.paymentDate,
        notes: formData.notes || undefined,
        recordedBy: currentUser?.id || "user-owner-1",
        recordedByName: currentUser?.name || "Rolando Santos",
      };

      if (isEditing) {
        updateSupplierPayment(payment!.id, paymentData);
        toast({ title: "Success", description: "Payment updated successfully" });
      } else {
        recordSupplierPayment(paymentData);
        toast({ title: "Success", description: "Payment recorded successfully" });
      }
      onSuccess?.();
      onOpenChange(false);
    } catch {
      toast({ title: "Error", description: "Failed to record payment" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Payment" : "Record Supplier Payment"}</DialogTitle>
          <DialogDescription>
            Record a payment to a supplier, optionally linked to a purchase order
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Payment Details</CardTitle>
                <SimulatedBadge label="Prototype Data" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="supplierId">Supplier *</Label>
                <Select value={formData.supplierId} onValueChange={handleSupplierChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.id}>
                        {supplier.name} ({supplier.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedSupplier && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-4 pb-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Outstanding Balance</span>
                        <p className="font-bold text-destructive">{formatCurrency(supplierBalance?.balance || 0)}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Total Purchases</span>
                        <p className="font-medium">{formatCurrency(supplierBalance?.totalPurchases || 0)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-2">
                <Label htmlFor="purchaseOrderId">Purchase Order (Optional)</Label>
                <Select value={formData.purchaseOrderId} onValueChange={handlePOChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Link to a purchase order (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">— No PO Link (General Payment) —</SelectItem>
                    {purchaseOrders
                      .filter((po) => !formData.supplierId || po.supplierId === formData.supplierId)
                      .map((po) => (
                        <SelectItem key={po.id} value={po.id}>
                          {po.poNumber} - {po.supplierName} (Balance: {formatCurrency(getPurchaseOrderBalance(po.id).balance)})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedPO && (
                <Card className="bg-muted/50 border-blue-200">
                  <CardContent className="pt-4 pb-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">PO Total</span>
                        <p className="font-medium">{formatCurrency(selectedPO.totalAmount)}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Paid</span>
                        <p className="font-medium text-green-600">{formatCurrency(selectedPO.paidAmount)}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Balance</span>
                        <p className="font-bold text-destructive">{formatCurrency(poBalance?.balance || 0)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₱</span>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData((prev) => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                    className="pl-7"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="method">Payment Method *</Label>
                <Select value={formData.method} onValueChange={(v) => setFormData((prev) => ({ ...prev, method: v as PaymentMethod }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.entries(PAYMENT_METHOD_LABELS) as [PaymentMethod, string][]).map(([method, label]) => (
                      <SelectItem key={method} value={method}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="referenceNumber">Reference Number</Label>
                <Input
                  id="referenceNumber"
                  value={formData.referenceNumber}
                  onChange={(e) => setFormData((prev) => ({ ...prev, referenceNumber: e.target.value }))}
                  placeholder="Check number, transaction ID, etc."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentDate">Payment Date *</Label>
                <Input
                  id="paymentDate"
                  type="date"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, paymentDate: e.target.value }))}
                  max={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes about this payment"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : isEditing ? "Update Payment" : "Record Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}