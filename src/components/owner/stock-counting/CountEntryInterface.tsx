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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StockCountSession, StockCountItem } from "@/types/entities";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { cn } from "@/lib/utils";
import { Save } from "lucide-react";

type FilterTab = "all" | "pending" | "counted" | "discrepancy";

interface CountEntryInterfaceProps {
  session: StockCountSession;
  onComplete: () => void;
  onBack: () => void;
}

export function CountEntryInterface({ session, onComplete, onBack }: CountEntryInterfaceProps) {
  const { currentUser } = useAuthStore();
  const recordCount = useInventoryStore((state) => state.recordCount);
  const completeStockCount = useInventoryStore((state) => state.completeStockCount);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [itemStates, setItemStates] = useState<Record<string, { countedStock: number; notes: string }>>({});
  const [_currentIndex, _setCurrentIndex] = useState(0);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);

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
    // Find first pending item (stored but not currently used for auto-focus)
    const firstPending = session.items.findIndex((i) => i.status === "pending");
    _setCurrentIndex(firstPending >= 0 ? firstPending : 0);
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
    setItemStates((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], countedStock: Math.max(0, value) },
    }));
  };

  const handleNotesChange = (itemId: string, value: string) => {
    setItemStates((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], notes: value },
    }));
  };

  const handleSave = (item: StockCountItem) => {
    const state = itemStates[item.id];
    if (!state) return;

    const success = recordCount(
      session.id,
      item.id,
      state.countedStock,
      currentUser?.id || "unknown",
      state.notes
    );

    if (success) {
      // Auto-focus next pending item
      const currentItemIndex = session.items.findIndex((i) => i.id === item.id);
      const nextPendingIndex = session.items.findIndex(
        (i, idx) => idx > currentItemIndex && i.status === "pending"
      );
      if (nextPendingIndex >= 0) {
        _setCurrentIndex(nextPendingIndex);
      }
    }
  };

  const handleComplete = () => {
    const success = completeStockCount(session.id);
    if (success) {
      setShowCompleteConfirm(true);
    }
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
            {allCounted && (
              <Button onClick={() => setShowCompleteConfirm(true)} disabled={session.status !== "in-progress"}>
                Complete Count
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
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={state?.countedStock || 0}
                          onChange={(e) => handleCountChange(item.id, parseInt(e.target.value) || 0)}
                          className="w-24 text-right font-mono"
                          autoFocus={isCurrent}
                        />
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
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSave(item)}
                          className="gap-1"
                        >
                          <Save className="w-3 h-3" />
                          Save
                        </Button>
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
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        value={state?.countedStock || 0}
                        onChange={(e) => handleCountChange(item.id, parseInt(e.target.value) || 0)}
                        className="font-mono text-lg text-center"
                      />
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
                      />
                    </div>

                    <Button
                      variant="outline"
                      className="w-full gap-1"
                      onClick={() => handleSave(item)}
                    >
                      <Save className="w-4 h-4" />
                      Save Count
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Complete Confirmation Dialog */}
      {showCompleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Complete Stock Count?</CardTitle>
              <p className="text-sm text-muted-foreground">
                This will finalize the session. You can review discrepancies before applying adjustments.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button variant="outline" onClick={() => setShowCompleteConfirm(false)}>
                Cancel
              </Button>
              <Button onClick={() => { handleComplete(); onComplete(); }}>
                Complete & Review Discrepancies
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}