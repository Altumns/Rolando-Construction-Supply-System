"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { useRouter } from "next/navigation";
import { Plus, Play, X, Eye, ClipboardCheck, Package } from "lucide-react";
import { useStockCountSessions } from "@/lib/store/useInventoryStore";
import { useProducts } from "@/lib/store/useProductStore";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { StockCountSession } from "@/types/entities";
import { parseISO, format } from "date-fns";
import { CreateCountSessionDialog } from "@/components/owner/stock-counting/CreateCountSessionDialog";

export default function StockCountingPage() {
  const router = useRouter();
  const sessions = useStockCountSessions();
  const products = useProducts({});
  const createStockCountSession = useInventoryStore((state) => state.createStockCountSession);
  const startStockCount = useInventoryStore((state) => state.startStockCount);
  const cancelStockCount = useInventoryStore((state) => state.cancelStockCount);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const getStatusBadge = (status: StockCountSession["status"]) => {
    const variants: Record<StockCountSession["status"], "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
      draft: "secondary",
      "in-progress": "default",
      completed: "success",
      cancelled: "destructive",
    };
    return variants[status] || "default";
  };

  const handleCreateSession = (data: { name: string; scheduledAt?: string; assignedTo: string[]; productIds?: string[] }) => {
    createStockCountSession(data);
    setCreateDialogOpen(false);
  };

  const handleStart = (sessionId: string) => {
    startStockCount(sessionId);
  };

  const handleCancel = (sessionId: string) => {
    cancelStockCount(sessionId);
  };

  const handleViewReport = (sessionId: string) => {
    router.push(`/owner/stock-counting/${sessionId}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Stock Counting</h1>
          <p className="text-muted-foreground">Manage inventory count sessions and track discrepancies</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Count Session
          </Button>
        </div>
      </div>

      {/* Session List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5" />
            Count Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sessions.length > 0 ? (
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Session Name</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Scheduled</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Started</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Completed</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Assigned To</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Total Items</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Counted</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Discrepancies</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sessions.map((session) => (
                    <tr key={session.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium">{session.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{session.id}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={getStatusBadge(session.status)}>
                          {session.status.replace("-", " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {session.scheduledAt ? format(parseISO(session.scheduledAt), "MMM d, yyyy HH:mm") : "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {session.startedAt ? format(parseISO(session.startedAt), "MMM d, yyyy HH:mm") : "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {session.completedAt ? format(parseISO(session.completedAt), "MMM d, yyyy HH:mm") : "-"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {session.assignedTo.length > 0 ? (
                          session.assignedTo.map((userId, i) => (
                            <Badge key={i} variant="outline" className="mr-1 mb-1">
                              {userId}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{session.totalItems}</td>
                      <td className="px-4 py-3 text-right font-mono">{session.countedItems}</td>
                      <td className="px-4 py-3 text-right">
                        {session.discrepancies > 0 ? (
                          <span className="font-mono text-warning">{session.discrepancies}</span>
                        ) : (
                          <span className="font-mono text-success">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {session.status === "draft" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleStart(session.id)}
                                className="gap-1"
                              >
                                <Play className="w-3 h-3" />
                                Start
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCancel(session.id)}
                                className="gap-1 text-destructive hover:text-destructive"
                              >
                                <X className="w-3 h-3" />
                                Cancel
                              </Button>
                            </>
                          )}
                          {session.status === "in-progress" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewReport(session.id)}
                                className="gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                Count
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCancel(session.id)}
                                className="gap-1 text-destructive hover:text-destructive"
                              >
                                <X className="w-3 h-3" />
                                Cancel
                              </Button>
                            </>
                          )}
                          {session.status === "completed" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewReport(session.id)}
                              className="gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              View Report
                            </Button>
                          )}
                          {session.status === "cancelled" && (
                            <span className="text-xs text-muted-foreground">Cancelled</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium mb-2">No count sessions yet</h3>
              <p className="text-muted-foreground mb-4">Create your first stock counting session to begin</p>
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Session
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Session Dialog */}
      <CreateCountSessionDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        products={products}
        onSubmit={handleCreateSession}
      />
    </div>
  );
}