"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProducts, useProductStore } from "@/lib/store/useProductStore";
import { useInventoryStore, useLowStockAlerts } from "@/lib/store/useInventoryStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { AlertTriangle, CheckCircle, Edit, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function LowStockAlerts() {
  const { currentUser } = useAuthStore();
  const allProducts = useProducts({});
  const products = allProducts.filter((p) => p.status === "active");
  const unacknowledgedAlerts = useLowStockAlerts({ acknowledged: false });
  const acknowledgedAlerts = useLowStockAlerts({ acknowledged: true });
  const updateProduct = useProductStore((state) => state.updateProduct);
  const acknowledgeAlert = useInventoryStore((state) => state.acknowledgeAlert);
  const checkLowStock = useInventoryStore((state) => state.checkLowStock);

  const [editingThresholds, setEditingThresholds] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState<"alerts" | "thresholds">("alerts");

  const handleAcknowledge = (productId: string) => {
    if (!currentUser) return;
    acknowledgeAlert(productId, currentUser.id);
  };

  const handleThresholdChange = (productId: string, value: number) => {
    setEditingThresholds((prev) => ({ ...prev, [productId]: value }));
  };

  const handleSaveThreshold = (productId: string) => {
    const newThreshold = editingThresholds[productId];
    if (newThreshold !== undefined && newThreshold >= 0) {
      updateProduct(productId, { lowStockThreshold: newThreshold });
      // Re-check low stock after threshold change
      checkLowStock();
      setEditingThresholds((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }
  };

  const getSeverityBadge = (severity: string) => {
    return severity === "critical" ? "destructive" : "warning";
  };

  const getStockStatus = (product: typeof products[0]) => {
    const available = product.availableStock ?? 0;
    if (available <= 0) return "out-of-stock";
    if (available <= product.lowStockThreshold) return "low-stock";
    return "in-stock";
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value: "alerts" | "thresholds") => setActiveTab(value)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="alerts">Alerts ({unacknowledgedAlerts.length + acknowledgedAlerts.length})</TabsTrigger>
          <TabsTrigger value="thresholds">Threshold Configuration</TabsTrigger>
        </TabsList>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-4">
          {/* Unacknowledged Alerts */}
          {unacknowledgedAlerts.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground">Unacknowledged Alerts</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-center">Available</TableHead>
                    <TableHead className="text-center">Threshold</TableHead>
                    <TableHead className="text-center">Severity</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {unacknowledgedAlerts
                    .sort((a, b) => {
                      if (a.severity !== b.severity) return a.severity === "critical" ? -1 : 1;
                      return a.currentStock - b.currentStock;
                    })
                    .map((alert) => (
                      <TableRow key={alert.productId}>
                        <TableCell className="font-medium">{alert.productName}</TableCell>
                        <TableCell className="text-muted-foreground font-mono">{alert.sku}</TableCell>
                        <TableCell className="text-center font-mono text-destructive">{alert.currentStock}</TableCell>
                        <TableCell className="text-center font-mono">{alert.threshold}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={getSeverityBadge(alert.severity)}>
                            {alert.severity}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAcknowledge(alert.productId)}
                            className="gap-1"
                          >
                            <CheckCircle className="w-3 h-3" />
                            Acknowledge
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Acknowledged Alerts */}
          {acknowledgedAlerts.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">Acknowledged Alerts</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-center">Available</TableHead>
                    <TableHead className="text-center">Threshold</TableHead>
                    <TableHead className="text-center">Severity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {acknowledgedAlerts.map((alert) => (
                    <TableRow key={alert.productId}>
                      <TableCell className="font-medium">{alert.productName}</TableCell>
                      <TableCell className="text-muted-foreground font-mono">{alert.sku}</TableCell>
                      <TableCell className="text-center font-mono">{alert.currentStock}</TableCell>
                      <TableCell className="text-center font-mono">{alert.threshold}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={getSeverityBadge(alert.severity)}>
                          {alert.severity}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {unacknowledgedAlerts.length === 0 && acknowledgedAlerts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <p>No low stock alerts</p>
            </div>
          )}
        </TabsContent>

        {/* Threshold Configuration Tab */}
        <TabsContent value="thresholds" className="space-y-4">
          <div className="space-y-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-center">Available Stock</TableHead>
                  <TableHead className="text-center">Current Threshold</TableHead>
                  <TableHead className="text-center">New Threshold</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products
                  .filter((p) => p.lowStockThreshold > 0)
                  .map((product) => {
                    const available = product.availableStock ?? 0;
                    const isEditing = editingThresholds[product.id] !== undefined;
                    const newThreshold = editingThresholds[product.id] ?? product.lowStockThreshold;
                    const status = getStockStatus(product);

                    return (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-muted-foreground font-mono">{product.sku}</TableCell>
                        <TableCell className="text-center font-mono">
                          <span className={cn(
                            status === "out-of-stock" && "text-destructive",
                            status === "low-stock" && "text-warning",
                            status === "in-stock" && "text-success"
                          )}>
                            {available}
                          </span>
                        </TableCell>
                        <TableCell className="text-center font-mono">{product.lowStockThreshold}</TableCell>
                        <TableCell className="text-center">
                          {isEditing ? (
                            <Input
                              type="number"
                              min="0"
                              step="1"
                              value={newThreshold}
                              onChange={(e) => handleThresholdChange(product.id, parseInt(e.target.value) || 0)}
                              className="w-24 text-center"
                            />
                          ) : (
                            <span className="font-mono">{product.lowStockThreshold}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={
                            status === "out-of-stock" ? "destructive" :
                            status === "low-stock" ? "warning" : "success"
                          }>
                            {status.replace("-", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" onClick={() => handleSaveThreshold(product.id)}>
                                <Save className="w-3 h-3" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => setEditingThresholds((prev) => { const next = { ...prev }; delete next[product.id]; return next; })}>
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button variant="ghost" size="icon" onClick={() => setEditingThresholds((prev) => ({ ...prev, [product.id]: product.lowStockThreshold }))}>
                              <Edit className="w-3 h-3" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}