"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle, X, Loader2, Shield, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface ConflictReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  queueItemId: string;
}

interface ConflictItem {
  sku: string;
  productName: string;
  variationName?: string;
  offlineQuantity: number;
  serverStock: number;
  unitPrice: number;
  resolution: "force" | "void" | "adjust";
  adjustedQuantity: number;
}

export function ConflictReviewModal({ open, onOpenChange, queueItemId }: ConflictReviewModalProps) {
  const { offlineQueue, resolveConflict } = usePOSStore();
  const { currentRole } = useAuthStore();
  const { can } = usePermissions();

  const queueItem = offlineQueue.find((item) => item.id === queueItemId);
  const isOwner = currentRole === "owner";
  const canForce = isOwner || can("force_offline_sync");

  // Compute initial conflict items from queueItem to avoid setState in effect
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const initialConflictItems = React.useMemo((): ConflictItem[] => {
    if (!queueItem?.conflictData) return [];
    return queueItem.order.items.map((item) => {
      const serverStock = queueItem.conflictData?.serverStock[item.sku] ?? 0;
      const offlineQty = queueItem.conflictData?.offlineQuantities[item.sku] ?? item.quantity;
      return {
        sku: item.sku,
        productName: item.productName,
        variationName: item.variationName,
        offlineQuantity: offlineQty,
        serverStock,
        unitPrice: item.unitPrice,
        resolution: serverStock >= offlineQty ? "force" : "adjust",
        adjustedQuantity: Math.min(offlineQty, serverStock),
      };
    });
  }, [queueItem?.conflictData, queueItem?.order.items]);

  const [conflictItems, setConflictItems] = React.useState<ConflictItem[]>(initialConflictItems);
  const [isResolving, setIsResolving] = React.useState(false);
  const [bulkResolution, setBulkResolution] = React.useState<"force" | "void" | "adjust">("adjust");

  // Update conflict items when queueItem changes (e.g., different queue item selected)
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConflictItems(initialConflictItems);
  }, [initialConflictItems]);

  const handleResolutionChange = (index: number, resolution: "force" | "void" | "adjust") => {
    setConflictItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, resolution, adjustedQuantity: resolution === "adjust" ? Math.min(item.offlineQuantity, item.serverStock) : item.adjustedQuantity } : item
      )
    );
  };

  const handleAdjustedQuantityChange = (index: number, quantity: number) => {
    setConflictItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, adjustedQuantity: Math.max(0, Math.min(quantity, item.offlineQuantity, item.serverStock)) }
          : item
      )
    );
  };

  const handleBulkResolutionChange = (resolution: "force" | "void" | "adjust") => {
    setBulkResolution(resolution);
    setConflictItems((prev) =>
      prev.map((item) => ({
        ...item,
        resolution,
        adjustedQuantity: resolution === "adjust" ? Math.min(item.offlineQuantity, item.serverStock) : item.adjustedQuantity,
      }))
    );
  };

  const applyBulkResolution = () => {
    handleBulkResolutionChange(bulkResolution);
  };

  const hasForce = conflictItems.some((item) => item.resolution === "force");
  const allVoided = conflictItems.every((item) => item.resolution === "void");

  const handleSubmit = async () => {
    if (!queueItem) return;

    const adjustedQuantities: Record<string, number> = {};

    // Check if force requires owner auth
    if (hasForce && !canForce) {
      alert("Force resolution requires owner authorization");
      return;
    }

    for (const item of conflictItems) {
      if (item.resolution === "adjust" && item.adjustedQuantity > 0) {
        adjustedQuantities[item.sku] = item.adjustedQuantity;
      } else if (item.resolution === "force") {
        adjustedQuantities[item.sku] = item.offlineQuantity;
      }
      // void items don't get added to adjustedQuantities
    }

    setIsResolving(true);
    try {
      const result = await resolveConflict(queueItemId, bulkResolution || "adjust", adjustedQuantities);
      if (result.success) {
        onOpenChange(false);
      } else {
        alert(result.error || "Failed to resolve conflict");
      }
    } catch {
      alert("Failed to resolve conflict");
    } finally {
      setIsResolving(false);
    }
  };

  if (!open || !queueItem) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <DialogTitle>Inventory Conflict Detected</DialogTitle>
              <DialogDescription>
                Some items in this offline order have less stock available than when the sale was made offline.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Order Info */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Order Number:</span>
                <span className="font-mono ml-2">{queueItem.order.orderNumber}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Cashier:</span>
                <span className="ml-2">{queueItem.order.cashierName}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Queued:</span>
                <span className="ml-2">{new Date(queueItem.queuedAt).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Retry Count:</span>
                <span className="ml-2">{queueItem.retryCount}</span>
              </div>
            </div>
          </div>

          {/* Conflict Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="font-medium">Conflicting Items</Label>
              <div className="flex items-center gap-2">
                <Select value={bulkResolution} onValueChange={handleBulkResolutionChange}>
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="Bulk action" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="force">
                      <Shield className="h-3 w-3 mr-2" /> Force All
                    </SelectItem>
                    <SelectItem value="adjust">
                      <RotateCcw className="h-3 w-3 mr-2" /> Adjust All
                    </SelectItem>
                    <SelectItem value="void">
                      <X className="h-3 w-3 mr-2" /> Void All
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={applyBulkResolution} disabled={isResolving}>
                  Apply
                </Button>
              </div>
            </div>

            <ScrollArea className="max-h-64">
              <div className="space-y-3">
                {conflictItems.map((item, index) => (
                  <div
                    key={item.sku}
                    className={cn(
                      "p-3 border rounded-lg",
                      item.resolution === "force" && "border-amber-300 bg-amber-50",
                      item.resolution === "void" && "border-destructive/30 bg-destructive/5",
                      item.resolution === "adjust" && "border-blue-300 bg-blue-50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{item.productName}</p>
                        {item.variationName && item.variationName !== "default" && (
                          <p className="text-xs text-muted-foreground">{item.variationName}</p>
                        )}
                        <p className="text-xs text-muted-foreground font-mono">{item.sku}</p>
                      </div>
                      <Badge
                        variant={
                          item.resolution === "force"
                            ? "warning"
                            : item.resolution === "void"
                            ? "destructive"
                            : "default"
                        }
                        className="text-xs flex-shrink-0"
                      >
                        {item.resolution === "force" && <Shield className="h-3 w-3 mr-1" />}
                        {item.resolution === "void" && <X className="h-3 w-3 mr-1" />}
                        {item.resolution === "adjust" && <RotateCcw className="h-3 w-3 mr-1" />}
                        {item.resolution.charAt(0).toUpperCase() + item.resolution.slice(1)}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-sm mb-3">
                      <div>
                        <p className="text-muted-foreground">Offline Qty</p>
                        <p className="font-medium">{item.offlineQuantity}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Available Stock</p>
                        <p className={cn("font-medium", item.serverStock < item.offlineQuantity && "text-destructive")}>
                          {item.serverStock}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Unit Price</p>
                        <CurrencyDisplay amount={item.unitPrice} showSymbol={true} smartDecimals={true} className="font-medium" />
                      </div>
                    </div>

                    {/* Resolution Controls */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Label className="text-xs text-muted-foreground w-20">Resolution</Label>
                        <div className="flex gap-1">
                          {["force", "void", "adjust"].map((res) => (
                            <Button
                              key={res}
                              variant={item.resolution === res ? "default" : "outline"}
                              size="sm"
                              onClick={() => handleResolutionChange(index, res as "force" | "void" | "adjust")}
                              disabled={isResolving || (res === "force" && !canForce)}
                              className="text-xs h-7 px-3"
                            >
                              {res === "force" && <Shield className="h-3 w-3 mr-1" />}
                              {res === "void" && <X className="h-3 w-3 mr-1" />}
                              {res === "adjust" && <RotateCcw className="h-3 w-3 mr-1" />}
                              {res.charAt(0).toUpperCase() + res.slice(1)}
                              {res === "force" && !canForce && <span className="ml-1">*</span>}
                            </Button>
                          ))}
                        </div>
                        {item.resolution === "force" && !canForce && (
                          <Badge variant="secondary" className="text-xs ml-2">
                            Owner only
                          </Badge>
                        )}
                      </div>

                      {item.resolution === "adjust" && (
                        <div className="flex items-center gap-2">
                          <Label className="text-xs text-muted-foreground w-20">Adjusted Qty</Label>
                          <Input
                            type="number"
                            min="0"
                            max={Math.min(item.offlineQuantity, item.serverStock)}
                            value={item.adjustedQuantity}
                            onChange={(e) => handleAdjustedQuantityChange(index, parseInt(e.target.value) || 0)}
                            className="w-24 text-center text-sm font-mono"
                            disabled={isResolving}
                          />
                          <span className="text-xs text-muted-foreground">Max: {Math.min(item.offlineQuantity, item.serverStock)}</span>
                          {item.adjustedQuantity === 0 && (
                            <Badge variant="secondary" className="text-xs ml-2">Will be voided</Badge>
                          )}
                        </div>
                      )}

                      {item.resolution === "force" && item.serverStock < item.offlineQuantity && (
                        <div className="flex items-center gap-2 text-amber-600 text-xs">
                          <AlertTriangle className="h-3 w-3" />
                          <span>Warning: Forcing will result in negative stock ({item.serverStock - item.offlineQuantity})</span>
                        </div>
                      )}

                      {item.resolution === "void" && (
                        <div className="flex items-center gap-2 text-destructive text-xs">
                          <X className="h-3 w-3" />
                          <span>This line item will be cancelled and not processed</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Summary */}
          <Separator />
          <div className="grid grid-cols-3 gap-4 text-center p-3 bg-muted/50 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Force</p>
              <p className="font-semibold text-amber-600">{conflictItems.filter((i) => i.resolution === "force").length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Adjust</p>
              <p className="font-semibold text-blue-600">{conflictItems.filter((i) => i.resolution === "adjust").length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Void</p>
              <p className="font-semibold text-destructive">{conflictItems.filter((i) => i.resolution === "void").length}</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={isResolving}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={handleSubmit}
            disabled={isResolving || allVoided}
            variant={hasForce && !canForce ? "outline" : "default"}
          >
            {isResolving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Resolving...
              </>
            ) : allVoided ? (
              <>
                <X className="h-4 w-4 mr-2" />
                All Voided
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Resolve & Sync
              </>
            )}
          </Button>
        </DialogFooter>

        <SimulatedBadge feature="Conflict Resolution" inline={true} size="sm" className="mt-4 mx-auto" />
      </DialogContent>
    </Dialog>
  );
}

export default ConflictReviewModal;