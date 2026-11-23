"use client";

import { useState, useMemo } from "react";
import { useSupplierStore, useSuppliers } from "@/lib/store/useSupplierStore";
import { useProductStore } from "@/lib/store/useProductStore";
import { formatCurrency } from "@/lib/utils";
import { useShallow } from "zustand/react/shallow";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Plus, Trash2 } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { PurchaseOrder, PurchaseOrderItem } from "@/types/entities";
import { toast } from "@/components/ui/use-toast";

interface PurchaseOrderDialogProps {
  purchaseOrder?: PurchaseOrder;
  preselectedSupplierId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const TAX_RATE = 0.12; // 12% VAT

export function PurchaseOrderDialog({
  purchaseOrder,
  preselectedSupplierId,
  open,
  onOpenChange,
  onSuccess,
}: PurchaseOrderDialogProps) {
  const { createPurchaseOrder, updatePurchaseOrder } = useSupplierStore();
  const suppliers = useSuppliers({ status: "active" });
  const products = useProductStore(useShallow((state) => state.getProducts({ status: "active" })));
  const isEditing = !!purchaseOrder;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    supplierId: purchaseOrder?.supplierId || preselectedSupplierId || "",
    expectedDeliveryDate: purchaseOrder?.expectedDeliveryDate || "",
    deliveryAddress: purchaseOrder?.deliveryAddress || "RCS Warehouse, Km 18 East Service Road, Parañaque",
    notes: purchaseOrder?.notes || "",
    discountAmount: purchaseOrder?.discountAmount || 0,
    items: purchaseOrder?.items?.map((item) => ({
      ...item,
      id: item.id,
      totalPrice: item.quantity * item.unitPrice,
    })) || [],
  });

  // Filter products that the selected supplier provides
  const availableProducts = useMemo(() => {
    if (!formData.supplierId) return products;
    return products.filter((p) => p.supplierIds.includes(formData.supplierId));
  }, [formData.supplierId, products]);

  const selectedSupplier = suppliers.find((s) => s.id === formData.supplierId);

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const taxAmount = (subtotal - formData.discountAmount) * TAX_RATE;
    const totalAmount = subtotal - formData.discountAmount + taxAmount;
    return { subtotal, taxAmount, totalAmount, discountAmount: formData.discountAmount };
  };

  const totals = calculateTotals();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierId) {
      toast({ title: "Error", description: "Please select a supplier" });
      return;
    }
    if (formData.items.length === 0) {
      toast({ title: "Error", description: "Please add at least one item" });
      return;
    }
    // Validate all items have product selected
    for (const item of formData.items) {
      if (!item.productId) {
        toast({ title: "Error", description: "All items must have a product selected" });
        return;
      }
      if (item.quantity <= 0) {
        toast({ title: "Error", description: "All quantities must be greater than 0" });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const poData = {
        supplierId: formData.supplierId,
        supplierName: selectedSupplier?.name || "",
        status: "draft" as const,
        items: formData.items.map((item) => ({
          ...item,
          totalPrice: item.quantity * item.unitPrice,
        })),
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        discountAmount: totals.discountAmount,
        totalAmount: totals.totalAmount,
        paidAmount: 0,
        balanceAmount: totals.totalAmount,
        paymentStatus: "unpaid" as const,
        expectedDeliveryDate: formData.expectedDeliveryDate || undefined,
        deliveryAddress: formData.deliveryAddress,
        notes: formData.notes,
      };

      if (isEditing) {
        updatePurchaseOrder(purchaseOrder!.id, poData);
        toast({ title: "Success", description: "Purchase order updated successfully" });
      } else {
        createPurchaseOrder(poData);
        toast({ title: "Success", description: "Purchase order created successfully" });
      }
      onSuccess?.();
      onOpenChange(false);
    } catch {
      toast({ title: "Error", description: "Failed to save purchase order" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `new-${Date.now()}`,
          productId: "",
          productName: "",
          sku: "",
          quantity: 1,
          receivedQuantity: 0,
          unitPrice: 0,
          totalPrice: 0,
          notes: "",
        },
      ],
    }));
  };

  const removeItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: keyof PurchaseOrderItem, value: string | number) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      const item = newItems[index];
      if (!item) return prev;

      const updatedItem = { ...item, [field]: value };

      // Auto-fill product details when productId changes
      if (field === "productId" && value) {
        const product = products.find((p) => p.id === value);
        if (product) {
          const variation = product.variations.find((v) => v.isDefault);
          updatedItem.productName = product.name;
          updatedItem.variationId = variation?.id;
          updatedItem.variationName = variation?.name;
          updatedItem.sku = variation?.sku || product.sku;
          updatedItem.unitPrice = variation?.price || product.basePrice;
        }
      }

      // Recalculate totalPrice when quantity or unitPrice changes
      if (field === "quantity" || field === "unitPrice") {
        updatedItem.totalPrice = Number(updatedItem.quantity) * Number(updatedItem.unitPrice);
      }

      newItems[index] = updatedItem;
      return { ...prev, items: newItems };
    });
  };

  const handleSupplierChange = (supplierId: string) => {
    setFormData((prev) => ({
      ...prev,
      supplierId,
      items: [], // Clear items when supplier changes
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Purchase Order" : "Create Purchase Order"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Supplier & Details</CardTitle>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expectedDeliveryDate">Expected Delivery Date</Label>
                  <Input
                    id="expectedDeliveryDate"
                    type="date"
                    value={formData.expectedDeliveryDate}
                    onChange={(e) => setFormData((prev) => ({ ...prev, expectedDeliveryDate: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discountAmount">Discount Amount</Label>
                  <Input
                    id="discountAmount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.discountAmount}
                    onChange={(e) => setFormData((prev) => ({ ...prev, discountAmount: parseFloat(e.target.value) || 0 }))}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="deliveryAddress">Delivery Address *</Label>
                <Input
                  id="deliveryAddress"
                  value={formData.deliveryAddress}
                  onChange={(e) => setFormData((prev) => ({ ...prev, deliveryAddress: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes for the supplier"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Items</CardTitle>
                <Button type="button" variant="outline" size="sm" onClick={addItem} disabled={!formData.supplierId}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {formData.items.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {formData.supplierId ? (
                    <p>Click &quot;Add Item&quot; to add products from this supplier</p>
                  ) : (
                    <p>Select a supplier first to see available products</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.items.map((item, index) => (
                    <div key={item.id} className="border rounded-lg p-4 bg-card space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="space-y-2">
                            <Label htmlFor={`item-product-${index}`}>Product *</Label>
                            <Select
                              value={item.productId}
                              onValueChange={(v) => updateItem(index, "productId", v)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select product" />
                              </SelectTrigger>
                              <SelectContent>
                                {availableProducts.map((product) => (
                                  <SelectItem key={product.id} value={product.id}>
                                    {product.name} - {product.sku} (₱{formatCurrency(product.basePrice)})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="space-y-2">
                              <Label htmlFor={`item-qty-${index}`}>Qty *</Label>
                              <Input
                                id={`item-qty-${index}`}
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updateItem(index, "quantity", parseInt(e.target.value) || 1)}
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor={`item-price-${index}`}>Unit Price *</Label>
                              <Input
                                id={`item-price-${index}`}
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.unitPrice}
                                onChange={(e) => updateItem(index, "unitPrice", parseFloat(e.target.value) || 0)}
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor={`item-total-${index}`}>Line Total</Label>
                              <Input
                                id={`item-total-${index}`}
                                value={formatCurrency(item.totalPrice)}
                                readOnly
                                className="bg-muted font-mono font-medium"
                              />
                            </div>
                            <div className="space-y-2 flex items-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(index)}
                                disabled={formData.items.length <= 1}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {item.variationName && (
                            <div className="text-xs text-muted-foreground">
                              Variation: {item.variationName} | SKU: {item.sku}
                            </div>
                          )}

                          <div className="space-y-2">
                            <Label htmlFor={`item-notes-${index}`}>Notes</Label>
                            <Input
                              id={`item-notes-${index}`}
                              value={item.notes || ""}
                              onChange={(e) => updateItem(index, "notes", e.target.value)}
                              placeholder="Item-specific notes"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Totals Summary */}
          <Card className="mt-4">
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-1"></div>
                <div className="space-y-2 text-right">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal ({formData.items.length} items)</span>
                    <span className="font-medium">{formatCurrency(totals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="font-medium text-green-600">-{formatCurrency(totals.discountAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax (12% VAT)</span>
                    <span className="font-medium">{formatCurrency(totals.taxAmount)}</span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between text-lg font-bold">
                    <span>Total Amount</span>
                    <span>{formatCurrency(totals.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.supplierId || formData.items.length === 0}>
              {isSubmitting ? "Saving..." : isEditing ? "Update PO" : "Create PO"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}