"use client";

import React, { useState } from "react";
import { Plus, ChevronDown, ChevronUp, Download, ScanLine, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { format } from "date-fns";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { useProductStore } from "@/lib/store/useProductStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useToast } from "@/components/ui/use-toast";
import { ProductVariation, StockMovement } from "@/types/entities";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

const STOCK_MOVEMENT_TYPES = [
  { value: "in", label: "Stock In", color: "bg-green-100 text-green-800" },
  { value: "out", label: "Stock Out", color: "bg-blue-100 text-blue-800" },
  { value: "adjustment", label: "Adjustment", color: "bg-amber-100 text-amber-800" },
  { value: "reservation", label: "Reservation", color: "bg-purple-100 text-purple-800" },
  { value: "release", label: "Release", color: "bg-indigo-100 text-indigo-800" },
  { value: "count", label: "Stock Count", color: "bg-gray-100 text-gray-800" },
  { value: "transfer", label: "Transfer", color: "bg-teal-100 text-teal-800" },
] as const;

const STOCK_MOVEMENT_REASONS = {
  in: [
    { value: "purchase-order", label: "Purchase Order Received" },
    { value: "return", label: "Customer Return" },
    { value: "transfer-in", label: "Transfer In" },
    { value: "correction", label: "Correction/Adjustment" },
    { value: "found", label: "Found Items" },
  ],
  out: [
    { value: "pos-order", label: "POS Sale" },
    { value: "online-order", label: "Online Order" },
    { value: "transfer-out", label: "Transfer Out" },
    { value: "damage", label: "Damaged" },
    { value: "theft", label: "Theft/Loss" },
    { value: "expired", label: "Expired" },
    { value: "correction", label: "Correction/Adjustment" },
  ],
  adjustment: [
    { value: "count", label: "Stock Count Adjustment" },
    { value: "correction", label: "Data Correction" },
    { value: "revaluation", label: "Revaluation" },
  ],
  reservation: [
    { value: "online-order", label: "Online Order Reservation" },
    { value: "pos-hold", label: "POS Hold" },
    { value: "manual", label: "Manual Reservation" },
  ],
  release: [
    { value: "cancelled", label: "Order Cancelled" },
    { value: "expired", label: "Reservation Expired" },
    { value: "manual", label: "Manual Release" },
  ],
  count: [
    { value: "scheduled", label: "Scheduled Count" },
    { value: "cycle", label: "Cycle Count" },
    { value: "spot", label: "Spot Check" },
  ],
  transfer: [
    { value: "branch", label: "Branch Transfer" },
    { value: "warehouse", label: "Warehouse Transfer" },
    { value: "vehicle", label: "Vehicle Load/Unload" },
  ],
} as const;

// Reference type options matching Owner dialog Zod schemas
const REFERENCE_TYPES = {
  in: [
    { value: "purchase-order", label: "Purchase Order" },
    { value: "return", label: "Return" },
    { value: "transfer", label: "Transfer" },
    { value: "stock-count", label: "Stock Count" },
    { value: "adjustment", label: "Adjustment" },
  ] as const,
  out: [
    { value: "pos-order", label: "POS Order" },
    { value: "online-order", label: "Online Order" },
    { value: "adjustment", label: "Adjustment" },
    { value: "stock-count", label: "Stock Count" },
    { value: "transfer", label: "Transfer" },
    { value: "damage", label: "Damage" },
    { value: "theft", label: "Theft" },
  ] as const,
  adjustment: [
    { value: "adjustment", label: "Adjustment" },
    { value: "stock-count", label: "Stock Count" },
    { value: "damage", label: "Damage" },
    { value: "theft", label: "Theft" },
    { value: "correction", label: "Correction" },
  ] as const,
};

export default function AssistantInventoryStock() {
  const { products } = useProductStore();
  const { recordStockIn, recordStockOut, recordAdjustment, getMovements: getInventoryMovements } = useInventoryStore();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"in" | "out" | "adjust" | "scan" | "history">("in");

  const handleTabChange = (value: string) => {
    setActiveTab(value as "in" | "out" | "adjust" | "scan" | "history");
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedType, setSelectedType] = useState<StockMovement["type"] | "">("");

  const handleTypeChange = (value: string) => {
    setSelectedType(value as StockMovement["type"] | "");
    setCurrentPage(1);
  };
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({ key: "createdAt", direction: "desc" });
  const itemsPerPage = 10;

  // Form states
  const [showStockInDialog, setShowStockInDialog] = useState(false);
  const [showStockOutDialog, setShowStockOutDialog] = useState(false);
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [selectedVariation, setSelectedVariation] = useState<string>("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [referenceType, setReferenceType] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [notes, setNotes] = useState("");
  const [scannedCode, setScannedCode] = useState("");
  const [scanResult, setScanResult] = useState<{ product: typeof products[0]; variation: ProductVariation } | null>(null);

  // Sort handler - toggles direction when same key clicked, otherwise sets new key with default desc
  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
    // Reset to first page when sort changes
    setCurrentPage(1);
  };

  // Filtered products for dialogs
  const filteredProducts = products.filter((p: typeof products[0]) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.variations.some((v: typeof products[0]["variations"][0]) => v.sku.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = !selectedCategory || p.categoryId === selectedCategory;
    return matchesSearch && matchesCategory && p.status === "active";
  });

  const categories = [...new Set(products.map((p: typeof products[0]) => ({ id: p.categoryId, name: p.categoryName || p.category })))];

  // Get available variations for selected product
  const availableVariations = selectedProduct
    ? products.find((p: typeof products[0]) => p.id === selectedProduct)?.variations || []
    : [];

  // Get stock info for selected variation
  const selectedVariationData = availableVariations.find((v: typeof availableVariations[0]) => v.id === selectedVariation);

  // Filtered movements for history tab - use inventory store's authoritative movements
  const filteredMovements = getInventoryMovements({
    type: selectedType || undefined,
    startDate: dateFrom || undefined,
    endDate: dateTo || undefined,
  });

  // Apply client-side sorting to filtered movements (non-mutating)
  const sortedMovements = React.useMemo(() => {
    return [...filteredMovements].sort((a, b) => {
      const { key, direction } = sortConfig;
      let comparison = 0;

      switch (key) {
        case "createdAt":
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "type":
          comparison = a.type.localeCompare(b.type);
          break;
        case "productName":
          comparison = a.productName.localeCompare(b.productName);
          break;
        case "quantity":
          comparison = a.quantity - b.quantity;
          break;
        default:
          comparison = 0;
      }

      return direction === "asc" ? comparison : -comparison;
    });
  }, [filteredMovements, sortConfig]);

  const handleSubmitStockMovement = async (type: StockMovement["type"]) => {
    if (!selectedProduct || !selectedVariation || !quantity || !reason) {
      toast({ title: "Validation Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }

    // Require authenticated user - no silent fallback
    const currentUser = useAuthStore.getState().currentUser;
    if (!currentUser) {
      toast({ title: "Authentication Required", description: "Please select Assistant role before recording stock movements", variant: "destructive" });
      return;
    }

    const variation = availableVariations.find((v) => v.id === selectedVariation);
    if (!variation) return;

    setIsLoading(true);
    try {
      if (type === "in") {
        const qty = parseInt(quantity);
        if (isNaN(qty) || qty <= 0) {
          toast({ title: "Validation Error", description: "Quantity must be a positive number", variant: "destructive" });
          setIsLoading(false);
          return;
        }

        recordStockIn({
          productId: selectedProduct,
          variationId: selectedVariation,
          quantity: qty,
          reason,
          referenceId: referenceId || undefined,
          referenceType: referenceType as StockMovement["referenceType"] || undefined,
          performedBy: currentUser.id,
          performedByName: currentUser.name,
          notes,
        });

        toast({ title: "Success", description: "Stock In recorded" });
      } else if (type === "out") {
        const qty = parseInt(quantity);
        if (isNaN(qty) || qty <= 0) {
          toast({ title: "Validation Error", description: "Quantity must be a positive number", variant: "destructive" });
          setIsLoading(false);
          return;
        }

        const availableStock = variation.stock - variation.reservedStock;
        if (qty > availableStock) {
          toast({ title: "Insufficient Stock", description: `Only ${availableStock} units available (Physical: ${variation.stock}, Reserved: ${variation.reservedStock})`, variant: "destructive" });
          setIsLoading(false);
          return;
        }

        recordStockOut({
          productId: selectedProduct,
          variationId: selectedVariation,
          quantity: qty,
          reason,
          referenceId: referenceId || undefined,
          referenceType: referenceType as StockMovement["referenceType"] || undefined,
          performedBy: currentUser.id,
          performedByName: currentUser.name,
          notes,
        });

        toast({ title: "Success", description: "Stock Out recorded" });
      } else if (type === "adjustment") {
        const delta = parseInt(quantity);
        if (isNaN(delta)) {
          toast({ title: "Validation Error", description: "Adjustment must be a valid number", variant: "destructive" });
          setIsLoading(false);
          return;
        }

        const newPhysicalStock = variation.stock + delta;

        // Pre-validation: resulting physical stock cannot be negative
        if (newPhysicalStock < 0) {
          toast({ title: "Invalid Adjustment", description: `Resulting stock would be negative (${newPhysicalStock}). Current stock: ${variation.stock}`, variant: "destructive" });
          setIsLoading(false);
          return;
        }

        // Pre-validation: resulting physical stock cannot be below reserved stock
        if (newPhysicalStock < variation.reservedStock) {
          toast({ title: "Invalid Adjustment", description: `Resulting stock (${newPhysicalStock}) cannot be below reserved stock (${variation.reservedStock})`, variant: "destructive" });
          setIsLoading(false);
          return;
        }

        recordAdjustment({
          productId: selectedProduct,
          variationId: selectedVariation,
          newQuantity: newPhysicalStock,
          reason,
          referenceId: referenceId || undefined,
          referenceType: referenceType as StockMovement["referenceType"] || undefined,
          performedBy: currentUser.id,
          performedByName: currentUser.name,
          notes,
        });

        toast({ title: "Success", description: "Adjustment recorded" });
      }

      closeAllDialogs();
    } catch (err) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed to record movement", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const closeAllDialogs = () => {
    setShowStockInDialog(false);
    setShowStockOutDialog(false);
    setShowAdjustDialog(false);
    setSelectedProduct("");
    setSelectedVariation("");
    setQuantity("");
    setReason("");
    setReferenceId("");
    setNotes("");
  };

  const handleScan = () => {
    if (!scannedCode.trim()) {
      toast({ title: "Scan Required", description: "Please enter or scan a barcode/QR code", variant: "destructive" });
      return;
    }

    // Search by product SKU or variation SKU
    const product = products.find(
      (p) => p.sku === scannedCode || p.variations.some((v) => v.sku === scannedCode)
    );

    if (product) {
      const variation = product.variations.find((v) => v.sku === scannedCode) || product.variations[0];
      setScanResult({ product, variation });
      setSelectedProduct(product.id);
      setSelectedVariation(variation.id);
      toast({ title: "Found", description: `${product.name} - ${variation.name}` });
    } else {
      setScanResult(null);
      toast({ title: "Not Found", description: "No product matches this code", variant: "destructive" });
    }
  };

  const handleScanSubmit = (type: StockMovement["type"]) => {
    if (scanResult) {
      setSelectedProduct(scanResult.product.id);
      setSelectedVariation(scanResult.variation.id);
      if (type === "in") setShowStockInDialog(true);
      else if (type === "out") setShowStockOutDialog(true);
      else setShowAdjustDialog(true);
      setScannedCode("");
      setScanResult(null);
    }
  };

  // Pagination for history
  const totalPages = Math.ceil(sortedMovements.length / itemsPerPage);
  const paginatedMovements = sortedMovements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getMovementTypeInfo = (type: StockMovement["type"]) => {
    return STOCK_MOVEMENT_TYPES.find((t) => t.value === type) || { value: type, label: type, color: "bg-gray-100 text-gray-800" };
  };

  const getReasonLabel = (type: StockMovement["type"], reasonValue: string) => {
    const reasons = STOCK_MOVEMENT_REASONS[type as keyof typeof STOCK_MOVEMENT_REASONS];
    if (!reasons) return reasonValue;
    const found = reasons.find((r) => r.value === reasonValue);
    return found?.label || reasonValue;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inventory Stock</h1>
          <p className="text-muted-foreground">Manage stock movements: in, out, adjustments, and history</p>
        </div>
        <SimulatedBadge label="Prototype Data" />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="in">Stock In</TabsTrigger>
          <TabsTrigger value="out">Stock Out</TabsTrigger>
          <TabsTrigger value="adjust">Adjust</TabsTrigger>
          <TabsTrigger value="scan">Barcode Scan</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        {/* Stock In Tab */}
        <TabsContent value="in" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={() => setShowStockInDialog(true)} className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" /> Record Stock In
            </Button>
            <div className="flex-1 flex gap-2">
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-xs"
              />
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead onClick={() => handleSort("name")} className="cursor-pointer select-none">
                    Product <ChevronDown className="w-4 h-4 inline ml-1" />
                  </TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Variations</TableHead>
                  <TableHead className="text-right">Available Stock</TableHead>
                  <TableHead className="text-right w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No products found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((product, index) => (
                    <TableRow key={product.id}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                      <TableCell>{product.categoryName || product.category}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {product.variations.map((v) => (
                            <Badge key={v.id} variant="secondary" className="text-xs">
                              {v.name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {product.availableStock?.toLocaleString() || 0}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedProduct(product.id);
                            setSelectedVariation(product.variations[0]?.id || "");
                            setShowStockInDialog(true);
                          }}
                        >
                          Stock In
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Stock Out Tab */}
        <TabsContent value="out" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button variant="outline" onClick={() => setShowStockOutDialog(true)} className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" /> Record Stock Out
            </Button>
            <div className="flex-1 flex gap-2">
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-xs"
              />
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead onClick={() => handleSort("name")} className="cursor-pointer select-none">
                    Product <ChevronDown className="w-4 h-4 inline ml-1" />
                  </TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Variations</TableHead>
                  <TableHead className="text-right">Available Stock</TableHead>
                  <TableHead className="text-right w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No products found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((product, index) => (
                    <TableRow key={product.id}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                      <TableCell>{product.categoryName || product.category}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {product.variations.map((v) => (
                            <Badge key={v.id} variant="secondary" className="text-xs">
                              {v.name} ({v.stock - v.reservedStock})
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {product.availableStock?.toLocaleString() || 0}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedProduct(product.id);
                            setSelectedVariation(product.variations[0]?.id || "");
                            setShowStockOutDialog(true);
                          }}
                        >
                          Stock Out
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Adjust Tab */}
        <TabsContent value="adjust" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button variant="outline" onClick={() => setShowAdjustDialog(true)} className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" /> Record Adjustment
            </Button>
            <div className="flex-1 flex gap-2">
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-xs"
              />
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Variation</TableHead>
                  <TableHead className="text-right">Current Stock</TableHead>
                  <TableHead className="text-right">Adjustment</TableHead>
                  <TableHead className="text-right w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products
                  .filter((p) => p.status === "active")
                  .flatMap((p) =>
                    p.variations.map((v) => ({
                      product: p,
                      variation: v,
                    }))
                  )
                  .map((item, index) => (
                    <TableRow key={`${item.product.id}-${item.variation.id}`}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium">{item.product.name}</TableCell>
                      <TableCell className="font-mono text-sm">{item.variation.sku}</TableCell>
                      <TableCell>{item.product.categoryName || item.product.category}</TableCell>
                      <TableCell>{item.variation.name}</TableCell>
                      <TableCell className="text-right font-mono">{item.variation.stock.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          placeholder="+/- qty"
                          className="w-[100px]"
                          onChange={(e) => {
                            setQuantity(e.target.value);
                            setSelectedProduct(item.product.id);
                            setSelectedVariation(item.variation.id);
                          }}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedProduct(item.product.id);
                            setSelectedVariation(item.variation.id);
                            setShowAdjustDialog(true);
                          }}
                        >
                          Adjust
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Barcode Scan Tab */}
        <TabsContent value="scan" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScanLine className="w-5 h-5" /> Quick Barcode Scan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="scan-code">Scan or Enter Barcode/QR</Label>
                  <div className="flex gap-2">
                    <Input
                      id="scan-code"
                      placeholder="Enter or scan barcode..."
                      value={scannedCode}
                      onChange={(e) => setScannedCode(e.target.value)}
                      className="flex-1"
                    />
                    <Button onClick={handleScan}>
                      <ScanLine className="w-4 h-4 mr-2" /> Scan
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Supports product SKU or variation SKU. Camera scanning simulated.
                  </p>
                </div>

                {scanResult && (
                  <div className="space-y-2 p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="font-medium text-green-800">Product Found</p>
                    <p className="font-medium">{scanResult.product.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {scanResult.variation.name} • SKU: {scanResult.variation.sku} • Stock: {scanResult.variation.stock}
                    </p>
                    <div className="flex gap-2 pt-2">
                      <Button onClick={() => handleScanSubmit("in")}>Stock In</Button>
                      <Button variant="outline" onClick={() => handleScanSubmit("out")}>Stock Out</Button>
                      <Button variant="outline" onClick={() => handleScanSubmit("adjustment")}>Adjust</Button>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-blue-200">
                  <CardContent className="pt-6">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setSelectedProduct(scanResult?.product.id || "");
                        setSelectedVariation(scanResult?.variation.id || "");
                        setShowStockInDialog(true);
                      }}
                      disabled={!scanResult}
                    >
                      <Plus className="w-4 h-4 mr-2" /> Record Stock In
                    </Button>
                  </CardContent>
                </Card>
                <Card className="border-red-200">
                  <CardContent className="pt-6">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setSelectedProduct(scanResult?.product.id || "");
                        setSelectedVariation(scanResult?.variation.id || "");
                        setShowStockOutDialog(true);
                      }}
                      disabled={!scanResult}
                    >
                      <Plus className="w-4 h-4 mr-2" /> Record Stock Out
                    </Button>
                  </CardContent>
                </Card>
                <Card className="border-amber-200">
                  <CardContent className="pt-6">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setSelectedProduct(scanResult?.product.id || "");
                        setSelectedVariation(scanResult?.variation.id || "");
                        setShowAdjustDialog(true);
                      }}
                      disabled={!scanResult}
                    >
                      <Plus className="w-4 h-4 mr-2" /> Record Adjustment
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 flex gap-2 flex-wrap">
              <Select value={selectedType} onValueChange={handleTypeChange}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Types</SelectItem>
                  {STOCK_MOVEMENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }}
                placeholder="From"
                className="w-[160px]"
              />
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }}
                placeholder="To"
                className="w-[160px]"
              />
              <Button variant="outline" onClick={() => { handleTypeChange(""); setDateFrom(""); setDateTo(""); setCurrentPage(1); }}>
                Clear Filters
              </Button>
            </div>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" /> Export CSV
            </Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead onClick={() => handleSort("createdAt")} className="cursor-pointer select-none">
                    Date {sortConfig.key === "createdAt" ? (sortConfig.direction === "asc" ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />) : <ChevronDown className="w-4 h-4 inline ml-1 opacity-50" />}
                  </TableHead>
                  <TableHead onClick={() => handleSort("type")} className="cursor-pointer select-none">
                    Type {sortConfig.key === "type" ? (sortConfig.direction === "asc" ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />) : <ChevronDown className="w-4 h-4 inline ml-1 opacity-50" />}
                  </TableHead>
                  <TableHead onClick={() => handleSort("productName")} className="cursor-pointer select-none">
                    Product {sortConfig.key === "productName" ? (sortConfig.direction === "asc" ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />) : <ChevronDown className="w-4 h-4 inline ml-1 opacity-50" />}
                  </TableHead>
                  <TableHead>Variation</TableHead>
                  <TableHead onClick={() => handleSort("quantity")} className="text-right cursor-pointer select-none">
                    Qty Change {sortConfig.key === "quantity" ? (sortConfig.direction === "asc" ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />) : <ChevronDown className="w-4 h-4 inline ml-1 opacity-50" />}
                  </TableHead>
                  <TableHead className="text-right">New Stock</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Performed By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedMovements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      No stock movements found
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedMovements.map((movement, index) => {
                    const typeInfo = getMovementTypeInfo(movement.type);
                    const isPositive = movement.quantity > 0;
                    return (
                      <TableRow key={movement.id}>
                        <TableCell className="text-muted-foreground">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {format(new Date(movement.createdAt), "MMM d, yyyy HH:mm")}
                        </TableCell>
                        <TableCell>
                          <Badge className={typeInfo.color}>
                            {typeInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{movement.productName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {movement.variationId ? "Variation" : "Default"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          <span className={isPositive ? "text-green-600" : "text-red-600"}>
                            {isPositive ? "+" : ""}{movement.quantity}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono">{movement.newStock.toLocaleString()}</TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">
                          {getReasonLabel(movement.type, movement.reason)}
                        </TableCell>
                        <TableCell className="text-sm font-mono">
                          {movement.referenceId || "—"}
                        </TableCell>
                        <TableCell className="text-sm">{movement.performedByName}</TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={10} className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">
                      Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, sortedMovements.length)} of {sortedMovements.length} movements
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Stock In Dialog */}
      <Dialog open={showStockInDialog} onOpenChange={setShowStockInDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Stock In</DialogTitle>
            <DialogDescription>Add inventory received from suppliers, returns, or transfers</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleSubmitStockMovement("in"); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="stock-in-product">Product *</Label>
              <Select value={selectedProduct} onValueChange={(v) => { setSelectedProduct(v); setSelectedVariation(""); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {filteredProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-in-variation">Variation *</Label>
              <Select value={selectedVariation} onValueChange={setSelectedVariation}>
                <SelectTrigger>
                  <SelectValue placeholder="Select variation" />
                </SelectTrigger>
                <SelectContent>
                  {availableVariations.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name} - Stock: {v.stock} - SKU: {v.sku}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedVariationData && (
              <Alert className="bg-blue-50 border-blue-200">
                <AlertDescription className="text-sm">
                  Current Stock: <strong>{selectedVariationData.stock}</strong> | Reserved: <strong>{selectedVariationData.reservedStock}</strong> | Available: <strong>{selectedVariationData.stock - selectedVariationData.reservedStock}</strong>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="stock-in-quantity">Quantity *</Label>
              <Input
                id="stock-in-quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-in-reason">Reason *</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_MOVEMENT_REASONS.in.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-in-reference-type">Reference Type *</Label>
              <Select value={referenceType} onValueChange={setReferenceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reference type" />
                </SelectTrigger>
                <SelectContent>
                  {REFERENCE_TYPES.in.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-in-reference">Reference ID (PO Number, etc.)</Label>
              <Input
                id="stock-in-reference"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="PO-12345, RMA-67890"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-in-notes">Notes</Label>
              <Textarea
                id="stock-in-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeAllDialogs}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Record Stock In
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Stock Out Dialog */}
      <Dialog open={showStockOutDialog} onOpenChange={setShowStockOutDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Stock Out</DialogTitle>
            <DialogDescription>Remove inventory for sales, transfers, damage, or other reasons</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleSubmitStockMovement("out"); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="stock-out-product">Product *</Label>
              <Select value={selectedProduct} onValueChange={(v) => { setSelectedProduct(v); setSelectedVariation(""); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {filteredProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-out-variation">Variation *</Label>
              <Select value={selectedVariation} onValueChange={setSelectedVariation}>
                <SelectTrigger>
                  <SelectValue placeholder="Select variation" />
                </SelectTrigger>
                <SelectContent>
                  {availableVariations.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name} - Available: {v.stock - v.reservedStock} - SKU: {v.sku}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedVariationData && (
              <Alert className={selectedVariationData.stock - selectedVariationData.reservedStock <= 10 ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"}>
                <AlertDescription className="text-sm">
                  Current Stock: <strong>{selectedVariationData.stock}</strong> | Reserved: <strong>{selectedVariationData.reservedStock}</strong> | Available: <strong>{selectedVariationData.stock - selectedVariationData.reservedStock}</strong>
                  {selectedVariationData.stock - selectedVariationData.reservedStock <= 10 && " ⚠️ Low stock!"}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="stock-out-quantity">Quantity *</Label>
              <Input
                id="stock-out-quantity"
                type="number"
                min="1"
                max={selectedVariationData ? selectedVariationData.stock - selectedVariationData.reservedStock : undefined}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-out-reason">Reason *</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_MOVEMENT_REASONS.out.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-out-reference-type">Reference Type *</Label>
              <Select value={referenceType} onValueChange={setReferenceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reference type" />
                </SelectTrigger>
                <SelectContent>
                  {REFERENCE_TYPES.out.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-out-reference">Reference ID (Order Number, etc.)</Label>
              <Input
                id="stock-out-reference"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="ORD-12345, TRF-67890"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-out-notes">Notes</Label>
              <Textarea
                id="stock-out-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeAllDialogs}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading} variant="destructive">
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Record Stock Out
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Adjust Dialog */}
      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Adjustment</DialogTitle>
            <DialogDescription>Adjust inventory for count discrepancies, corrections, or revaluation</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleSubmitStockMovement("adjustment"); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="adj-product">Product *</Label>
              <Select value={selectedProduct} onValueChange={(v) => { setSelectedProduct(v); setSelectedVariation(""); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {products.filter((p) => p.status === "active").map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adj-variation">Variation *</Label>
              <Select value={selectedVariation} onValueChange={setSelectedVariation}>
                <SelectTrigger>
                  <SelectValue placeholder="Select variation" />
                </SelectTrigger>
                <SelectContent>
                  {availableVariations.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name} - Stock: {v.stock} - SKU: {v.sku}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedVariationData && (
              <Alert className="bg-gray-50 border-gray-200">
                <AlertDescription className="text-sm">
                  Current Stock: <strong>{selectedVariationData.stock}</strong> | Reserved: <strong>{selectedVariationData.reservedStock}</strong> | Available: <strong>{selectedVariationData.stock - selectedVariationData.reservedStock}</strong>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="adj-quantity">Adjustment Quantity *</Label>
              <Input
                id="adj-quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Positive to add, negative to remove (e.g., +5 or -3)"
                required
              />
              <p className="text-xs text-muted-foreground">Use positive numbers to increase stock, negative to decrease</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adj-reason">Reason *</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_MOVEMENT_REASONS.adjustment.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adj-reference-type">Reference Type *</Label>
              <Select value={referenceType} onValueChange={setReferenceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reference type" />
                </SelectTrigger>
                <SelectContent>
                  {REFERENCE_TYPES.adjustment.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adj-reference">Reference ID (Optional)</Label>
              <Input
                id="adj-reference"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="COUNT-001, CORR-002"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="adj-notes">Notes *</Label>
              <Textarea
                id="adj-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Explain the reason for adjustment"
                rows={3}
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeAllDialogs}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Record Adjustment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}