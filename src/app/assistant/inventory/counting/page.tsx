"use client";

import { useState, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClipboardCheck, Play, Eye, Package, Search } from "lucide-react";
import { useStockCountSessions, useInventoryStore } from "@/lib/store/useInventoryStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { StockCountSession } from "@/types/entities";
import { parseISO, format } from "date-fns";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { AssistantCountEntryInterface } from "@/components/assistant/inventory/AssistantCountEntryInterface";

export default function AssistantInventoryCounting() {
  const { currentUser } = useAuthStore();
  const sessions = useStockCountSessions();
  const recordCount = useInventoryStore((state) => state.recordCount);

  const [activeTab, setActiveTab] = useState<"sessions" | "count">("sessions");
  const [selectedSession, setSelectedSession] = useState<StockCountSession | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "in-progress" | "completed" | "cancelled">("all");

  // Filter sessions: only those explicitly assigned to current assistant
  // Backward-compatible: handle older persisted sessions where assignedTo might be undefined/null/non-array
  const assignedSessions = sessions.filter((session) => {
    if (!currentUser) return false;
    const assignedTo = session.assignedTo;
    if (!Array.isArray(assignedTo) || assignedTo.length === 0) return false;
    return assignedTo.includes(currentUser.id);
  });

  const filteredSessions = assignedSessions.filter((session) => {
    if (statusFilter !== "all" && session.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (
        !session.name.toLowerCase().includes(q) &&
        !session.id.toLowerCase().includes(q)
      ) return false;
    }
    return true;
  });

  const getStatusBadge = (status: StockCountSession["status"]) => {
    const variants: Record<StockCountSession["status"], "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
      draft: "secondary",
      "in-progress": "default",
      completed: "success",
      cancelled: "destructive",
    };
    return variants[status] || "default";
  };

  const handleStartCount = (session: StockCountSession) => {
    if (session.status === "in-progress") {
      setSelectedSession(session);
      setActiveTab("count");
    }
  };

  const handleViewSession = (session: StockCountSession) => {
    if (session.status === "completed" || session.status === "cancelled") {
      setSelectedSession(session);
      setActiveTab("count");
    }
  };

  const handleBackToSessions = () => {
    setSelectedSession(null);
    setActiveTab("sessions");
  };

  if (!currentUser) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="text-lg font-medium mb-2">Select Assistant Role</h3>
            <p className="text-muted-foreground mb-4">Please switch to the Assistant role to access stock counting</p>
            <SimulatedBadge label="Prototype: Use role switcher in header" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Stock Counting</h1>
          <p className="text-muted-foreground">Participate in scheduled inventory counts</p>
        </div>
        <SimulatedBadge label="Assistant View" />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v: "sessions" | "count") => setActiveTab(v)} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="count" disabled={!selectedSession}>
            Count Entry
          </TabsTrigger>
        </TabsList>

        {/* Sessions Tab */}
        <TabsContent value="sessions" className="space-y-4">
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search sessions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={(v: typeof statusFilter) => setStatusFilter(v)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Session List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5" />
                Assigned Count Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {filteredSessions.length > 0 ? (
                <div className="rounded-lg border border-border overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-muted/50 border-b border-border">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Session Name</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Status</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Scheduled</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Started</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Completed</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Total Items</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Counted</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Discrepancies</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredSessions.map((session) => (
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
                              {session.status === "in-progress" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleStartCount(session)}
                                  className="gap-1"
                                >
                                  <Play className="w-3 h-3" />
                                  Count
                                </Button>
                              )}
                              {(session.status === "completed" || session.status === "cancelled") && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewSession(session)}
                                  className="gap-1"
                                >
                                  <Eye className="w-3 h-3" />
                                  View
                                </Button>
                              )}
                              {session.status === "draft" && (
                                <span className="text-xs text-muted-foreground">Not started</span>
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
                  <h3 className="text-lg font-medium mb-2">No assigned count sessions</h3>
                  <p className="text-muted-foreground mb-4">
                    {currentUser && assignedSessions.length === 0
                      ? "No sessions are currently assigned to you"
                      : "No count sessions found matching your filters"}
                  </p>
                  {currentUser && assignedSessions.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Ask the owner to create a session and assign it to you
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Count Entry Tab */}
        <TabsContent value="count" className="space-y-4">
          {selectedSession ? (
            <AssistantCountEntryInterface
              session={selectedSession}
              onBack={handleBackToSessions}
              onSave={recordCount}
            />
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <ClipboardCheck className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="text-lg font-medium mb-2">No session selected</h3>
                <p className="text-muted-foreground mb-4">Select an in-progress session from the Sessions tab to begin counting</p>
                <Button variant="outline" onClick={() => setActiveTab("sessions")}>
                  Back to Sessions
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Re-export for the Suspense boundary
export function AssistantInventoryCountingPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    }>
      <AssistantInventoryCounting />
    </Suspense>
  );
}