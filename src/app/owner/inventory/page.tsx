"use client";

import { useState, useCallback, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Package, Plus, Warehouse, BarChart3, AlertTriangle } from "lucide-react";
import { useProducts, useCategories } from "@/lib/store/useProductStore";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { InventoryFilters } from "@/components/owner/inventory/InventoryFilters";
import { InventoryProductTable } from "@/components/owner/inventory/InventoryProductTable";
import { StockMovementTable } from "@/components/owner/inventory/StockMovementTable";
import { LowStockAlerts } from "@/components/owner/inventory/LowStockAlerts";
import { StockInDialog } from "@/components/owner/inventory/StockInDialog";
import { StockOutDialog } from "@/components/owner/inventory/StockOutDialog";
import { AdjustmentDialog } from "@/components/owner/inventory/AdjustmentDialog";

function InventoryPageContent() {
  const products = useProducts({});
  const categories = useCategories();
  const checkLowStock = useInventoryStore((state) => state.checkLowStock);

  const [activeTab, setActiveTab] = useState<"products" | "movements" | "alerts">("products");
  const [stockInOpen, setStockInOpen] = useState(false);
  const [stockOutOpen, setStockOutOpen] = useState(false);
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);

  // Filters state
  const [filters, setFilters] = useState<{
    search: string;
    categoryId: string;
    stockStatus: "all" | "in-stock" | "low-stock" | "out-of-stock";
    sortBy: "name" | "sku" | "stock" | "price";
    sortOrder: "asc" | "desc";
  }>({
    search: "",
    categoryId: "",
    stockStatus: "all",
    sortBy: "name",
    sortOrder: "asc",
  });

  const filteredProducts = products.filter((product) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !product.name.toLowerCase().includes(q) &&
        !product.sku.toLowerCase().includes(q) &&
        !product.description?.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filters.categoryId && product.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.stockStatus !== "all") {
      const available = product.availableStock ?? 0;
      const status = available <= 0 ? "out-of-stock" : available <= product.lowStockThreshold ? "low-stock" : "in-stock";
      if (status !== filters.stockStatus) return false;
    }
    return true;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let aVal: string | number, bVal: string | number;
    switch (filters.sortBy) {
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
    }
    if (aVal < bVal) return filters.sortOrder === "asc" ? -1 : 1;
    if (aVal > bVal) return filters.sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const handleStockIn = useCallback((productId: string, variationId?: string) => {
    setSelectedProductId(productId);
    setSelectedVariationId(variationId || null);
    setStockInOpen(true);
  }, []);

  const handleStockOut = useCallback((productId: string, variationId?: string) => {
    setSelectedProductId(productId);
    setSelectedVariationId(variationId || null);
    setStockOutOpen(true);
  }, []);

  const handleAdjustment = useCallback((productId: string, variationId?: string) => {
    setSelectedProductId(productId);
    setSelectedVariationId(variationId || null);
    setAdjustmentOpen(true);
  }, []);

  const handleSuccess = useCallback(() => {
    checkLowStock();
  }, [checkLowStock]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inventory Management</h1>
          <p className="text-muted-foreground">Manage stock levels, movements, and alerts</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { setSelectedProductId(null); setSelectedVariationId(null); setStockInOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          Stock In
        </Button>
        <Button variant="outline" onClick={() => { setSelectedProductId(null); setSelectedVariationId(null); setStockOutOpen(true); }}>
          <Package className="w-4 h-4 mr-2" />
          Stock Out
        </Button>
        <Button variant="outline" onClick={() => { setSelectedProductId(null); setSelectedVariationId(null); setAdjustmentOpen(true); }}>
          <Warehouse className="w-4 h-4 mr-2" />
          Adjust Stock
        </Button>
        <Button variant="outline" onClick={() => checkLowStock()}>
          <AlertTriangle className="w-4 h-4 mr-2" />
          Refresh Alerts
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value: "products" | "movements" | "alerts") => setActiveTab(value)} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="products">
            <Package className="w-4 h-4 mr-2" />
            Products
          </TabsTrigger>
          <TabsTrigger value="movements">
            <BarChart3 className="w-4 h-4 mr-2" />
            Stock Movements
          </TabsTrigger>
          <TabsTrigger value="alerts">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Low Stock Alerts
          </TabsTrigger>
        </TabsList>

        {/* Products Tab */}
        <TabsContent value="products">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Product Inventory
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <InventoryFilters
                categories={categories}
                onFiltersChange={(f) => setFilters(f)}
              />
              <InventoryProductTable
                products={sortedProducts}
                categories={categories}
                onStockIn={handleStockIn}
                onStockOut={handleStockOut}
                onAdjustment={handleAdjustment}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stock Movements Tab */}
        <TabsContent value="movements">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Stock Movement History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StockMovementTable />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Low Stock Alerts Tab */}
        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning" />
                Low Stock Alerts & Thresholds
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LowStockAlerts />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Stock In Dialog */}
      <StockInDialog
        open={stockInOpen}
        onOpenChange={setStockInOpen}
        onSuccess={handleSuccess}
      />

      {/* Stock Out Dialog */}
      <StockOutDialog
        open={stockOutOpen}
        onOpenChange={setStockOutOpen}
        onSuccess={handleSuccess}
      />

      {/* Adjustment Dialog */}
      <AdjustmentDialog
        open={adjustmentOpen}
        onOpenChange={setAdjustmentOpen}
        onSuccess={handleSuccess}
        initialProductId={selectedProductId || undefined}
        initialVariationId={selectedVariationId || undefined}
      />
    </div>
  );
}

// Wrapper with Suspense for hydration
export default function InventoryPage() {
  return (
    <Suspense fallback={
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-muted rounded w-1/4" />
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    }>
      <InventoryPageContent />
    </Suspense>
  );
}