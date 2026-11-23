"use client";

import { useState, useMemo } from "react";
import { useHydrated } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { useActivityLogs, useActivityLogStoreHydrated } from "@/lib/store/useActivityLogStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label" ;
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { formatDateTime } from "@/lib/utils";
import {
  Search,
  Filter,
  Download,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  User,
  Package,
  Shield,
  Truck,
  CreditCard,
  Receipt,
  Settings,
  AlertTriangle,
  Info,
  X,
  Loader2,
} from "lucide-react";
import {
  ActivityAction,
  ActivityEntityType,
  UserRole,
  ActivityLog,
} from "@/types/entities";

const ACTION_LABELS: Record<ActivityAction, string> = {
  created: "Created",
  updated: "Updated",
  deleted: "Deleted",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
  assigned: "Assigned",
  unassigned: "Unassigned",
  received: "Received",
  shipped: "Shipped",
  delivered: "Delivered",
  paid: "Paid",
  refunded: "Refunded",
  "stock-in": "Stock In",
  "stock-out": "Stock Out",
  "stock-adjustment": "Stock Adjustment",
  "stock-count": "Stock Count",
  login: "Login",
  logout: "Logout",
  "permission-change": "Permission Change",
  "settings-change": "Settings Change",
  backup: "Backup",
  restore: "Restore",
};

const ENTITY_LABELS: Record<ActivityEntityType, { label: string; icon: React.ReactNode }> = {
  product: { label: "Product", icon: <Package className="w-4 h-4" /> },
  category: { label: "Category", icon: <FileText className="w-4 h-4" /> },
  supplier: { label: "Supplier", icon: <Truck className="w-4 h-4" /> },
  "purchase-order": { label: "Purchase Order", icon: <FileText className="w-4 h-4" /> },
  inventory: { label: "Inventory", icon: <Database className="w-4 h-4" /> },
  "pos-order": { label: "POS Order", icon: <CreditCard className="w-4 h-4" /> },
  "online-order": { label: "Online Order", icon: <Package className="w-4 h-4" /> },
  customer: { label: "Customer", icon: <User className="w-4 h-4" /> },
  delivery: { label: "Delivery", icon: <Truck className="w-4 h-4" /> },
  truck: { label: "Truck", icon: <Truck className="w-4 h-4" /> },
  driver: { label: "Driver", icon: <User className="w-4 h-4" /> },
  expense: { label: "Expense", icon: <CreditCard className="w-4 h-4" /> },
  payment: { label: "Payment", icon: <CreditCard className="w-4 h-4" /> },
  receipt: { label: "Receipt", icon: <Receipt className="w-4 h-4" /> },
  user: { label: "User", icon: <User className="w-4 h-4" /> },
  role: { label: "Role", icon: <Shield className="w-4 h-4" /> },
  settings: { label: "Settings", icon: <Settings className="w-4 h-4" /> },
  backup: { label: "Backup", icon: <Database className="w-4 h-4" /> },
};

const ACTION_COLORS: Record<ActivityAction, string> = {
  created: "bg-blue-100 text-blue-800 border-blue-200",
  updated: "bg-amber-100 text-amber-800 border-amber-200",
  deleted: "bg-red-100 text-red-800 border-red-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  cancelled: "bg-gray-100 text-gray-800 border-gray-200",
  completed: "bg-green-100 text-green-800 border-green-200",
  assigned: "bg-blue-100 text-blue-800 border-blue-200",
  unassigned: "bg-gray-100 text-gray-800 border-gray-200",
  received: "bg-green-100 text-green-800 border-green-200",
  shipped: "bg-blue-100 text-blue-800 border-blue-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  paid: "bg-green-100 text-green-800 border-green-200",
  refunded: "bg-orange-100 text-orange-800 border-orange-200",
  "stock-in": "bg-green-100 text-green-800 border-green-200",
  "stock-out": "bg-blue-100 text-blue-800 border-blue-200",
  "stock-adjustment": "bg-amber-100 text-amber-800 border-amber-200",
  "stock-count": "bg-cyan-100 text-cyan-800 border-cyan-200",
  login: "bg-gray-100 text-gray-800 border-gray-200",
  logout: "bg-gray-100 text-gray-800 border-gray-200",
  "permission-change": "bg-red-100 text-red-800 border-red-200",
  "settings-change": "bg-amber-100 text-amber-800 border-amber-200",
  backup: "bg-blue-100 text-blue-800 border-blue-200",
  restore: "bg-amber-100 text-amber-800 border-amber-200",
};

