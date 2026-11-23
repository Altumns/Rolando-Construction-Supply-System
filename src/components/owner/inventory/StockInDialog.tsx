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

const stockInSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  variationId: z.string().optional(),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  reason: z.string().min(1, "Reason is required"),
  referenceId: z.string().optional(),
  referenceType: z.enum(["purchase-order", "adjustment", "stock-count", "transfer", "return"]),
  notes: z.string().optional(),
});

type StockInFormData = z.infer<typeof stockInSchema>;

interface StockInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const REASON_OPTIONS = [
  { value: "purchase-order", label: "Purchase Order Receipt" },
  { value: "return", label: "Customer Return" },
  { value: "stock-count", label: "Stock Count Adjustment" },
  { value: "transfer", label: "Transfer In" },
  { value: "other", label: "Other" },
];

export function StockInDialog({ open, onOpenChange, onSuccess }: StockInDialogProps) {
  const { currentUser } = useAuthStore();
  const { toast } = useToast();
  const products = useProducts({});
  const recordStockIn = useInventoryStore((state) => state.recordStockIn);

  const [_selectedProduct, setSelectedProduct] = useState<typeof products[0] | null>(null);
  const [variations, setVariations] = useState<ProductVariation[]>([]);

  const form = useForm<StockInFormData>({
    resolver: zodResolver(stockInSchema),
    defaultValues: {
      referenceType: "purchase-order",
    },
  });

  const handleProductChange = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    setSelectedProduct(product || null);
    if (product) {
      setVariations(product.variations);
      form.setValue("variationId", product.variations.find((v) => v.isDefault)?.id || "");
    } else {
      setVariations([]);
      form.setValue("variationId", "");
    }
  };

  const handleSubmit = async (data: StockInFormData) => {
    try {
      if (!currentUser) {
        toast({
          title: "Error",
          description: "No authenticated user found",
          variant: "destructive",
        });
        return;
      }

      recordStockIn({
        ...data,
        performedBy: currentUser.id,
        performedByName: currentUser.name,
      });

      toast({
        title: "Success",
        description: "Stock in recorded successfully",
      });

      form.reset({ referenceType: "purchase-order" });
      setSelectedProduct(null);
      setVariations([]);
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to record stock in",
        variant: "destructive",
      });
    }
  };

  const _getVariationStock = (variationId: string) => {
    const variation = variations.find((v) => v.id === variationId);
    return variation?.stock || 0;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Record Stock In</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          {/* Product Selector */}
          <div className="space-y-2">
            <Label htmlFor="productId">Product *</Label>
            {/* eslint-disable react-hooks/incompatible-library -- RHF watch for controlled Select */}
            <Select
              value={form.watch("productId")}
              onValueChange={(value) => {
                form.setValue("productId", value);
                handleProductChange(value);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a product" />
              </SelectTrigger>
              <SelectContent>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name} ({product.sku})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.productId && (
              <p className="text-sm text-destructive">{form.formState.errors.productId.message}</p>
            )}
          </div>

          {/* Variation Selector */}
          {variations.length > 1 && (
            <div className="space-y-2">
              <Label htmlFor="variationId">Variation</Label>
              <Select
                value={form.watch("variationId")}
                onValueChange={(value) => form.setValue("variationId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select variation" />
                </SelectTrigger>
                <SelectContent>
                  {variations.map((variation) => (
                    <SelectItem key={variation.id} value={variation.id}>
                      {variation.name} {variation.isDefault && "(Default)"} - Stock: {variation.stock}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity *</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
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
              placeholder="e.g., PO-2024-001"
            />
          </div>

          {/* Reference Type */}
          <div className="space-y-2">
            <Label htmlFor="referenceType">Reference Type *</Label>
            <Select
              value={form.watch("referenceType")}
              onValueChange={(value) => form.setValue("referenceType", value as StockInFormData["referenceType"])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reference type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="purchase-order">Purchase Order</SelectItem>
                <SelectItem value="adjustment">Adjustment</SelectItem>
                <SelectItem value="stock-count">Stock Count</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
                <SelectItem value="return">Return</SelectItem>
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
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Recording..." : "Record Stock In"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}