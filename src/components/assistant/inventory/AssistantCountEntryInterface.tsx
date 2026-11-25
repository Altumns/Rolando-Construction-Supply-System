"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StockCountSession, StockCountItem } from "@/types/entities";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { cn } from "@/lib/utils";
import { Save, AlertTriangle, Info } from "lucide-react";

type FilterTab = "all" | "pending" | "counted" | "discrepancy";

interface AssistantCountEntryInterfaceProps {
  session: StockCountSession;
  onBack: () => void;
  onSave?: (sessionId: string, itemId: string, countedStock: number, countedBy: string, notes?: string) => Promise<boolean> | boolean;
}

export function AssistantCountEntryInterface({
  session,
  onBack,
  onSave,
}: AssistantCountEntryInterfaceProps) {
  const { currentUser } = useAuthStore();
  const recordCount = useInventoryStore((state) => state.recordCount);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [itemStates, setItemStates] = useState<Record<string, { countedStock: number; notes: string }>>({});
  const [showInfoDialog, setShowInfoDialog] = useState(false);
  // Track validation errors for quantity inputs (itemId -> error message)
  const [quantityErrors, setQuantityErrors] = useState<Record<string, string>>({});

  // Initialize item states from session
  useEffect(() => {
    const initialStates: Record<string, { countedStock: number; notes: string }> = {};
    session.items.forEach((item) => {
      initialStates[item.id] = {
        countedStock: item.countedStock || 0,
        notes: item.notes || "",
      };
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional initialization from props
    setItemStates(initialStates);
  }, [session]);

  // Filter items based on active tab
  const filteredItems = session.items.filter((item) => {
    switch (activeFilter) {
      case "pending":
        return item.status === "pending";
      case "counted":
        return item.status === "counted";
      case "discrepancy":
        return item.status === "discrepancy";
      default:
        return true;
    }
  });

  const handleCountChange = (itemId: string, value: number) => {
    // Validate: must be a finite, non-negative whole number
    const isValid = Number.isFinite(value) && Number.isInteger(value) && value >= 0;

    if (isValid) {
      // Valid input: update state and clear any previous error
      setItemStates((prev) => ({
        ...prev,
        [itemId]: { ...prev[itemId], countedStock: value },
      }));
      setQuantityErrors((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    } else {
      // Invalid input: keep previous valid quantity, set error
      setQuantityErrors((prev) => ({
        ...prev,
        [itemId]: "Quantity must be a whole number (zero or greater). Decimals are not allowed.",
      }));
      // Do NOT update itemStates - keeps previous valid value
    }
  };

  const handleNotesChange = (itemId: string, value: string) => {
    setItemStates((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], notes: value },
    }));
  };

  const handleSave = async (item: StockCountItem) => {
    if (!currentUser) return;

    const state = itemStates[item.id];
    if (!state) return;

    // Validate before saving: reject decimal/negative quantities
    const countedStock = state.countedStock;
    if (!Number.isFinite(countedStock) || !Number.isInteger(countedStock) || countedStock < 0) {
      setQuantityErrors((prev) => ({
        ...prev,
        [item.id]: "Quantity must be a whole number (zero or greater). Decimals are not allowed.",
      }));
      return;
    }

    // Use provided onSave or fallback to store's recordCount
    const saveFn = onSave || recordCount;
    await saveFn(
      session.id,
      item.id,
      countedStock,
      currentUser.id,
      state.notes
    );
  };

  const getDiscrepancy = (item: StockCountItem) => {
    const state = itemStates[item.id];
    if (!state) return item.discrepancy;
    return state.countedStock - item.systemStock;
  };

  const getDiscrepancyClass = (discrepancy: number) => {
    if (discrepancy < 0) return "text-destructive";
    if (discrepancy > 0) return "text-warning";
    return "text-success";
  };

  const getStatusBadge = (item: StockCountItem) => {
    const discrepancy = getDiscrepancy(item);
    if (item.status === "pending") return { label: "Pending", variant: "secondary" as const };
    if (discrepancy !== 0) return { label: "Discrepancy", variant: "destructive" as const };
    return { label: "Counted", variant: "success" as const };
  };

  const allCounted = session.items.every((i) => i.status !== "pending");

  return (
    <div className="space-y-6">
      {/* Session Header */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl font-bold">{session.name}</span>
              <Badge variant={session.status === "in-progress" ? "default" : "success"}>
                {session.status.replace("-", " ")}
              </Badge>
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {session.totalItems} items • {session.countedItems} counted • {session.discrepancies} discrepancies
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onBack}>
              Back to Sessions
            </Button>
            {session.status === "in-progress" && allCounted && (
              <Button variant="outline" onClick={() => setShowInfoDialog(true)} className="gap-1">
                <Info className="w-3 h-3" />
                All Items Counted
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-1">
              <span>Progress</span>
              <span>{session.countedItems} / {session.totalItems} counted</span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${session.totalItems > 0 ? (session.countedItems / session.totalItems) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Assistant Notice */}
          {session.status === "in-progress" && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium">Assistant Mode</p>
                  <p>You can enter physical counts and save progress. Session completion and discrepancy resolution are handled by the owner.</p>
                </div>
              </div>
            </div>
          )}

          {/* Completed Session Notice */}
          {session.status === "completed" && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-green-800">
                  <p className="font-medium">Session Completed</p>
                  <p>This session has been finalized. Counts shown are the recorded values. Discrepancies have been reviewed by the owner.</p>
                </div>
              </div>
            </div>
          )}

          {/* Cancelled Session Notice */}
          {session.status === "cancelled" && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-800">
                  <p className="font-medium">Session Cancelled</p>
                  <p>This session was cancelled. Data shown is for reference only.</p>
                </div>
              </div>
            </div>
          )}

          {/* Filter Tabs */}
          <Tabs value={activeFilter} onValueChange={(value: FilterTab) => setActiveFilter(value)} className="mb-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({session.items.length})</TabsTrigger>
              <TabsTrigger value="pending">
                Pending ({session.items.filter((i) => i.status === "pending").length})
              </TabsTrigger>
              <TabsTrigger value="counted">
                Counted ({session.items.filter((i) => i.status === "counted").length})
              </TabsTrigger>
              <TabsTrigger value="discrepancy">
                Discrepancy ({session.items.filter((i) => i.status === "discrepancy").length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Count Entry Table - Desktop */}
          <div className="hidden lg:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Variation</TableHead>
                  <TableHead className="text-right">System Stock</TableHead>
                  <TableHead className="text-right">System Reserved</TableHead>
                  <TableHead className="text-right">Counted Qty</TableHead>
                  <TableHead className="text-right">Discrepancy</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item, index) => {
                  const discrepancy = getDiscrepancy(item);
                  const state = itemStates[item.id];
                  const isCurrent = index === 0 && filteredItems.length > 0;

                  return (
                    <TableRow key={item.id} className={cn(isCurrent && "bg-primary/5")}>
                      <TableCell className="font-mono text-muted-foreground">{session.items.findIndex((i) => i.id === item.id) + 1}</TableCell>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{item.variationName || "Default"}</TableCell>
                      <TableCell className="text-right font-mono">{item.systemStock}</TableCell>
                      <TableCell className="text-right font-mono text-warning">{item.systemReservedStock}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end gap-1">
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            value={state?.countedStock || 0}
                            onChange={(e) => handleCountChange(item.id, parseInt(e.target.value) || 0)}
                            className={cn("w-24 text-right font-mono", quantityErrors[item.id] && "border-destructive")}
                            autoFocus={isCurrent}
                            disabled={session.status !== "in-progress"}
                            aria-invalid={!!quantityErrors[item.id]}
                            aria-describedby={quantityErrors[item.id] ? `qty-error-${item.id}` : undefined}
                          />
                          {quantityErrors[item.id] && (
                            <p id={`qty-error-${item.id}`} className="text-xs text-destructive" role="alert">
                              {quantityErrors[item.id]}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className={cn("text-right font-mono font-medium", getDiscrepancyClass(discrepancy))}>
                        {discrepancy > 0 ? "+" : ""}{discrepancy}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={getStatusBadge(item).variant}>
                          {getStatusBadge(item).label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Input
                          value={state?.notes || ""}
                          onChange={(e) => handleNotesChange(item.id, e.target.value)}
                          placeholder="Notes..."
                          className="w-full"
                          disabled={session.status !== "in-progress"}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {session.status === "in-progress" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSave(item)}
                            className="gap-1"
                            disabled={!currentUser}
                          >
                            <Save className="w-3 h-3" />
                            Save
                          </Button>
                        )}
                        {session.status !== "in-progress" && (
                          <span className="text-xs text-muted-foreground">Read-only</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-3">
            {filteredItems.map((item) => {
              const discrepancy = getDiscrepancy(item);
              const state = itemStates[item.id];

              return (
                <Card key={item.id} className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.productName}</p>
                      <p className="text-sm text-muted-foreground">{item.variationName || "Default"}</p>
                    </div>
                    <Badge variant={getStatusBadge(item).variant}>
                      {getStatusBadge(item).label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">System Stock</p>
                      <p className="font-mono font-medium">{item.systemStock}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Reserved</p>
                      <p className="font-mono font-medium text-warning">{item.systemReservedStock}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Available</p>
                      <p className="font-mono font-medium text-success">{item.systemStock - item.systemReservedStock}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <Label className="text-sm">Counted Quantity</Label>
                      <div className="flex flex-col items-center gap-1">
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={state?.countedStock || 0}
                          onChange={(e) => handleCountChange(item.id, parseInt(e.target.value) || 0)}
                          className={cn("font-mono text-lg text-center", quantityErrors[item.id] && "border-destructive")}
                          disabled={session.status !== "in-progress"}
                          aria-invalid={!!quantityErrors[item.id]}
                          aria-describedby={quantityErrors[item.id] ? `qty-error-${item.id}` : undefined}
                        />
                        {quantityErrors[item.id] && (
                          <p id={`qty-error-${item.id}`} className="text-xs text-destructive text-center" role="alert">
                            {quantityErrors[item.id]}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Discrepancy:</span>
                      <span className={cn("font-mono font-medium", getDiscrepancyClass(discrepancy))}>
                        {discrepancy > 0 ? "+" : ""}{discrepancy}
                      </span>
                    </div>

                    <div>
                      <Label className="text-sm">Notes</Label>
                      <Textarea
                        value={state?.notes || ""}
                        onChange={(e) => handleNotesChange(item.id, e.target.value)}
                        placeholder="Notes..."
                        rows={2}
                        className="text-sm"
                        disabled={session.status !== "in-progress"}
                      />
                    </div>

                    {session.status === "in-progress" && (
                      <Button
                        variant="outline"
                        className="w-full gap-1"
                        onClick={() => handleSave(item)}
                        disabled={!currentUser}
                      >
                        <Save className="w-4 h-4" />
                        Save Count
                      </Button>
                    )}
                    {session.status !== "in-progress" && (
                      <p className="text-xs text-center text-muted-foreground">Session is {session.status.replace("-", " ")}. Changes cannot be saved.</p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* All Items Counted Info Dialog */}
      {showInfoDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>All Items Counted</CardTitle>
              <p className="text-sm text-muted-foreground">
                All {session.totalItems} items have been counted. The session is ready for owner review.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                <strong>{session.discrepancies}</strong> discrepancy{session.discrepancies !== 1 ? "ies" : ""} found.
                The owner will review and apply adjustments.
              </p>
              <Button variant="outline" onClick={() => setShowInfoDialog(false)}>
                Continue Counting
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}