"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogDescription,
} from "@/components/ui/dialog";
import { Product } from "@/types/entities";
import { X, Check } from "lucide-react";

const createSessionSchema = z.object({
  name: z.string().min(1, "Session name is required"),
  scheduledAt: z.string().optional(),
  assignedTo: z.array(z.string()).min(1, "At least one assignee is required"),
  productIds: z.array(z.string()).optional(),
  countAllProducts: z.boolean(),
});

type CreateSessionFormData = z.infer<typeof createSessionSchema>;

interface CreateCountSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  onSubmit: (data: CreateSessionFormData) => void;
}

const ASSIGNEE_OPTIONS = [
  { value: "user-assistant-1", label: "Maria Santos (Assistant)" },
  { value: "user-assistant-2", label: "Juan Dela Cruz (Assistant)" },
  { value: "user-owner-1", label: "Rolando Santos (Owner)" },
];

export function CreateCountSessionDialog({ open, onOpenChange, products, onSubmit }: CreateCountSessionDialogProps) {
  const [countAllProducts, setCountAllProducts] = useState(true);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  const form = useForm<CreateSessionFormData>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      countAllProducts: true,
      assignedTo: ["user-assistant-1"],
    },
  });

  const handleSubmit = (data: CreateSessionFormData) => {
    onSubmit({
      ...data,
      productIds: countAllProducts ? undefined : selectedProductIds,
    });
    form.reset({ countAllProducts: true, assignedTo: ["user-assistant-1"] });
    setCountAllProducts(true);
    setSelectedProductIds([]);
  };

  const toggleProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const selectAllProducts = () => {
    if (selectedProductIds.length === products.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(products.map((p) => p.id));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Count Session</DialogTitle>
          <DialogDescription>
            Set up a new inventory counting session with assigned staff and selected products
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          {/* Session Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Session Name *</Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="e.g., Monthly Inventory Count - January"
            />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          {/* Scheduled Date/Time */}
          <div className="space-y-2">
            <Label htmlFor="scheduledAt">Scheduled Date/Time (Optional)</Label>
            <Input
              id="scheduledAt"
              type="datetime-local"
              {...form.register("scheduledAt")}
            />
          </div>

          {/* Assigned Users */}
          <div className="space-y-2">
            <Label>Assigned Users *</Label>
            {/* eslint-disable react-hooks/incompatible-library -- RHF watch for controlled Select */}
            <Select
              value={form.watch("assignedTo").join(",")}
              onValueChange={(value: string) => form.setValue("assignedTo", value ? value.split(",") : [])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select assignees" />
              </SelectTrigger>
              <SelectContent>
                {ASSIGNEE_OPTIONS.map((assignee) => (
                  <SelectItem key={assignee.value} value={assignee.value}>
                    {assignee.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.assignedTo && (
              <p className="text-sm text-destructive">{form.formState.errors.assignedTo.message}</p>
            )}
          </div>

          {/* Product Selection */}
          <div className="space-y-2">
            <Label>Products to Count</Label>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={countAllProducts}
                  onChange={(e) => setCountAllProducts(e.target.checked)}
                  className="rounded border-input"
                />
                <span>Count all products ({products.length} products)</span>
              </label>

              {!countAllProducts && (
                <div className="ml-6 space-y-2 max-h-60 overflow-y-auto border border-border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">
                      {selectedProductIds.length} of {products.length} selected
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={selectAllProducts}
                      className="gap-1"
                    >
                      {selectedProductIds.length === products.length ? <X className="w-3 h-3" /> : <Check className="w-3 h-3" />}
                      {selectedProductIds.length === products.length ? "Deselect All" : "Select All"}
                    </Button>
                  </div>
                  {products.map((product) => (
                    <label key={product.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedProductIds.includes(product.id)}
                        onChange={() => toggleProduct(product.id)}
                        className="rounded border-input"
                      />
                      <span className="text-sm">{product.name} ({product.sku})</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Creating..." : "Create Session"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}