const SEVERITY_COLORS = {
  info: "bg-blue-100 text-blue-800",
  warning: "bg-amber-100 text-amber-800",
  critical: "bg-red-100 text-red-800",
};

const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Owner",
  assistant: "Assistant",
  driver: "Driver",
  customer: "Customer",
};

const ROLE_COLORS: Record<UserRole, string> = {
  owner: "bg-purple-100 text-purple-800",
  assistant: "bg-blue-100 text-blue-800",
  driver: "bg-green-100 text-green-800",
  customer: "bg-gray-100 text-gray-800",
};

interface FilterState {
  search: string;
  userId: string;
  userRole: UserRole | "";
  action: ActivityAction | "";
  entityType: ActivityEntityType | "";
  entityId: string;
  severity: "info" | "warning" | "critical" | "";
  startDate: string;
  endDate: string;
  page: number;
  pageSize: number;
}

const ITEMS_PER_PAGE = 25;

export default function ActivityLogsPage() {
  const hydrated = useHydrated();
  const storeHydrated = useActivityLogStoreHydrated();
  const { can } = usePermissions();

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    userId: "",
    userRole: "",
    action: "",
    entityType: "",
    entityId: "",
    severity: "",
    startDate: "",
    endDate: "",
    page: 1,
    pageSize: ITEMS_PER_PAGE,
  });

  const [showFilters, setShowFilters] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Get all logs with filters applied
  const allLogs = useActivityLogs({
    userId: filters.userId || undefined,
    userRole: filters.userRole || undefined,
    action: filters.action || undefined,
    entityType: filters.entityType || undefined,
    entityId: filters.entityId || undefined,
    severity: filters.severity || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    search: filters.search || undefined,
  });

  // Pagination
  const totalPages = Math.ceil(allLogs.length / filters.pageSize);
  const paginatedLogs = useMemo(() => {
    const start = (filters.page - 1) * filters.pageSize;
    return allLogs.slice(start, start + filters.pageSize);
  }, [allLogs, filters.page, filters.pageSize]);

  const canView = can("view_activity_logs");

  const handleExport = async () => {
    setIsExporting(true);
    await new Promise(resolve => setTimeout(resolve, 500));

    // Get all filtered logs (not just current page)
    const exportLogs = allLogs;

    const csvHeaders = [
      "Timestamp",
      "User",
      "Role",
      "Action",
      "Entity Type",
      "Entity Name",
      "Description",
      "Severity",
      "Before Values",
      "After Values",
    ];

    const csvRows = exportLogs.map(log => [
      formatDateTime(log.createdAt),
      log.userName,
      ROLE_LABELS[log.userRole],
      ACTION_LABELS[log.action] || log.action,
      ENTITY_LABELS[log.entityType]?.label || log.entityType,
      log.entityName,
      log.description,
      log.severity,
      JSON.stringify(log.beforeValues),
      JSON.stringify(log.afterValues),
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setIsExporting(false);
  };

  const handleOpenDetail = (log: ActivityLog) => {
    setSelectedLog(log);
    setDetailDialogOpen(true);
  };

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleClearFilters = () => {
    setFilters({
      search: "",
      userId: "",
      userRole: "",
      action: "",
      entityType: "",
      entityId: "",
      severity: "",
      startDate: "",
      endDate: "",
      page: 1,
      pageSize: ITEMS_PER_PAGE,
    });
  };

  const hasActiveFilters = filters.search || filters.userId || filters.userRole || filters.action || filters.entityType || filters.entityId || filters.severity || filters.startDate || filters.endDate;

  if (!hydrated || !storeHydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Activity Logs</h1>
            <p className="text-muted-foreground">View and audit all system activity across all modules</p>
          </div>
          <SimulatedBadge feature="Activity Logs" />
        </div>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="h-8 w-3/4 bg-muted animate-pulse rounded mb-4" />
            <div className="space-y-3">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-12 text-center">
            <Database className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don&apos;t have permission to view activity logs.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Stats
  const totalLogs = allLogs.length;
  const criticalCount = allLogs.filter(l => l.severity === "critical").length;
  const warningCount = allLogs.filter(l => l.severity === "warning").length;
  const todayCount = allLogs.filter(l => l.createdAt.startsWith(new Date().toISOString().split("T")[0])).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Activity Logs</h1>
          <p className="text-muted-foreground">View and audit all system activity across all modules</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Activity Logs" inline size="sm" />
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={isExporting || totalLogs === 0}
          >
            <Download className="w-4 h-4 mr-2" />
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Export CSV"}
          </Button>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="w-4 h-4 mr-2" />
            Filters {hasActiveFilters && <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full ml-1">{Object.values(filters).filter(v => v && v !== "").length}</span>}
          </Button>
          <Button variant="outline" onClick={() => window.location.reload()}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Logs</p>
                <p className="text-3xl font-bold">{totalLogs.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Database className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Today</p>
                <p className="text-3xl font-bold text-green-600">{todayCount}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <Info className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-3xl font-bold text-amber-600">{warningCount}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-3xl font-bold text-red-600">{criticalCount}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <X className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
              <div className="md:col-span-2 lg:col-span-2">
                <Label htmlFor="search" className="block text-sm font-medium mb-1">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by entity name, description, user..."
                    value={filters.search}
                    onChange={e => handleFilterChange("search", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="userRole" className="block text-sm font-medium mb-1">User Role</Label>
                <Select value={filters.userRole} onValueChange={v => handleFilterChange("userRole", v as UserRole)}>
                  <SelectTrigger id="userRole">
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Roles</SelectItem>
                    <SelectItem value="owner">Owner</SelectItem>
                    <SelectItem value="assistant">Assistant</SelectItem>
                    <SelectItem value="driver">Driver</SelectItem>
                    <SelectItem value="customer">Customer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="action" className="block text-sm font-medium mb-1">Action</Label>
                <Select value={filters.action} onValueChange={v => handleFilterChange("action", v as ActivityAction)}>
                  <SelectTrigger id="action">
                    <SelectValue placeholder="All Actions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Actions</SelectItem>
                    {(Object.keys(ACTION_LABELS) as ActivityAction[]).map(action => (
                      <SelectItem key={action} value={action}>{ACTION_LABELS[action]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="entityType" className="block text-sm font-medium mb-1">Entity Type</Label>
                <Select value={filters.entityType} onValueChange={v => handleFilterChange("entityType", v as ActivityEntityType)}>
                  <SelectTrigger id="entityType">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Types</SelectItem>
                    {(Object.keys(ENTITY_LABELS) as ActivityEntityType[]).map(type => (
                      <SelectItem key={type} value={type}>{ENTITY_LABELS[type].label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="severity" className="block text-sm font-medium mb-1">Severity</Label>
                <Select value={filters.severity} onValueChange={v => handleFilterChange("severity", v as "info" | "warning" | "critical" | "")}>
                  <SelectTrigger id="severity">
                    <SelectValue placeholder="All Severities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Severities</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="startDate" className="block text-sm font-medium mb-1">Date Range</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate}
                    onChange={e => handleFilterChange("startDate", e.target.value)}
                    className="w-full"
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate}
                    onChange={e => handleFilterChange("endDate", e.target.value)}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="lg:col-span-2">
                <Label htmlFor="entityId" className="block text-sm font-medium mb-1">Entity ID (Optional)</Label>
                <Input
                  id="entityId"
                  placeholder="Filter by specific entity ID..."
                  value={filters.entityId}
                  onChange={e => handleFilterChange("entityId", e.target.value)}
                />
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-4 flex items-center justify-end">
                <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                  <X className="w-4 h-4 mr-1" />
                  Clear All Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Activity Logs Table */}
      <Card className="border-border/50">
        <CardHeader className="pb-0">
          <CardTitle>Activity Log ({totalLogs} {totalLogs === 1 ? "record" : "records"})</CardTitle>
          <CardDescription>Showing page {filters.page} of {totalPages || 1} ({paginatedLogs.length} of {totalLogs})</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {paginatedLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-48">Timestamp</TableHead>
                    <TableHead className="w-32">User</TableHead>
                    <TableHead className="w-24">Role</TableHead>
                    <TableHead className="w-32">Action</TableHead>
                    <TableHead className="w-32">Entity</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-24">Severity</TableHead>
                    <TableHead className="w-12 text-center">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLogs.map(log => (
                    <TableRow key={log.id} className="hover:bg-accent transition-colors cursor-pointer" onClick={() => handleOpenDetail(log)}>
                      <TableCell className="font-mono text-sm whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium">{log.userName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={ROLE_COLORS[log.userRole]}>
                          {ROLE_LABELS[log.userRole]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={ACTION_COLORS[log.action] || "bg-gray-100 text-gray-800"}>
                          {ACTION_LABELS[log.action] || log.action}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {ENTITY_LABELS[log.entityType]?.icon}
                          <span className="text-sm">{ENTITY_LABELS[log.entityType]?.label || log.entityType}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[300px] truncate" title={log.description}>
                        {log.description}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={SEVERITY_COLORS[log.severity]}>
                          {log.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); handleOpenDetail(log); }} className="h-7 w-7" aria-label={`View details for ${log.action} on ${log.entityType}`}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <Database className="w-12 h-12 mb-2 opacity-50" />
              <p>{filters.search || hasActiveFilters ? "No logs match your filters" : "No activity logs yet"}</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t pt-4 mt-4">
              <div className="text-sm text-muted-foreground">
                Page {filters.page} of {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={filters.page === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={filters.page === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-600" />
              Activity Log Details
            </DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4 py-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Timestamp</Label>
                  <p className="font-mono text-sm">{formatDateTime(selectedLog.createdAt)}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Log ID</Label>
                  <p className="font-mono text-sm">{selectedLog.id}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">User</Label>
                  <p className="font-medium">{selectedLog.userName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Role</Label>
                  <p>
                    <Badge variant="outline" className={ROLE_COLORS[selectedLog.userRole]}>
                      {ROLE_LABELS[selectedLog.userRole]}
                    </Badge>
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Action</Label>
                  <p>
                    <Badge variant="outline" className={ACTION_COLORS[selectedLog.action] || "bg-gray-100 text-gray-800"}>
                      {ACTION_LABELS[selectedLog.action] || selectedLog.action}
                    </Badge>
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Entity</Label>
                  <p className="flex items-center gap-1">
                    {ENTITY_LABELS[selectedLog.entityType]?.icon}
                    <span>{ENTITY_LABELS[selectedLog.entityType]?.label || selectedLog.entityType}: {selectedLog.entityName}</span>
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Entity ID</Label>
                  <p className="font-mono text-sm">{selectedLog.entityId}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Severity</Label>
                  <p>
                    <Badge variant="outline" className={SEVERITY_COLORS[selectedLog.severity]}>
                      {selectedLog.severity}
                    </Badge>
                  </p>
                </div>
              </div>

              <Separator />

              <div>
                <Label className="text-xs text-muted-foreground">Description</Label>
                <p className="mt-1">{selectedLog.description}</p>
              </div>

              {selectedLog.beforeValues && Object.keys(selectedLog.beforeValues).length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Before Values</Label>
                  <pre className="mt-1 p-3 bg-muted rounded-lg text-sm overflow-x-auto max-h-48"><code>{JSON.stringify(selectedLog.beforeValues, null, 2)}</code></pre>
                </div>
              )}

              {selectedLog.afterValues && Object.keys(selectedLog.afterValues).length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">After Values</Label>
                  <pre className="mt-1 p-3 bg-muted rounded-lg text-sm overflow-x-auto max-h-48"><code>{JSON.stringify(selectedLog.afterValues, null, 2)}</code></pre>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}