"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";

interface DiscrepancyReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
  sessionName: string;
  onApply: () => void;
  onCancel: () => void;
}

export function DiscrepancyReviewDialog({
  open,
  onOpenChange,
  sessionId,
  sessionName,
  onApply,
  onCancel,
}: DiscrepancyReviewDialogProps) {
  const { currentUser } = useAuthStore();
  const getDiscrepancyReport = useInventoryStore((state) => state.getDiscrepancyReport);
  const applyCountAdjustments = useInventoryStore((state) => state.applyCountAdjustments);
  const getStockCountSession = useInventoryStore((state) => state.getStockCountSession);

  const [confirmed, setConfirmed] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<{ success: number; errors: string[]; results?: Array<{ itemId: string; productName: string; variationName: string; success: boolean; error?: string }> } | null>(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  // Check if adjustments already applied when dialog opens
  useEffect(() => {
    if (open) {
      const session = getStockCountSession(sessionId);
      setAlreadyApplied(session?.adjustmentsApplied || false);
      setConfirmed(false);
      setApplyResult(null);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional state reset when dialog opens
  }, [open, sessionId, getStockCountSession]);

  const report = getDiscrepancyReport(sessionId);
  const discrepancyItems = report?.items.filter((i) => i.discrepancy !== 0) || [];

  const handleApply = async () => {
    if (!confirmed || !currentUser) return;

    setIsApplying(true);
    try {
      const result = applyCountAdjustments(sessionId, currentUser.id, currentUser.name);
      setApplyResult(result);
      if (result.success > 0) {
        onApply();
      }
    } catch (error) {
      console.error("Failed to apply adjustments:", error);
    } finally {
      setIsApplying(false);
    }
  };

  const handleClose = () => {
    setConfirmed(false);
    setApplyResult(null);
    onOpenChange(false);
    onCancel();
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Review Discrepancies</DialogTitle>
          <DialogDescription>
            Review all discrepancies before applying stock adjustments for {sessionName}
          </DialogDescription>
        </DialogHeader>

        {/* Already Applied View */}
        {alreadyApplied && (
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 text-blue-800">
                <AlertCircle className="w-5 h-5" />
                <div>
                  <p className="font-medium">Adjustments Already Applied</p>
                  <p className="text-sm">Stock adjustments for this session have already been applied to inventory.</p>
                </div>
              </div>
            </div>

            {/* Show read-only discrepancy table */}
            {discrepancyItems.length > 0 ? (
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Variation</TableHead>
                      <TableHead className="text-right">System Stock</TableHead>
                      <TableHead className="text-right">Counted</TableHead>
                      <TableHead className="text-right">Discrepancy</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discrepancyItems.map((item) => (
                      <TableRow
                        key={item.id}
                        className={cn(
                          item.discrepancy < 0 && "bg-red-50",
                          item.discrepancy > 0 && "bg-yellow-50",
                          item.discrepancy === 0 && "bg-green-50"
                        )}
                      >
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="text-muted-foreground">{item.variationName || "Default"}</TableCell>
                        <TableCell className="text-right font-mono">{item.systemStock}</TableCell>
                        <TableCell className="text-right font-mono">{item.countedStock}</TableCell>
                        <TableCell className={cn("text-right font-mono font-medium",
                          item.discrepancy < 0 && "text-destructive",
                          item.discrepancy > 0 && "text-warning",
                          item.discrepancy === 0 && "text-success"
                        )}>
                          {item.discrepancy > 0 ? "+" : ""}{item.discrepancy}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {item.notes || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 text-success" />
                <p className="font-medium">No discrepancies found!</p>
                <p className="text-sm">All counted quantities match system stock.</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button onClick={handleClose}>Close</Button>
            </div>
          </div>
        )}

        {/* Result View (after applying) */}
        {applyResult && !alreadyApplied && (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-800">
                <CheckCircle className="w-5 h-5" />
                <div>
                  <p className="font-medium">Adjustments Applied Successfully</p>
                  <p className="text-sm">{applyResult.success} adjustment(s) applied</p>
                </div>
              </div>
            </div>

            {applyResult.errors.length > 0 && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="font-medium text-red-800 mb-2">Errors:</p>
                <ul className="text-sm text-red-700 space-y-1">
                  {applyResult.errors.map((error, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {applyResult.results && (
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Variation</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {applyResult.results.map((result) => (
                      <TableRow key={result.itemId}>
                        <TableCell className="font-medium">{result.productName}</TableCell>
                        <TableCell className="text-muted-foreground">{result.variationName}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={result.success ? "success" : "destructive"}>
                            {result.success ? "Applied" : "Failed"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button onClick={handleClose}>Close</Button>
            </div>
          </div>
        )}

        {/* Review View */}
        {!applyResult && !alreadyApplied && (
          <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Total Expected</p>
                  <p className="text-2xl font-bold">{report?.expected || 0}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Total Counted</p>
                  <p className="text-2xl font-bold">{report?.counted || 0}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Net Discrepancy</p>
                  <p className={cn("text-2xl font-bold", (report?.discrepancy || 0) < 0 ? "text-destructive" : (report?.discrepancy || 0) > 0 ? "text-warning" : "text-success")}>
                    {report?.discrepancy || 0 > 0 ? "+" : ""}{report?.discrepancy || 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Items with Discrepancy</p>
                  <p className="text-2xl font-bold text-warning">{discrepancyItems.length}</p>
                </CardContent>
              </Card>
            </div>

            {/* Discrepancy Table */}
            {discrepancyItems.length > 0 ? (
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Variation</TableHead>
                      <TableHead className="text-right">System Stock</TableHead>
                      <TableHead className="text-right">Counted</TableHead>
                      <TableHead className="text-right">Discrepancy</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discrepancyItems.map((item) => (
                      <TableRow
                        key={item.id}
                        className={cn(
                          item.discrepancy < 0 && "bg-red-50",
                          item.discrepancy > 0 && "bg-yellow-50",
                          item.discrepancy === 0 && "bg-green-50"
                        )}
                      >
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="text-muted-foreground">{item.variationName || "Default"}</TableCell>
                        <TableCell className="text-right font-mono">{item.systemStock}</TableCell>
                        <TableCell className="text-right font-mono">{item.countedStock}</TableCell>
                        <TableCell className={cn("text-right font-mono font-medium",
                          item.discrepancy < 0 && "text-destructive",
                          item.discrepancy > 0 && "text-warning",
                          item.discrepancy === 0 && "text-success"
                        )}>
                          {item.discrepancy > 0 ? "+" : ""}{item.discrepancy}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {item.notes || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 text-success" />
                <p className="font-medium">No discrepancies found!</p>
                <p className="text-sm">All counted quantities match system stock.</p>
              </div>
            )}

            {/* Confirmation */}
            <div className="p-4 bg-muted/50 border border-border rounded-lg">
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox
                  checked={confirmed}
                  onCheckedChange={(checked: boolean) => setConfirmed(checked)}
                  className="mt-0.5"
                />
                <div className="text-sm">
                  <p className="font-medium">I have reviewed all discrepancies and confirm applying adjustments</p>
                  <p className="text-muted-foreground">
                    This will create stock adjustment movements for each item with a discrepancy.
                  </p>
                </div>
              </label>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={handleClose} disabled={isApplying}>
                Cancel
              </Button>
              <Button
                onClick={handleApply}
                disabled={!confirmed || isApplying}
              >
                {isApplying ? "Applying..." : "Apply Adjustments"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}