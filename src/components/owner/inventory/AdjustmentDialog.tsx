"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

const adjustmentSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  variationId: z.string().optional(),
  newQuantity: z.number().min(0, "Quantity cannot be negative"),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  referenceId: z.string().optional(),
  referenceType: z.enum(["adjustment", "stock-count", "damage", "theft", "correction"]),
  notes: z.string().optional(),
});

type AdjustmentFormData = z.infer<typeof adjustmentSchema>;

interface AdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  initialProductId?: string;
  initialVariationId?: string;
}

const REASON_OPTIONS = [
  { value: "adjustment", label: "General Adjustment" },
  { value: "stock-count", label: "Stock Count Correction" },
  { value: "damage", label: "Damage/Expired" },
  { value: "theft", label: "Theft/Loss" },
  { value: "correction", label: "Data Correction" },
];

export function AdjustmentDialog({ open, onOpenChange, onSuccess, initialProductId, initialVariationId }: AdjustmentDialogProps) {
  const { currentUser } = useAuthStore();
  const { toast } = useToast();
  const products = useProducts({});
  const recordAdjustment = useInventoryStore((state) => state.recordAdjustment);

  const [_selectedProduct, setSelectedProduct] = useState<typeof products[0] | null>(null);
  const [variations, setVariations] = useState<ProductVariation[]>([]);

  const form = useForm<AdjustmentFormData>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: {
      referenceType: "adjustment",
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

  // Set initial values if provided
  if (initialProductId && !form.getValues("productId")) {
    form.setValue("productId", initialProductId);
    handleProductChange(initialProductId);
    if (initialVariationId) {
      form.setValue("variationId", initialVariationId);
    }
  }

  const handleSubmit = async (data: AdjustmentFormData) => {
    try {
      if (!currentUser) {
        toast({
          title: "Error",
          description: "No authenticated user found",
          variant: "destructive",
        });
        return;
      }

      // Validate newQuantity >= reservedStock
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

      if (data.newQuantity < variation.reservedStock) {
        toast({
          title: "Error",
          description: `New quantity (${data.newQuantity}) cannot be less than reserved stock (${variation.reservedStock})`,
          variant: "destructive",
        });
        return;
      }

      recordAdjustment({
        ...data,
        performedBy: currentUser.id,
        performedByName: currentUser.name,
      });

      toast({
        title: "Success",
        description: "Stock adjustment recorded successfully",
      });

      form.reset({ referenceType: "adjustment" });
      setSelectedProduct(null);
      setVariations([]);
      onOpenChange(false);
      onSuccess?.();
    } catch (_error) {
      toast({
        title: "Error",
        description: _error instanceof Error ? _error.message : "Failed to record adjustment",
        variant: "destructive",
      });
    }
  };

  /* eslint-disable react-hooks/incompatible-library -- RHF watch for reactive stock display */
  const watchedVariationId = form.watch("variationId");
  const watchedNewQuantity = form.watch("newQuantity");
  /* eslint-enable react-hooks/incompatible-library */

  const variation = watchedVariationId
    ? variations.find((v) => v.id === watchedVariationId)
    : variations.find((v) => v.isDefault);

  const currentStock = variation?.stock || 0;
  const reservedStock = variation?.reservedStock || 0;
  const availableStock = currentStock - reservedStock;
  const difference = watchedNewQuantity - currentStock;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Manual Stock Adjustment</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          {/* Product Selector */}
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

          {/* Current Stock Display */}
          {variation && (
            <div className="p-3 bg-muted border border-border rounded-lg">
              <h4 className="font-medium text-sm mb-2">Current Stock Levels</h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Physical Stock</p>
                  <p className="font-medium">{currentStock}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Reserved Stock</p>
                  <p className="font-medium text-warning">{reservedStock}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Available Stock</p>
                  <p className="font-medium text-success">{availableStock}</p>
                </div>
              </div>
            </div>
          )}

          {/* New Quantity */}
          <div className="space-y-2">
            <Label htmlFor="newQuantity">New Physical Quantity *</Label>
            <Input
              id="newQuantity"
              type="number"
              min={reservedStock}
              step="1"
              {...form.register("newQuantity")}
              placeholder="Enter new total quantity"
            />
            {form.formState.errors.newQuantity && (
              <p className="text-sm text-destructive">{form.formState.errors.newQuantity.message}</p>
            )}
          </div>

          {/* Difference Display */}
          {variation && (
            <div className="p-3 bg-muted border border-border rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Change:</span>
                <span className={cn("text-sm font-medium", difference > 0 ? "text-success" : difference < 0 ? "text-destructive" : "text-muted-foreground")}>
                  {difference > 0 ? "+" : ""}{difference} units
                </span>
              </div>
              {difference < 0 && Math.abs(difference) > availableStock && (
                <p className="text-xs text-destructive mt-1">
                  <AlertTriangle className="w-3 h-3 inline mr-1" />
                  Warning: Reduction exceeds available stock. Reserved stock: {reservedStock}
                </p>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason * (minimum 10 characters)</Label>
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
              placeholder="e.g., SC-2024-001"
            />
          </div>

          {/* Reference Type */}
          <div className="space-y-2">
            <Label htmlFor="referenceType">Reference Type *</Label>
            <Select
              value={form.watch("referenceType")}
              onValueChange={(value) => form.setValue("referenceType", value as AdjustmentFormData["referenceType"])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reference type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="adjustment">Adjustment</SelectItem>
                <SelectItem value="stock-count">Stock Count</SelectItem>
                <SelectItem value="damage">Damage</SelectItem>
                <SelectItem value="theft">Theft</SelectItem>
                <SelectItem value="correction">Correction</SelectItem>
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
              {form.formState.isSubmitting ? "Adjusting..." : "Record Adjustment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}