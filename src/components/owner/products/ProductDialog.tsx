"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatCurrency, cn } from "@/lib/utils";
import { Plus, Minus, Trash2, GripVertical, Barcode, Image as ImageIcon, DollarSign, AlertTriangle, ChevronUp, ChevronDown } from "lucide-react";
import { Product, ProductVariation, Category, UnitOfMeasurement } from "@/types/entities";
import { useProductStore } from "@/lib/store/useProductStore";
import { useToast } from "@/components/ui/use-toast";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { generateId } from "@/lib/utils";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
  onSuccess?: () => void;
}

const DEFAULT_VARIATION: Omit<ProductVariation, "id" | "productId"> = {
  name: "",
  sku: "",
  price: 0,
  cost: 0,
  stock: 0,
  reservedStock: 0,
  images: [],
  isDefault: false,
  sortOrder: 0,
};

export function ProductDialog({ open, onOpenChange, product, onSuccess }: ProductDialogProps) {
  const { createProduct, updateProduct, categories, units, products } = useProductStore();
  const { toast } = useToast();
  const isEditing = !!product;

  // Normalize SKU for comparison (trim + uppercase)
  const normalizeSku = (sku: string) => sku.trim().toUpperCase();

  // Check if SKU is duplicate (case-insensitive, trimmed)
  const isSkuDuplicate = (sku: string, excludeProductId?: string): boolean => {
    const normalized = normalizeSku(sku);
    return products.some((p) => {
      if (excludeProductId && p.id === excludeProductId) return false;
      if (normalizeSku(p.sku) === normalized) return true;
      return p.variations.some((v) => normalizeSku(v.sku) === normalized);
    });
  };

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    description: "",
    categoryId: "",
    basePrice: 0,
    baseCost: 0,
    unitId: "piece",
    lowStockThreshold: 10,
    status: "active" as Product["status"],
    tags: "" as string,
    isFeatured: false,
  });

  const [variations, setVariations] = useState<Omit<ProductVariation, "id" | "productId">[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"general" | "variations" | "images" | "pricing">("general");
  const handleTabChange = (value: "general" | "variations" | "images" | "pricing") => setActiveTab(value);

  // Initialize form when product changes
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        sku: product.sku,
        description: product.description || "",
        categoryId: product.categoryId,
        basePrice: product.basePrice,
        baseCost: product.baseCost || 0,
        unitId: product.unitId,
        lowStockThreshold: product.lowStockThreshold,
        status: product.status,
        tags: product.tags.join(", "),
        isFeatured: product.isFeatured,
      });
      setVariations(product.variations.map((v) => ({
        name: v.name,
        sku: v.sku,
        price: v.price,
        cost: v.cost || 0,
        stock: v.stock,
        reservedStock: v.reservedStock,
        images: v.images,
        isDefault: v.isDefault,
        sortOrder: v.sortOrder,
      })));
      setImagePreviews(product.images?.map((img) => img.url).filter((url): url is string => !!url) || (product.mainImage ? [product.mainImage] : []));
    } else {
      setFormData({
        name: "",
        sku: "",
        description: "",
        categoryId: "",
        basePrice: 0,
        baseCost: 0,
        unitId: "piece",
        lowStockThreshold: 10,
        status: "active",
        tags: "",
        isFeatured: false,
      });
      setVariations([{ ...DEFAULT_VARIATION, isDefault: true, sortOrder: 1 }]);
      setImagePreviews([]);
    }
    setImages([]);
  }, [product, open]);

  const handleInputChange = (field: string, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateVariation = (index: number, field: keyof Omit<ProductVariation, "id" | "productId">, value: string | number | boolean) => {
    setVariations((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const addVariation = () => {
    setVariations((prev) => [...prev, { ...DEFAULT_VARIATION, sortOrder: prev.length + 1, isDefault: prev.length === 0 }]);
  };

  const removeVariation = (index: number) => {
    if (variations.length <= 1) {
      toast({ title: "Cannot remove", description: "At least one variation is required", variant: "destructive" });
      return;
    }
    setVariations((prev) => prev.filter((_, i) => i !== index));
  };

  const moveVariation = (fromIndex: number, toIndex: number) => {
    setVariations((prev) => {
      const next = [...prev];
      const [removed] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, removed);
      return next.map((v, i) => ({ ...v, sortOrder: i + 1 }));
    });
  };

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length > 10) {
      toast({ title: "Too many images", description: "Maximum 10 images allowed", variant: "destructive" });
      return;
    }
    setImages((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreviews((prev) => [...prev, event.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    if (!formData.name.trim()) return "Product name is required";
    if (!formData.sku.trim()) return "SKU is required";
    if (isSkuDuplicate(formData.sku, isEditing ? product?.id : undefined)) {
      return "SKU already exists. Please use a unique SKU.";
    }
    if (!formData.categoryId) return "Category is required";
    if (formData.basePrice < 0) return "Base price must be positive";
    if (formData.baseCost < 0) return "Base cost must be positive";
    if (formData.lowStockThreshold < 0) return "Low stock threshold must be positive";

    // Validate variations
    for (let i = 0; i < variations.length; i++) {
      const v = variations[i];
      if (!v.name.trim()) return `Variation ${i + 1}: Name is required`;
      if (!v.sku.trim()) return `Variation ${i + 1}: SKU is required`;
      if (v.price < 0) return `Variation ${i + 1}: Price must be positive`;
      if ((v.cost || 0) < 0) return `Variation ${i + 1}: Cost must be positive`;
      if (v.stock < 0) return `Variation ${i + 1}: Stock must be positive`;
      if (v.reservedStock < 0) return `Variation ${i + 1}: Reserved stock must be positive`;
      if (v.reservedStock > v.stock) return `Variation ${i + 1}: Reserved stock cannot exceed total stock`;
    }

    // Check for duplicate SKUs in variations
    const variationSkus = variations.map((v) => v.sku);
    if (new Set(variationSkus).size !== variationSkus.length) {
      return "Variation SKUs must be unique";
    }

    // Ensure at least one default variation
    if (!variations.some((v) => v.isDefault)) {
      return "At least one variation must be marked as default";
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

    setIsSubmitting(true);
    try {
      const productId = isEditing && product ? product.id : generateId("prod");
      const productData = {
        ...formData,
        tags: formData.tags.split(",").map((t) => t.trim()).filter(Boolean),
        variations: variations.map((v, i) => ({
          ...v,
          id: generateId("var"),
          productId,
          sortOrder: i + 1,
          cost: v.cost || 0,
        })),
        images: imagePreviews.map((url, i) => ({ id: `img-${Date.now()}-${i}`, url, alt: formData.name, isMain: i === 0, sortOrder: i })),
        mainImage: imagePreviews[0],
        supplierIds: [],
        availability: "in-stock" as const,
        sortOrder: isEditing && product ? product.sortOrder : 0,
        isActive: true,
      };

      if (isEditing && product) {
        updateProduct(product.id, productData);
        toast({ title: "Success", description: "Product updated successfully" });
      } else {
        createProduct(productData as Omit<Product, "id" | "createdAt" | "updatedAt" | "totalStock" | "totalReservedStock" | "availableStock">);
        toast({ title: "Success", description: "Product created successfully" });
      }
      onSuccess?.();
      onOpenChange(false);
    } catch (err) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed to save product", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDefaultChange = (index: number) => {
    setVariations((prev) => prev.map((v, i) => ({ ...v, isDefault: i === index })));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Product" : "Add New Product"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-[280px_1fr] gap-0 h-[calc(100%-80px)]">
            {/* Sidebar Tabs & Content */}
            <Tabs value={activeTab} onValueChange={handleTabChange} orientation="vertical" className="h-full">
              <div className="border-r border-border bg-muted/30 flex flex-col">
                <TabsList className="flex-1 flex flex-col p-2">
                  <TabsTrigger value="general" className="data-[state=active]:bg-background data-[state=active]:shadow-sm justify-start">
                    General
                  </TabsTrigger>
                  <TabsTrigger value="variations" className="data-[state=active]:bg-background data-[state=active]:shadow-sm justify-start">
                    Variations
                  </TabsTrigger>
                  <TabsTrigger value="images" className="data-[state=active]:bg-background data-[state=active]:shadow-sm justify-start">
                    Images
                  </TabsTrigger>
                  <TabsTrigger value="pricing" className="data-[state=active]:bg-background data-[state=active]:shadow-sm justify-start">
                    Pricing & Stock
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* General Tab */}
                <TabsContent value="general" className="space-y-4 animate-in fade-in h-full">
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="name">Product Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        placeholder="Enter product name"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sku">SKU *</Label>
                      <Input
                        id="sku"
                        value={formData.sku}
                        onChange={(e) => handleInputChange("sku", e.target.value.toUpperCase())}
                        placeholder="e.g., CEM-PT1-40"
                        required
                        aria-invalid={isSkuDuplicate(formData.sku, isEditing ? product?.id : undefined) && formData.sku.trim() !== ""}
                        aria-describedby={isSkuDuplicate(formData.sku, isEditing ? product?.id : undefined) && formData.sku.trim() !== "" ? "sku-error" : undefined}
                      />
                      {isSkuDuplicate(formData.sku, isEditing ? product?.id : undefined) && formData.sku.trim() !== "" && (
                        <p id="sku-error" className="text-sm text-destructive" role="alert">
                          SKU already exists. Please use a unique SKU.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange("description", e.target.value)}
                      placeholder="Product description for customers"
                      rows={3}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="categoryId">Category *</Label>
                      <Select value={formData.categoryId} onValueChange={(v) => handleInputChange("categoryId", v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="unitId">Unit of Measurement *</Label>
                      <Select value={formData.unitId} onValueChange={(v) => handleInputChange("unitId", v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {units.map((unit) => (
                            <SelectItem key={unit.id} value={unit.id}>{unit.name} ({unit.symbol})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="status">Status</Label>
                      <Select value={formData.status} onValueChange={(v) => handleInputChange("status", v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="discontinued">Discontinued</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                      <Input
                        id="lowStockThreshold"
                        type="number"
                        min="0"
                        value={formData.lowStockThreshold}
                        onChange={(e) => handleInputChange("lowStockThreshold", parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="tags">Tags (comma separated)</Label>
                    <Input
                      id="tags"
                      value={formData.tags}
                      onChange={(e) => handleInputChange("tags", e.target.value)}
                      placeholder="cement, construction, building"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isFeatured"
                      checked={formData.isFeatured}
                      onChange={(e) => handleInputChange("isFeatured", e.target.checked)}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                    />
                    <Label htmlFor="isFeatured" className="cursor-pointer">Featured Product</Label>
                  </div>
                </div>
              </TabsContent>

              {/* Variations Tab */}
              <TabsContent value="variations" className="space-y-4 animate-in fade-in">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Product Variations</h3>
                    <Button type="button" variant="outline" size="sm" onClick={addVariation}>
                      <Plus className="w-4 h-4 mr-1" />
                      Add Variation
                    </Button>
                  </div>

                  {variations.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No variations added yet</p>
                  ) : (
                    <div className="space-y-3">
                      {variations.map((variation, index) => (
                        <Card key={index} className="bg-card">
                          <CardContent className="p-4">
                            <div className="flex items-start gap-4">
                              <div className="flex flex-col gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => index > 0 && moveVariation(index, index - 1)}
                                  disabled={index === 0}
                                  aria-label="Move up"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => index < variations.length - 1 && moveVariation(index, index + 1)}
                                  disabled={index === variations.length - 1}
                                  aria-label="Move down"
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </Button>
                              </div>

                              <div className="flex-1 space-y-3">
                                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                  <div className="space-y-1.5">
                                    <Label>Variation Name *</Label>
                                    <Input
                                      value={variation.name}
                                      onChange={(e) => updateVariation(index, "name", e.target.value)}
                                      placeholder="e.g., 40kg Bag"
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label>SKU *</Label>
                                    <Input
                                      value={variation.sku}
                                      onChange={(e) => updateVariation(index, "sku", e.target.value.toUpperCase())}
                                      placeholder="e.g., CEM-PT1-40"
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label>Price (₱) *</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={variation.price}
                                      onChange={(e) => updateVariation(index, "price", parseFloat(e.target.value) || 0)}
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label>Cost (₱)</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={variation.cost}
                                      onChange={(e) => updateVariation(index, "cost", parseFloat(e.target.value) || 0)}
                                    />
                                  </div>
                                </div>

                                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                  <div className="space-y-1.5">
                                    <Label>Stock *</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      value={variation.stock}
                                      onChange={(e) => updateVariation(index, "stock", parseInt(e.target.value) || 0)}
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label>Reserved Stock *</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      value={variation.reservedStock}
                                      onChange={(e) => updateVariation(index, "reservedStock", parseInt(e.target.value) || 0)}
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label>Sort Order</Label>
                                    <Input
                                      type="number"
                                      min="1"
                                      value={variation.sortOrder}
                                      onChange={(e) => updateVariation(index, "sortOrder", parseInt(e.target.value) || index + 1)}
                                    />
                                  </div>
                                  <div className="space-y-1.5 flex items-end">
                                    <Label className="flex items-center gap-2 cursor-pointer">
                                      <input
                                        type="radio"
                                        name="defaultVariation"
                                        checked={variation.isDefault}
                                        onChange={() => handleDefaultChange(index)}
                                        className="h-4 w-4 text-primary"
                                      />
                                      <span>Default</span>
                                    </Label>
                                  </div>
                                </div>

                                {variations.length > 1 && (
                                  <div className="flex justify-end">
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => removeVariation(index)}
                                    >
                                      <Trash2 className="w-3 h-3 mr-1" />
                                      Remove
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Images Tab */}
              <TabsContent value="images" className="space-y-4 animate-in fade-in">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Product Images (max 10)</Label>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImagesChange}
                      className="hidden"
                      id="image-upload"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById("image-upload")?.click()}
                    >
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Upload Images
                    </Button>
                    <p className="text-sm text-muted-foreground">Drag and drop or click to upload. First image becomes the main product image.</p>
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative aspect-square border border-border rounded-lg overflow-hidden">
                          <img src={preview} alt={`Product image ${index + 1}`} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="text-white hover:text-red-400"
                              onClick={() => removeImage(index)}
                            >
                              <Trash2 className="w-5 h-5" />
                            </Button>
                          </div>
                          {index === 0 && (
                            <Badge className="absolute top-1 left-1 bg-primary text-primary-foreground">Main</Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Pricing & Stock Tab */}
              <TabsContent value="pricing" className="space-y-4 animate-in fade-in">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <DollarSign className="w-5 h-5" />
                        Base Pricing
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="basePrice">Base Price (₱) *</Label>
                          <Input
                            id="basePrice"
                            type="number"
                            min="0"
                            step="0.01"
                            value={formData.basePrice}
                            onChange={(e) => handleInputChange("basePrice", parseFloat(e.target.value) || 0)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="baseCost">Base Cost (₱)</Label>
                          <Input
                            id="baseCost"
                            type="number"
                            min="0"
                            step="0.01"
                            value={formData.baseCost}
                            onChange={(e) => handleInputChange("baseCost", parseFloat(e.target.value) || 0)}
                          />
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Base price is used as fallback when variation price is not set. Cost is used for margin calculations.
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-warning" />
                        Stock Thresholds
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="lowStockThreshold">Low Stock Threshold *</Label>
                        <Input
                          id="lowStockThreshold"
                          type="number"
                          min="0"
                          value={formData.lowStockThreshold}
                          onChange={(e) => handleInputChange("lowStockThreshold", parseInt(e.target.value) || 0)}
                        />
                        <p className="text-sm text-muted-foreground">
                          Alerts will be triggered when available stock falls below this threshold.
                        </p>
                      </div>
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          <strong>Current Variation Stock Summary:</strong>
                        </p>
                        <ul className="text-sm text-muted-foreground mt-1 space-y-1">
                          {variations.map((v, i) => (
                            <li key={i}>
                              {v.name}: {v.stock - v.reservedStock} available / {v.stock} total ({v.reservedStock} reserved)
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Barcode className="w-5 h-5" />
                        Barcode / QR Code
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-1.5">
                        <Label>Auto-generate Barcodes</Label>
                        <p className="text-sm text-muted-foreground">
                          Barcodes will be generated automatically from SKU when product is saved.
                          Format: Code128 for 1D barcodes, QR Code for 2D.
                        </p>
                      </div>
                      <SimulatedBadge feature="Barcode/QR Generation" description="Barcode generation requires backend integration. Placeholder UI only." inline={false} size="sm" />
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              </div>
            </Tabs>
          </div>

          <DialogFooter className="border-t border-border p-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isEditing ? "Update Product" : "Create Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}