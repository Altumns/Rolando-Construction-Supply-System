"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useProducts } from "@/lib/store/useProductStore";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { ProductVariation } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";
import { CheckCircle } from "lucide-react";

const stockOutSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  variationId: z.string().optional(),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  reason: z.string().min(1, "Reason is required"),
  referenceId: z.string().optional(),
  referenceType: z.enum(["pos-order", "online-order", "adjustment", "stock-count", "transfer", "damage", "theft"]),
  notes: z.string().optional(),
});

type StockOutFormData = z.infer<typeof stockOutSchema>;

interface StockOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const REASON_OPTIONS = [
  { value: "pos-order", label: "POS Order" },
  { value: "online-order", label: "Online Order" },
  { value: "adjustment", label: "Adjustment" },
  { value: "stock-count", label: "Stock Count" },
  { value: "transfer", label: "Transfer Out" },
  { value: "damage", label: "Damage" },
  { value: "theft", label: "Theft/Loss" },
  { value: "other", label: "Other" },
];

export function StockOutDialog({ open, onOpenChange, onSuccess }: StockOutDialogProps) {
  const { currentUser } = useAuthStore();
  const { toast } = useToast();
  const products = useProducts({});
  const recordStockOut = useInventoryStore((state) => state.recordStockOut);

  const [_selectedProduct, setSelectedProduct] = useState<typeof products[0] | null>(null);
  const [variations, setVariations] = useState<ProductVariation[]>([]);

  const form = useForm<StockOutFormData>({
    resolver: zodResolver(stockOutSchema),
    defaultValues: {
      referenceType: "pos-order",
    },
  });

  const handleProductChange = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    setSelectedProduct(product || null);
    if (product) {
      setVariations(product.variations.filter((v) => (v.stock - v.reservedStock) > 0));
      form.setValue("variationId", "");
    } else {
      setVariations([]);
      form.setValue("variationId", "");
    }
  };

  const handleSubmit = async (data: StockOutFormData) => {
    try {
      if (!currentUser) {
        toast({
          title: "Error",
          description: "No authenticated user found",
          variant: "destructive",
        });
        return;
      }

      // Validate available stock before submitting
      const product = products.find((p) => p.id === data.productId);
      const variation = data.variationId
        ? product?.variations.find((v) => v.id === data.variationId)
        : product?.variations.find((v) => v.isDefault);

      if (!variation) {
        toast({
          title: "Error",
          description: "Variation not found",
          variant: "destructive",
        });
        return;
      }

      const availableStock = variation.stock - variation.reservedStock;
      if (availableStock < data.quantity) {
        toast({
          title: "Error",
          description: `Insufficient stock. Available: ${availableStock}`,
          variant: "destructive",
        });
        return;
      }

      recordStockOut({
        ...data,
        performedBy: currentUser.id,
        performedByName: currentUser.name,
      });

      toast({
        title: "Success",
        description: "Stock out recorded successfully",
      });

      form.reset({ referenceType: "pos-order" });
      setSelectedProduct(null);
      setVariations([]);
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to record stock out",
        variant: "destructive",
      });
    }
  };

  const getAvailableStock = (variationId: string) => {
    const variation = variations.find((v) => v.id === variationId);
    if (!variation) return 0;
    return variation.stock - variation.reservedStock;
  };

  /* eslint-disable react-hooks/incompatible-library -- RHF watch for reactive available stock */
  const watchedVariationId = form.watch("variationId");
  const availableStock = watchedVariationId ? getAvailableStock(watchedVariationId) : 0;
  /* eslint-enable react-hooks/incompatible-library */

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Record Stock Out</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          {/* Product Selector - only products with available stock > 0 */}
          <div className="space-y-2">
            <Label htmlFor="productId">Product *</Label>
            <Select
              value={form.watch("productId")}
              onValueChange={(value) => {
                form.setValue("productId", value);
                form.setValue("variationId", "");
                handleProductChange(value);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a product with available stock" />
              </SelectTrigger>
              <SelectContent>
                {products
                  .filter((p) => p.variations.some((v) => v.stock - v.reservedStock > 0))
                  .map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} ({product.sku})
                    </SelectItem>
                  ))}
                {products.every((p) => !p.variations.some((v) => v.stock - v.reservedStock > 0)) && (
                  <SelectItem disabled value="">
                    No products with available stock
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            {form.formState.errors.productId && (
              <p className="text-sm text-destructive">{form.formState.errors.productId.message}</p>
            )}
          </div>

          {/* Variation Selector */}
          {variations.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="variationId">Variation *</Label>
              <Select
                value={form.watch("variationId")}
                onValueChange={(value) => form.setValue("variationId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select variation" />
                </SelectTrigger>
                <SelectContent>
                  {variations.map((variation) => {
                    const available = variation.stock - variation.reservedStock;
                    return (
                      <SelectItem key={variation.id} value={variation.id} disabled={available <= 0}>
                        {variation.name} {variation.isDefault && "(Default)"} - Available: {available} (Physical: {variation.stock}, Reserved: {variation.reservedStock})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Available Stock Preview */}
          {availableStock > 0 && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-800">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Available: {availableStock}</span>
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity *</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max={availableStock || undefined}
              step="1"
              {...form.register("quantity")}
              placeholder="Enter quantity"
            />
            {form.formState.errors.quantity && (
              <p className="text-sm text-destructive">{form.formState.errors.quantity.message}</p>
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason *</Label>
            <Select
              value={form.watch("reason")}
              onValueChange={(value) => form.setValue("reason", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                {REASON_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.reason && (
              <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p>
            )}
          </div>

          {/* Reference ID */}
          <div className="space-y-2">
            <Label htmlFor="referenceId">Reference ID (Optional)</Label>
            <Input
              id="referenceId"
              {...form.register("referenceId")}
              placeholder="e.g., ORD-2024-001"
            />
          </div>

          {/* Reference Type */}
          <div className="space-y-2">
            <Label htmlFor="referenceType">Reference Type *</Label>
            <Select
              value={form.watch("referenceType")}
              onValueChange={(value) => form.setValue("referenceType", value as StockOutFormData["referenceType"])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reference type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pos-order">POS Order</SelectItem>
                <SelectItem value="online-order">Online Order</SelectItem>
                <SelectItem value="adjustment">Adjustment</SelectItem>
                <SelectItem value="stock-count">Stock Count</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
                <SelectItem value="damage">Damage</SelectItem>
                <SelectItem value="theft">Theft/Loss</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              {...form.register("notes")}
              placeholder="Additional notes..."
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting || availableStock <= 0}>
              {form.formState.isSubmitting ? "Recording..." : "Record Stock Out"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}