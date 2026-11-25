"use client";

import { useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { CountEntryInterface } from "@/components/owner/stock-counting/CountEntryInterface";
import { DiscrepancyReviewDialog } from "@/components/owner/stock-counting/DiscrepancyReviewDialog";
import { useStockCountSessions, useInventoryStore } from "@/lib/store/useInventoryStore";
import { StockCountSession } from "@/types/entities";
import { parseISO, format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, ClipboardCheck, AlertTriangle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function StockCountingSessionContent() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;
  const sessions = useStockCountSessions();
  const getStockCountSession = useInventoryStore((state) => state.getStockCountSession);
  const completeStockCount = useInventoryStore((state) => state.completeStockCount);
  const cancelStockCount = useInventoryStore((state) => state.cancelStockCount);

  // Find session synchronously
  const session = getStockCountSession(sessionId) || sessions.find((s) => s.id === sessionId);
  const [activeTab, setActiveTab] = useState<"overview" | "counts" | "adjustments">("overview");
  const handleTabChange = (value: "overview" | "counts" | "adjustments") => setActiveTab(value);
  const [showDiscrepancyReview, setShowDiscrepancyReview] = useState(false);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Redirect if session not found (after sessions loaded)
  if (!session && sessions.length > 0) {
    router.push("/owner/stock-counting");
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    );
  }

  const handleBack = () => {
    router.push("/owner/stock-counting");
  };

  const handleComplete = () => {
    if (session.discrepancies > 0) {
      setShowDiscrepancyReview(true);
    } else {
      const success = completeStockCount(session.id);
      if (success) {
        router.push("/owner/stock-counting");
      }
    }
  };

  const handleApplyComplete = () => {
    setShowDiscrepancyReview(false);
    router.push("/owner/stock-counting");
  };

  const handleCancel = () => {
    setShowCancelConfirm(true);
  };

  const handleCancelConfirm = () => {
    const success = cancelStockCount(session.id);
    if (success) {
      setShowCancelConfirm(false);
      router.push("/owner/stock-counting");
    }
  };

  const getStatusBadge = (status: StockCountSession["status"]) => {
    const variants: Record<StockCountSession["status"], "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
      draft: "secondary",
      "in-progress": "default",
      completed: "success",
      cancelled: "destructive",
    };
    return variants[status] || "default";
  };

  const getStatusLabel = (status: StockCountSession["status"]) => {
    return status.replace("-", " ");
  };

  const isCompleted = session.status === "completed";
  const showAdjustmentsTab = isCompleted || (session.discrepancies > 0 && session.countedItems > 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack} className="h-9 w-9">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{session.name}</h1>
            <p className="text-muted-foreground text-sm">
              {session.totalItems} items &bull; {session.countedItems} counted &bull; {session.discrepancies} discrepancies
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={getStatusBadge(session.status)} className="text-sm">
            {getStatusLabel(session.status)}
          </Badge>
          {session.adjustmentsApplied && (
            <Badge variant="success" className="text-sm">
              <CheckCircle className="w-3 h-3 mr-1" />
              Adjustments Applied
            </Badge>
          )}
        </div>
      </div>

      {/* Session Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Scheduled</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium">
              {session.scheduledAt ? format(parseISO(session.scheduledAt), "MMM d, yyyy HH:mm") : "Not scheduled"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Started</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium">
              {session.startedAt ? format(parseISO(session.startedAt), "MMM d, yyyy HH:mm") : "Not started"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium">
              {session.completedAt ? format(parseISO(session.completedAt), "MMM d, yyyy HH:mm") : "-"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Assigned Assistants</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {session.assignedTo.length > 0 ? (
                session.assignedTo.map((userId, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {userId}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">None assigned</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar for in-progress sessions */}
      {session.status === "in-progress" && (
        <Card>
          <CardContent className="pt-4">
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
          </CardContent>
        </Card>
      )}

      {/* Status-specific notices */}
      {session.status === "draft" && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-4">
            <div className="flex items-start gap-2">
              <ClipboardCheck className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium">Draft Session</p>
                <p>This session is in draft mode. Click &quot;Start Count&quot; to begin counting.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {session.status === "in-progress" && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-medium">Count In Progress</p>
                <p>Assistants are entering physical counts. You can review counts in the &quot;Product Counts&quot; tab.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {session.status === "completed" && !session.adjustmentsApplied && session.discrepancies > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 text-sm text-yellow-800">
                <p className="font-medium">Discrepancies Found</p>
                <p>{session.discrepancies} item(s) have discrepancies. Review and apply adjustments in the &quot;Owner Adjustments&quot; tab.</p>
              </div>
              <Button size="sm" onClick={() => setActiveTab("adjustments")} className="gap-1">
                Review Adjustments
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {session.status === "completed" && session.adjustmentsApplied && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div className="text-sm text-green-800">
                <p className="font-medium">Session Complete</p>
                <p>All adjustments have been applied to inventory.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {session.status === "completed" && session.discrepancies === 0 && !session.adjustmentsApplied && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div className="text-sm text-green-800">
                <p className="font-medium">No Discrepancies</p>
                <p>All counted quantities match system stock. No adjustments needed.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {session.status === "cancelled" && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">
                <p className="font-medium">Session Cancelled</p>
                <p>This session was cancelled. Data shown is for reference only.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      {(session.status === "draft" || session.status === "in-progress") && (
        <div className="flex items-center justify-end gap-2">
          {session.status === "draft" && (
            <>
              <Button variant="outline" onClick={handleCancel}>
                Cancel Session
              </Button>
              <Button onClick={() => {
                const started = useInventoryStore.getState().startStockCount(session.id);
                if (started) router.refresh();
              }} className="gap-1">
                <ClipboardCheck className="w-4 h-4" />
                Start Count
              </Button>
            </>
          )}
          {session.status === "in-progress" && session.countedItems === session.totalItems && session.countedItems > 0 && (
            <>
              <Button variant="outline" onClick={handleCancel}>
                Cancel Session
              </Button>
              <Button onClick={() => setShowCompleteConfirm(true)} className="gap-1">
                <CheckCircle className="w-4 h-4" />
                Complete Count
              </Button>
            </>
          )}
          {session.status === "in-progress" && session.countedItems < session.totalItems && (
            <Button variant="outline" onClick={handleCancel}>
              Cancel Session
            </Button>
          )}
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="counts">Product Counts ({session.items.length})</TabsTrigger>
          {showAdjustmentsTab && (
            <TabsTrigger value="adjustments">Owner Adjustments ({session.discrepancies})</TabsTrigger>
          )}
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Session Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Session ID</p>
                  <p className="font-mono text-sm">{session.id}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="font-medium">{format(parseISO(session.createdAt), "MMM d, yyyy HH:mm")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Updated</p>
                  <p className="font-medium">{format(parseISO(session.updatedAt), "MMM d, yyyy HH:mm")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Adjustments Applied</p>
                  <p className="font-medium">{session.adjustmentsApplied ? "Yes" : "No"}</p>
                </div>
              </div>
              {session.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="text-sm">{session.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Total Items</p>
                <p className="text-3xl font-bold">{session.totalItems}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Counted</p>
                <p className="text-3xl font-bold text-primary">{session.countedItems}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-3xl font-bold text-warning">{session.totalItems - session.countedItems}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Discrepancies</p>
                <p className="text-3xl font-bold text-destructive">{session.discrepancies}</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Product Counts Tab */}
        <TabsContent value="counts" className="space-y-4">
          <CountEntryInterface
            session={session}
            onComplete={handleComplete}
            onBack={handleBack}
          />
        </TabsContent>

        {/* Owner Adjustments Tab */}
        <TabsContent value="adjustments" className="space-y-4">
          {session.adjustmentsApplied ? (
            <div className="space-y-4">
              <Card className="border-green-200 bg-green-50">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <div className="text-sm text-green-800">
                      <p className="font-medium">Adjustments Already Applied</p>
                      <p>Stock adjustments for this session have already been applied to inventory on {session.updatedAt ? format(parseISO(session.updatedAt), "MMM d, yyyy HH:mm") : "an earlier date"}.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Discrepancy Report Table (read-only) */}
              <Card>
                <CardHeader>
                  <CardTitle>Discrepancy Report (Applied)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg border border-border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>Variation</TableHead>
                          <TableHead className="text-right">System Stock</TableHead>
                          <TableHead className="text-right">Counted</TableHead>
                          <TableHead className="text-right">Discrepancy</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead>Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {session.items.filter((i) => i.discrepancy !== 0).map((item) => (
                          <TableRow
                            key={item.id}
                            className={cn(
                              item.discrepancy < 0 && "bg-red-50",
                              item.discrepancy > 0 && "bg-yellow-50"
                            )}
                          >
                            <TableCell className="font-medium">{item.productName}</TableCell>
                            <TableCell className="text-muted-foreground">{item.variationName || "Default"}</TableCell>
                            <TableCell className="text-right font-mono">{item.systemStock}</TableCell>
                            <TableCell className="text-right font-mono">{item.countedStock}</TableCell>
                            <TableCell className={cn("text-right font-mono font-medium",
                              item.discrepancy < 0 && "text-destructive",
                              item.discrepancy > 0 && "text-warning"
                            )}>
                              {item.discrepancy > 0 ? "+" : ""}{item.discrepancy}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant={item.status === "adjusted" ? "success" : "destructive"}>
                                {item.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                              {item.notes || "-"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <>
              <DiscrepancyReviewDialog
                open={showDiscrepancyReview}
                onOpenChange={setShowDiscrepancyReview}
                sessionId={session.id}
                sessionName={session.name}
                onApply={handleApplyComplete}
                onCancel={handleBack}
              />

              {session.discrepancies === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-success" />
                  <h3 className="text-lg font-medium mb-2">No Discrepancies Found</h3>
                  <p className="text-muted-foreground mb-4">All counted quantities match system stock perfectly.</p>
                  <Button onClick={() => {
                    const success = completeStockCount(session.id);
                    if (success) router.push("/owner/stock-counting");
                  }}>
                    Complete Session
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <Card className="border-yellow-200 bg-yellow-50">
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-yellow-800">
                          <p className="font-medium">Discrepancies Require Review</p>
                          <p>{session.discrepancies} item(s) have discrepancies. Review the details below and apply adjustments to update inventory.</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Discrepancy Review</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-4">
                        Review each discrepancy. Click &quot;Apply Adjustments&quot; to update inventory with counted quantities.
                      </p>
                      <div className="rounded-lg border border-border overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Product</TableHead>
                              <TableHead>Variation</TableHead>
                              <TableHead className="text-right">System Stock</TableHead>
                              <TableHead className="text-right">Counted</TableHead>
                              <TableHead className="text-right">Discrepancy</TableHead>
                              <TableHead>Counted By</TableHead>
                              <TableHead>Counted At</TableHead>
                              <TableHead>Notes</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {session.items.filter((i) => i.discrepancy !== 0).map((item) => (
                              <TableRow
                                key={item.id}
                                className={cn(
                                  item.discrepancy < 0 && "bg-red-50",
                                  item.discrepancy > 0 && "bg-yellow-50"
                                )}
                              >
                                <TableCell className="font-medium">{item.productName}</TableCell>
                                <TableCell className="text-muted-foreground">{item.variationName || "Default"}</TableCell>
                                <TableCell className="text-right font-mono">{item.systemStock}</TableCell>
                                <TableCell className="text-right font-mono">{item.countedStock}</TableCell>
                                <TableCell className={cn("text-right font-mono font-medium",
                                  item.discrepancy < 0 && "text-destructive",
                                  item.discrepancy > 0 && "text-warning"
                                )}>
                                  {item.discrepancy > 0 ? "+" : ""}{item.discrepancy}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">{item.countedBy || "-"}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {item.countedAt ? format(parseISO(item.countedAt), "MMM d, HH:mm") : "-"}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                                  {item.notes || "-"}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
                        <Button
                          variant="outline"
                          onClick={() => setShowDiscrepancyReview(true)}
                          className="gap-1"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          Apply Adjustments
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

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
              <Button onClick={() => { handleComplete(); setShowCompleteConfirm(false); }}>
                Complete & Review Discrepancies
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Cancel Session?</CardTitle>
              <p className="text-sm text-muted-foreground">
                This will cancel the session. All progress will be saved but no further counts can be entered.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button variant="outline" onClick={() => setShowCancelConfirm(false)}>
                Keep Session
              </Button>
              <Button variant="destructive" onClick={handleCancelConfirm}>
                Cancel Session
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function StockCountingSessionPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    }>
      <StockCountingSessionContent />
    </Suspense>
  );
}