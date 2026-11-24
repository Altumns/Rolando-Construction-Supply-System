"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Category } from "@/types/entities";
import { useProductStore } from "@/lib/store/useProductStore";
import { useToast } from "@/components/ui/use-toast";

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  onSuccess?: () => void;
}

export function CategoryDialog({ open, onOpenChange, category, onSuccess }: CategoryDialogProps) {
  const { createCategory, updateCategory, categories } = useProductStore();
  const { toast } = useToast();
  const isEditing = !!category;

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    icon: "",
    parentId: "",
    sortOrder: 0,
    isActive: true,
  });

  // Initialize form when category changes
  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        description: category.description || "",
        icon: category.icon || "",
        parentId: category.parentId || "",
        sortOrder: category.sortOrder,
        isActive: category.isActive,
      });
    } else {
      const maxOrder = categories.reduce((max, c) => Math.max(max, c.sortOrder), 0);
      setFormData({
        name: "",
        description: "",
        icon: "",
        parentId: "",
        sortOrder: maxOrder + 1,
        isActive: true,
      });
    }
  }, [category, categories]);

  const handleInputChange = (field: string, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) return "Category name is required";
    if (formData.parentId && formData.parentId === (category?.id || "")) {
      return "A category cannot be its own parent";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateForm();
    if (error) {
      toast({ title: "Validation Error", description: error, variant: "destructive" });
      return;
    }

    try {
      if (isEditing && category) {
        updateCategory(category.id, formData);
        toast({ title: "Success", description: "Category updated successfully" });
      } else {
        createCategory(formData);
        toast({ title: "Success", description: "Category created successfully" });
      }
      onSuccess?.();
      onOpenChange(false);
    } catch (err) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed to save category", variant: "destructive" });
    }
  };

  const activeCategories = categories.filter((c) => c.isActive);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Category" : "Add New Category"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Category Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              placeholder="e.g., Cement"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Optional description"
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="icon">Icon (emoji or text)</Label>
            <Input
              id="icon"
              value={formData.icon}
              onChange={(e) => handleInputChange("icon", e.target.value)}
              placeholder="📦"
              maxLength={4}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="parentId">Parent Category (optional)</Label>
            <Select value={formData.parentId} onValueChange={(v) => handleInputChange("parentId", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select parent category (for subcategories)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">— No Parent (Top Level) —</SelectItem>
                {activeCategories
                  .filter((c) => c.id !== category?.id)
                  .map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sortOrder">Sort Order</Label>
            <Input
              id="sortOrder"
              type="number"
              min="0"
              value={formData.sortOrder}
              onChange={(e) => handleInputChange("sortOrder", parseInt(e.target.value) || 0)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => handleInputChange("isActive", checked)}
            />
            <Label htmlFor="isActive" className="cursor-pointer">Active</Label>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="category-form">
            {isEditing ? "Update Category" : "Create Category"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}