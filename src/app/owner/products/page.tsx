"use client";

import * as React from "react";
import { useState, useCallback, useMemo, useEffect, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Package, Plus, Search, Download, Upload, FileSpreadsheet, Barcode, AlertTriangle, Filter, X, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useProductStore, useProducts, useCategories, useProductStoreHydrated } from "@/lib/store/useProductStore";
import { ProductDialog } from "@/components/owner/products/ProductDialog";
import { CategoryDialog } from "@/components/owner/products/CategoryDialog";
import { Product, Category } from "@/types/entities";
import { formatCurrency, cn } from "@/lib/utils";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { useToast } from "@/components/ui/use-toast";

const ITEMS_PER_PAGE = 20;

function OwnerProductsContent() {
  const products = useProducts({});
  const categories = useCategories();
  const hydrated = useProductStoreHydrated();
  const { createProduct, updateProduct, deleteProduct, exportProducts, importProducts } = useProductStore();
  const { toast } = useToast();

  const [isHydrated, setIsHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<"products" | "categories" | "import-export">("products");
  const handleTabChange = (value: "products" | "categories" | "import-export") => setActiveTab(value);

  // Product table state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [stockStatusFilter, setStockStatusFilter] = useState<"all" | "in-stock" | "low-stock" | "out-of-stock">("all");
  const handleStockStatusChange = (value: "all" | "in-stock" | "low-stock" | "out-of-stock") => setStockStatusFilter(value);
  const [sortBy, setSortBy] = useState<"name" | "sku" | "stock" | "price" | "category">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Dialog state
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<"json" | "csv">("json");
  const handleImportFormatChange = (value: "json" | "csv") => setImportFormat(value);
  const [importText, setImportText] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  // Hydration check
  useEffect(() => {
    if (hydrated) setIsHydrated(true);
  }, [hydrated]);

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (
          !product.name.toLowerCase().includes(q) &&
          !product.sku.toLowerCase().includes(q) &&
          !product.description?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (selectedCategory && selectedCategory !== "all" && product.categoryId !== selectedCategory) {
        return false;
      }
      if (stockStatusFilter !== "all") {
        const available = product.availableStock ?? 0;
        const status = available <= 0 ? "out-of-stock" : available <= product.lowStockThreshold ? "low-stock" : "in-stock";
        if (status !== stockStatusFilter) return false;
      }
      return true;
    });
  }, [products, searchQuery, selectedCategory, stockStatusFilter]);

  // Sort products
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      let aVal: string | number, bVal: string | number;
      switch (sortBy) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "sku":
          aVal = a.sku.toLowerCase();
          bVal = b.sku.toLowerCase();
          break;
        case "stock":
          aVal = a.availableStock ?? 0;
          bVal = b.availableStock ?? 0;
          break;
        case "price":
          aVal = a.basePrice;
          bVal = b.basePrice;
          break;
        case "category":
          aVal = a.categoryId;
          bVal = b.categoryId;
          break;
        default:
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
      }
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredProducts, sortBy, sortOrder]);

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const getSortIcon = (field: typeof sortBy) => {
    if (sortBy !== field) return <ChevronDown className="w-4 h-4 text-muted-foreground" />;
    return sortOrder === "asc" ? <ChevronUp className="w-4 h-4 text-primary" /> : <ChevronDown className="w-4 h-4 text-primary" />;
  };

  const getCategoryName = (categoryId: string) => {
    const cat = categories.find((c) => c.id === categoryId);
    return cat?.name || categoryId;
  };

  const getStockStatus = (product: Product) => {
    const available = product.availableStock ?? 0;
    if (available <= 0) return "out-of-stock";
    if (available <= product.lowStockThreshold) return "low-stock";
    return "in-stock";
  };

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, "default" | "success" | "destructive" | "warning"> = {
      "in-stock": "success",
      "low-stock": "warning",
      "out-of-stock": "destructive",
    };
    return variants[status] || "default";
  };

  const totalPages = Math.ceil(sortedProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = sortedProducts.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductDialogOpen(true);
  };

  const handleDeleteProduct = (product: Product) => {
    if (confirm(`Delete "${product.name}"? This action cannot be undone.`)) {
      deleteProduct(product.id);
      toast({ title: "Deleted", description: `${product.name} has been removed` });
    }
  };

  const handleProductSuccess = () => {
    setProductDialogOpen(false);
    setEditingProduct(null);
  };

  const handleCategorySuccess = () => {
    setCategoryDialogOpen(false);
    setEditingCategory(null);
  };

  const handleExport = () => {
    const data = exportProducts();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `products-export-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: `Exported ${products.length} products` });
  };

  const handleImport = async () => {
    if (!importText.trim()) {
      toast({ title: "Error", description: "Please paste JSON data to import", variant: "destructive" });
      return;
    }

    setIsImporting(true);
    try {
      const result = importProducts(importText, importFormat);
      if (result.errors.length > 0) {
        toast({
          title: "Import Complete with Errors",
          description: `Success: ${result.success}, Errors: ${result.errors.length}`,
          variant: "destructive",
        });
        console.log("Import errors:", result.errors);
      } else {
        toast({ title: "Import Successful", description: `Imported ${result.success} products` });
      }
      setImportDialogOpen(false);
      setImportText("");
    } catch (err) {
      toast({ title: "Import Failed", description: err instanceof Error ? err.message : "Unknown error", variant: "destructive" });
    } finally {
      setIsImporting(false);
    }
  };

  // Skeleton loading state
  if (!isHydrated) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Products Management</h1>
          <p className="text-muted-foreground">Full CRUD for products, categories, variations, and inventory</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="products">
            <Package className="w-4 h-4 mr-2" />
            Products
          </TabsTrigger>
          <TabsTrigger value="categories">
            <Package className="w-4 h-4 mr-2" />
            Categories
          </TabsTrigger>
          <TabsTrigger value="import-export">
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            Import / Export
          </TabsTrigger>
        </TabsList>

        {/* Products Tab */}
        <TabsContent value="products">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Product Catalog
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button onClick={() => { setEditingProduct(null); setProductDialogOpen(true); }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Product
                  </Button>
                  <Button variant="outline" onClick={handleExport}>
                    <Download className="w-4 h-4 mr-2" />
                    Export JSON
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 p-4 bg-muted/30 rounded-lg">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                    className="pl-10"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={(v: string) => { setSelectedCategory(v); setPage(1); }}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={stockStatusFilter} onValueChange={(v: string) => { setStockStatusFilter(v as "all" | "in-stock" | "low-stock" | "out-of-stock"); setPage(1); }}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All Stock" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Stock</SelectItem>
                    <SelectItem value="in-stock">In Stock</SelectItem>
                    <SelectItem value="low-stock">Low Stock</SelectItem>
                    <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>Sort by:</span>
                  <div className="flex items-center gap-1 border border-input rounded-md">
                    {(["name", "sku", "stock", "price", "category"] as const).map((field) => (
                      <button
                        key={field}
                        type="button"
                        onClick={() => handleSort(field)}
                        className={cn(
                          "px-3 py-1.5 text-sm transition-colors",
                          sortBy === field ? "bg-primary/10 text-primary" : "hover:bg-accent"
                        )}
                      >
                        <span className="capitalize">{field}</span>
                        {getSortIcon(field)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Product Table */}
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="cursor-pointer">
                      <TableHead className="w-8">Name</TableHead>
                      <TableHead onClick={() => handleSort("sku")}>SKU</TableHead>
                      <TableHead onClick={() => handleSort("category")}>Category</TableHead>
                      <TableHead className="text-right" onClick={() => handleSort("stock")}>
                        <span className="flex items-center justify-end gap-1">
                          Available
                          {getSortIcon("stock")}
                        </span>
                      </TableHead>
                      <TableHead className="text-right">Reserved</TableHead>
                      <TableHead className="text-right">Physical</TableHead>
                      <TableHead className="text-right" onClick={() => handleSort("price")}>
                        <span className="flex items-center justify-end gap-1">
                          Price
                          {getSortIcon("price")}
                        </span>
                      </TableHead>
                      <TableHead className="text-center">Threshold</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Featured</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedProducts.length > 0 ? (
                      paginatedProducts.map((product) => {
                        const status = getStockStatus(product);
                        const isExpanded = expandedRows.has(product.id);
                        const totalStock = product.totalStock ?? 0;
                        const totalReserved = product.totalReservedStock ?? 0;
                        const available = product.availableStock ?? 0;

                        return (
                          <React.Fragment key={product.id}>
                            <TableRow>
                              <TableCell className="font-medium">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setExpandedRows((prev) => {
                                      const next = new Set(prev);
                                      if (next.has(product.id)) next.delete(product.id);
                                      else next.add(product.id);
                                      return next;
                                    });
                                  }}
                                  className="h-6 w-6 p-0 mr-2"
                                  aria-label={isExpanded ? "Collapse" : "Expand"}
                                >
                                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </Button>
                                {product.name}
                              </TableCell>
                              <TableCell className="text-muted-foreground font-mono">{product.sku}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{getCategoryName(product.categoryId)}</Badge>
                              </TableCell>
                              <TableCell className="text-right font-mono">
                                <span className={cn(
                                  status === "out-of-stock" && "text-destructive",
                                  status === "low-stock" && "text-warning",
                                  status === "in-stock" && "text-success"
                                )}>
                                  {available}
                                </span>
                              </TableCell>
                              <TableCell className="text-right font-mono text-muted-foreground">{totalReserved}</TableCell>
                              <TableCell className="text-right font-mono text-muted-foreground">{totalStock}</TableCell>
                              <TableCell className="text-right font-mono">{formatCurrency(product.basePrice)}</TableCell>
                              <TableCell className="text-center font-mono">{product.lowStockThreshold}</TableCell>
                              <TableCell className="text-center">
                                <Badge variant={getStatusBadgeVariant(status)}>
                                  {status.replace("-", " ")}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                {product.isFeatured && <span className="text-amber-500">★</span>}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditProduct(product)}
                                    aria-label="Edit product"
                                  >
                                    <Package className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteProduct(product)}
                                    aria-label="Delete product"
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>

                            {/* Expanded Variation Rows */}
                            {isExpanded && product.variations.length > 1 && (
                              <TableRow>
                                <TableCell colSpan={11} className="p-0">
                                  <div className="bg-muted/50 border-t border-border">
                                    <Table className="text-sm">
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead className="w-8"></TableHead>
                                          <TableHead>Variation</TableHead>
                                          <TableHead>SKU</TableHead>
                                          <TableHead className="text-right">Available</TableHead>
                                          <TableHead className="text-right">Reserved</TableHead>
                                          <TableHead className="text-right">Physical</TableHead>
                                          <TableHead className="text-right">Price</TableHead>
                                          <TableHead className="text-right">Cost</TableHead>
                                          <TableHead className="text-right">Margin</TableHead>
                                          <TableHead></TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {product.variations.map((variation) => (
                                          <TableRow key={variation.id}>
                                            <TableCell></TableCell>
                                            <TableCell className="font-medium">
                                              {variation.name} {variation.isDefault && <Badge variant="secondary" className="ml-1 text-xs">Default</Badge>}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground font-mono">{variation.sku}</TableCell>
                                            <TableCell className="text-right font-mono text-success">{variation.stock - variation.reservedStock}</TableCell>
                                            <TableCell className="text-right font-mono text-warning">{variation.reservedStock}</TableCell>
                                            <TableCell className="text-right font-mono">{variation.stock}</TableCell>
                                            <TableCell className="text-right font-mono">{formatCurrency(variation.price)}</TableCell>
                                            <TableCell className="text-right font-mono text-muted-foreground">{formatCurrency(variation.cost || 0)}</TableCell>
                                            <TableCell className="text-right font-mono">
                                              {variation.cost && variation.price > variation.cost ? (
                                                <>
                                                  {(((variation.price - variation.cost) / variation.price) * 100).toFixed(1)}%
                                                </>
                                              ) : (
                                                <span className="text-muted-foreground">—</span>
                                              )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                              <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleEditProduct(product)}
                                                aria-label="Edit product"
                                              >
                                                <Package className="w-4 h-4" />
                                              </Button>
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </React.Fragment>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                          No products found matching your criteria.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, sortedProducts.length)} of {sortedProducts.length} products
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Category Management
                </CardTitle>
                <Button onClick={() => { setEditingCategory(null); setCategoryDialogOpen(true); }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Category
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">#</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Parent</TableHead>
                        <TableHead className="text-center">Order</TableHead>
                        <TableHead className="text-center">Products</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.map((category, index) => (
                        <TableRow key={category.id}>
                          <TableCell className="font-mono text-muted-foreground">{index + 1}</TableCell>
                          <TableCell className="font-medium flex items-center gap-2">
                            <span>{category.icon}</span>
                            {category.name}
                          </TableCell>
                          <TableCell className="text-muted-foreground max-w-xs truncate">{category.description || "—"}</TableCell>
                          <TableCell>
                            {category.parentId ? (
                              <Badge variant="outline">{categories.find((c) => c.id === category.parentId)?.name || category.parentId}</Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center font-mono">{category.sortOrder}</TableCell>
                          <TableCell className="text-center font-mono">
                            {categories.filter((c) => c.id !== category.id && c.parentId === category.id).length + products.filter((p) => p.categoryId === category.id).length}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={category.isActive ? "success" : "secondary"}>
                              {category.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" onClick={() => { setEditingCategory(category); setCategoryDialogOpen(true); }}>
                                <Package className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => {
                                if (confirm(`Delete category "${category.name}"? This will fail if products exist in this category.`)) {
                                  const success = useProductStore.getState().deleteCategory(category.id);
                                  if (success) toast({ title: "Deleted", description: "Category removed" });
                                  else toast({ title: "Cannot Delete", description: "Category has products assigned", variant: "destructive" });
                                }
                              }} className="text-destructive hover:text-destructive">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Import/Export Tab */}
        <TabsContent value="import-export">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Export */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="w-5 h-5" />
                  Export Products
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Export all products as JSON for backup or migration. The export includes all product data:
                  variations, images, pricing, stock levels, and categories.
                </p>
                <div className="p-4 bg-muted/50 rounded-lg space-y-2 text-sm">
                  <p><strong>Products:</strong> {products.length}</p>
                  <p><strong>Categories:</strong> {categories.length}</p>
                  <p><strong>Total Variations:</strong> {products.reduce((sum, p) => sum + p.variations.length, 0)}</p>
                  <p><strong>Total Stock:</strong> {products.reduce((sum, p) => sum + (p.totalStock || 0), 0).toLocaleString()}</p>
                </div>
                <Button onClick={handleExport} className="w-full gap-2">
                  <Download className="w-4 h-4" />
                  Export All Products (JSON)
                </Button>
                <Button variant="outline" onClick={() => setImportDialogOpen(true)} className="w-full gap-2">
                  <Upload className="w-4 h-4" />
                  Import Products
                </Button>
              </CardContent>
            </Card>

            {/* Import */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Import Products
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Import products from JSON format. The JSON should match the export structure.
                  Duplicate SKUs will be skipped.
                </p>
                <div className="space-y-2">
                  <Label>Format</Label>
                  <Select value={importFormat} onValueChange={handleImportFormatChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="json">JSON (from export)</SelectItem>
                      <SelectItem value="csv">CSV (not yet implemented)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>JSON Data</Label>
                  <Textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder='Paste JSON data here...'
                    rows={10}
                    className="font-mono text-sm"
                  />
                </div>
                <Button
                  onClick={handleImport}
                  disabled={isImporting || !importText.trim()}
                  className="w-full gap-2"
                >
                  <Upload className="w-4 h-4" />
                  {isImporting ? "Importing..." : "Import Products"}
                </Button>
              </CardContent>
            </Card>

            {/* Features Info */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Barcode className="w-5 h-5" />
                  Additional Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="p-4 border border-border rounded-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <Barcode className="w-5 h-5 text-primary" />
                      <h4 className="font-medium">Barcode / QR Generation</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Automatic Code128 and QR code generation from SKU. Available in product dialog under Pricing & Stock tab.
                    </p>
                    <SimulatedBadge feature="Barcode/QR Generation" size="sm" />
                  </div>
                  <div className="p-4 border border-border rounded-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-warning" />
                      <h4 className="font-medium">Low Stock Thresholds</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Configure per-product low stock alerts. Thresholds are set in the product dialog and trigger inventory alerts.
                    </p>
                    <SimulatedBadge feature="Low Stock Alerts" size="sm" />
                  </div>
                  <div className="p-4 border border-border rounded-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-success" />
                      <h4 className="font-medium">Bulk Import/Export</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Full JSON export/import for backup, migration, or bulk updates. CSV support planned.
                    </p>
                    <SimulatedBadge feature="Bulk Import/Export" size="sm" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Product Dialog */}
      <ProductDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        product={editingProduct}
        onSuccess={handleProductSuccess}
      />

      {/* Category Dialog */}
      <CategoryDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        category={editingCategory}
        onSuccess={handleCategorySuccess}
      />

      {/* Import Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Import Products</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Format</Label>
              <Select value={importFormat} onValueChange={handleImportFormatChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="json">JSON (from export)</SelectItem>
                  <SelectItem value="csv">CSV (not yet implemented)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>JSON Data</Label>
              <Textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='Paste JSON data here...'
                rows={15}
                className="font-mono text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setImportDialogOpen(false); setImportText(""); }}>
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={isImporting || !importText.trim()}>
              {isImporting ? "Importing..." : "Import Products"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function OwnerProductsPage() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <OwnerProductsContent />
    </Suspense>
  );
}