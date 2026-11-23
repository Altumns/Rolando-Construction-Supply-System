"use client";

import { useState } from "react";
import { useSupplierStore } from "@/lib/store/useSupplierStore";
import { useProductStore } from "@/lib/store/useProductStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { cn, formatNumber } from "@/lib/utils";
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
import { Package, Minus, Plus, CheckCircle, Loader2 } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { PurchaseOrder } from "@/types/entities";
import { toast } from "@/components/ui/use-toast";

interface ReceiveItemsDialogProps {
  purchaseOrder: PurchaseOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ReceiveItemsDialog({ purchaseOrder, open, onOpenChange, onSuccess }: ReceiveItemsDialogProps) {
  const { currentUser } = useAuthStore();
  const { receivePurchaseOrderItems } = useSupplierStore();
  const { getProduct } = useProductStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receivedItems, setReceivedItems] = useState<Record<string, number>>({});
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  // Guard: purchaseOrder might be null during initial render
  if (!purchaseOrder) {
    return null;
  }

  // Initialize received quantities from PO items that haven't been fully received
  const itemsToReceive = purchaseOrder.items.filter((item) => item.receivedQuantity < item.quantity);

  const handleReceive = async () => {
    // Validate at least one item has quantity > 0
    const itemsToSubmit = purchaseOrder.items
      .map((item) => ({
        ...item,
        receiveQty: receivedItems[item.id] || 0,
      }))
      .filter((item) => item.receiveQty > 0);

    if (itemsToSubmit.length === 0) {
      toast({ title: "Error", description: "Please enter quantities to receive" });
      return;
    }

    // Validate quantities don't exceed ordered
    for (const item of itemsToSubmit) {
      if (item.receiveQty > item.quantity - item.receivedQuantity) {
        toast({
          title: "Error",
          description: `Cannot receive more than ordered for ${item.productName}. Remaining: ${item.quantity - item.receivedQuantity}`,
        });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      receivePurchaseOrderItems({
        purchaseOrderId: purchaseOrder.id,
        items: itemsToSubmit.map((item) => ({
          productId: item.productId,
          quantity: item.receiveQty,
          variationId: item.variationId,
        })),
        deliveryDate,
        receivedBy: currentUser?.id || "user-owner-1",
        receivedByName: currentUser?.name || "Rolando Santos",
        notes,
        photos,
      });

      toast({ title: "Success", description: "Items received and inventory updated" });
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to receive items",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuantityChange = (itemId: string, value: string) => {
    const qty = parseInt(value) || 0;
    const item = purchaseOrder.items.find((i) => i.id === itemId);
    if (!item) return;

    const maxQty = item.quantity - item.receivedQuantity;
    const clampedQty = Math.max(0, Math.min(qty, maxQty));

    setReceivedItems((prev) => ({ ...prev, [itemId]: clampedQty }));
  };

  const incrementQty = (itemId: string) => {
    const item = purchaseOrder.items.find((i) => i.id === itemId);
    if (!item) return;
    const current = receivedItems[itemId] || 0;
    const maxQty = item.quantity - item.receivedQuantity;
    if (current < maxQty) {
      setReceivedItems((prev) => ({ ...prev, [itemId]: current + 1 }));
    }
  };

  const decrementQty = (itemId: string) => {
    const current = receivedItems[itemId] || 0;
    if (current > 0) {
      setReceivedItems((prev) => ({ ...prev, [itemId]: current - 1 }));
    }
  };

  const receiveAll = (itemId: string) => {
    const item = purchaseOrder.items.find((i) => i.id === itemId);
    if (!item) return;
    const remaining = item.quantity - item.receivedQuantity;
    setReceivedItems((prev) => ({ ...prev, [itemId]: remaining }));
  };

  const receiveAllItems = () => {
    const newReceived: Record<string, number> = {};
    purchaseOrder.items.forEach((item) => {
      const remaining = item.quantity - item.receivedQuantity;
      if (remaining > 0) {
        newReceived[item.id] = remaining;
      }
    });
    setReceivedItems(newReceived);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Receive Items for {purchaseOrder.poNumber}</DialogTitle>
          <DialogDescription>
            Supplier: {purchaseOrder.supplierName} | Status: {purchaseOrder.status}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Delivery Details</CardTitle>
                <SimulatedBadge label="Prototype Data" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="deliveryDate">Delivery Date *</Label>
                  <Input
                    id="deliveryDate"
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Received By</Label>
                  <Input value={currentUser?.name || "Rolando Santos"} readOnly className="bg-muted" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Delivery Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notes about this delivery (condition, discrepancies, etc.)"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Photos (Optional)</Label>
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      const newPhotos = files.map((f) => URL.createObjectURL(f));
                      setPhotos((prev) => [...prev, ...newPhotos]);
                    }}
                    className="text-sm"
                  />
                  {photos.length > 0 && (
                    <span className="text-sm text-muted-foreground">
                      {photos.length} photo(s) attached
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Items to Receive</CardTitle>
            </CardHeader>
            <CardContent>
              {itemsToReceive.length === 0 ? (
                <div className="text-center py-8 text-green-600">
                  <CheckCircle className="w-12 h-12 mx-auto mb-2" />
                  <p>All items have been fully received for this PO.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {itemsToReceive.map((item) => {
                    const _product = getProduct(item.productId);
                    const remaining = item.quantity - item.receivedQuantity;
                    const received = receivedItems[item.id] || 0;
                    const isFullyReceived = received >= remaining;

                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "border rounded-lg p-4 space-y-3",
                          isFullyReceived && "bg-green-50 border-green-200"
                        )}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <Package className="w-5 h-5 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{item.productName}</p>
                                <p className="text-sm text-muted-foreground">
                                  SKU: {item.sku} | Ordered: {formatNumber(item.quantity)} | Received: {formatNumber(item.receivedQuantity)} | Remaining: {formatNumber(remaining)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4">
                              <div className="space-y-1">
                                <Label htmlFor={`receive-qty-${item.id}`} className="text-sm">
                                  Quantity to Receive *
                                </Label>
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => decrementQty(item.id)}
                                    disabled={received <= 0}
                                  >
                                    <Minus className="w-4 h-4" />
                                  </Button>
                                  <Input
                                    id={`receive-qty-${item.id}`}
                                    type="number"
                                    min="0"
                                    max={remaining}
                                    value={received}
                                    onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                                    className="w-24 text-center font-mono font-medium"
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => incrementQty(item.id)}
                                    disabled={received >= remaining}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => receiveAll(item.id)}
                                    disabled={received >= remaining}
                                    className="text-xs"
                                  >
                                    Receive All ({remaining})
                                  </Button>
                                </div>
                              </div>

                              {received > 0 && (
                                <div className="flex items-center gap-2 text-green-600">
                                  <CheckCircle className="w-4 h-4" />
                                  <span className="text-sm font-medium">
                                    Will receive: {formatNumber(received)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex justify-end pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={receiveAllItems}
                      disabled={itemsToReceive.every((item) => (receivedItems[item.id] || 0) >= item.quantity - item.receivedQuantity)}
                    >
                      Receive All Remaining
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleReceive} disabled={isSubmitting || itemsToReceive.length === 0}>
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Receive Items"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}