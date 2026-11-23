"use client";

import { useState } from "react";
import { useAuthStore, useHydrated } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { formatDate, formatFileSize, generateId } from "@/lib/utils";
import {
  Database,
  Download,
  Upload,
  RotateCcw,
  CheckCircle,
  Clock,
  Trash2,
  FileText,
  HardDrive,
  History,
  AlertTriangle,
} from "lucide-react";
import { BackupStatus } from "@/types/entities";

import { useProductStore } from "@/lib/store/useProductStore";
import { useSupplierStore } from "@/lib/store/useSupplierStore";
import { useInventoryStore } from "@/lib/store/useInventoryStore";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { useFinancialStore } from "@/lib/store/useFinancialStore";
import { useNotificationStore } from "@/lib/store/useNotificationStore";
import { useActivityLogStore } from "@/lib/store/useActivityLogStore";

interface BackupRecord {
  id: string;
  fileName: string;
  size: number;
  status: BackupStatus;
  createdAt: string;
  completedAt?: string;
  error?: string;
  tables: string[];
  recordCounts: Record<string, number>;
}

interface RestorePreview {
  backupId: string;
  fileName: string;
  tables: string[];
  recordCounts: Record<string, number>;
  conflicts: Array<{
    table: string;
    type: "new" | "update" | "delete";
    count: number;
  }>;
}

// Generate simulated backup history
const generateInitialBackups = (): BackupRecord[] => [
  {
    id: "bkp-1",
    fileName: "rcs-backup-2024-12-14T08-00-00.json",
    size: 245760,
    status: "success",
    createdAt: "2024-12-14T08:00:00Z",
    completedAt: "2024-12-14T08:00:05Z",
    tables: ["products", "categories", "suppliers", "purchaseOrders", "inventory", "posOrders", "onlineOrders", "deliveries", "trucks", "drivers", "expenses", "payments", "users", "settings", "notifications"],
    recordCounts: { products: 52, categories: 8, suppliers: 12, purchaseOrders: 15, inventory: 52, posOrders: 89, onlineOrders: 34, deliveries: 28, trucks: 5, drivers: 4, expenses: 42, payments: 67, users: 4, settings: 7, notifications: 23 },
  },
  {
    id: "bkp-2",
    fileName: "rcs-backup-2024-12-13T08-00-00.json",
    size: 238912,
    status: "success",
    createdAt: "2024-12-13T08:00:00Z",
    completedAt: "2024-12-13T08:00:04Z",
    tables: ["products", "categories", "suppliers", "purchaseOrders", "inventory", "posOrders", "onlineOrders", "deliveries", "trucks", "drivers", "expenses", "payments", "users", "settings", "notifications"],
    recordCounts: { products: 51, categories: 8, suppliers: 12, purchaseOrders: 14, inventory: 51, posOrders: 85, onlineOrders: 32, deliveries: 27, trucks: 5, drivers: 4, expenses: 40, payments: 65, users: 4, settings: 7, notifications: 21 },
  },
  {
    id: "bkp-3",
    fileName: "rcs-backup-2024-12-12T08-00-00.json",
    size: 234560,
    status: "success",
    createdAt: "2024-12-12T08:00:00Z",
    completedAt: "2024-12-12T08:00:03Z",
    tables: ["products", "categories", "suppliers", "purchaseOrders", "inventory", "posOrders", "onlineOrders", "deliveries", "trucks", "drivers", "expenses", "payments", "users", "settings", "notifications"],
    recordCounts: { products: 50, categories: 8, suppliers: 11, purchaseOrders: 13, inventory: 50, posOrders: 82, onlineOrders: 30, deliveries: 25, trucks: 5, drivers: 4, expenses: 38, payments: 63, users: 4, settings: 7, notifications: 19 },
  },
  {
    id: "bkp-4",
    fileName: "rcs-backup-2024-12-11T08-00-00.json",
    size: 0,
    status: "failed",
    createdAt: "2024-12-11T08:00:00Z",
    completedAt: "2024-12-11T08:00:02Z",
    error: "localStorage quota exceeded (simulated)",
    tables: [],
    recordCounts: {},
  },
];

export default function BackupsPage() {
  const hydrated = useHydrated();
  const { currentUser } = useAuthStore();
  const { can } = usePermissions();
  // Lazy initialization for backups from localStorage
  const [backups, setBackups] = useState<BackupRecord[]>(() => {
    if (typeof window === "undefined") return generateInitialBackups();
    const saved = localStorage.getItem("rcs-backup-history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return generateInitialBackups();
      }
    }
    return generateInitialBackups();
  });
  const [isCreating, setIsCreating] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [restorePreview, setRestorePreview] = useState<RestorePreview | null>(null);
  const [selectedBackup, setSelectedBackup] = useState<BackupRecord | null>(null);

  // Lazy initialization for auto backup config
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(() => {
    if (typeof window === "undefined") return true;
    const autoBackup = localStorage.getItem("rcs-auto-backup");
    if (autoBackup) {
      try {
        const parsed = JSON.parse(autoBackup);
        return parsed.enabled ?? true;
      } catch {
        return true;
      }
    }
    return true;
  });
  const [autoBackupTime, setAutoBackupTime] = useState(() => {
    if (typeof window === "undefined") return "02:00";
    const autoBackup = localStorage.getItem("rcs-auto-backup");
    if (autoBackup) {
      try {
        const parsed = JSON.parse(autoBackup);
        return parsed.time ?? "02:00";
      } catch {
        return "02:00";
      }
    }
    return "02:00";
  });

  // Persist backups to localStorage
  const saveBackups = (newBackups: BackupRecord[]) => {
    setBackups(newBackups);
    localStorage.setItem("rcs-backup-history", JSON.stringify(newBackups));
  };

  const saveAutoBackupConfig = () => {
    localStorage.setItem("rcs-auto-backup", JSON.stringify({ enabled: autoBackupEnabled, time: autoBackupTime }));
  };

  const handleCreateBackup = async () => {
    setIsCreating(true);

    // Simulate backup creation
    await new Promise(resolve => setTimeout(resolve, 2000));

    // In a real app, we'd gather from all stores
    const tables = [
      "products", "categories", "suppliers", "purchaseOrders",
      "inventory", "posOrders", "onlineOrders", "deliveries",
      "trucks", "drivers", "expenses", "payments", "users",
      "settings", "notifications", "activityLogs"
    ];

    const recordCounts = {
      products: 52, categories: 8, suppliers: 12, purchaseOrders: 15,
      inventory: 52, posOrders: 89, onlineOrders: 34, deliveries: 28,
      trucks: 5, drivers: 4, expenses: 42, payments: 67, users: 4,
      settings: 7, notifications: 23, activityLogs: 156
    };

    const newBackup: BackupRecord = {
      id: generateId("bkp"),
      fileName: `rcs-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
      size: 250000 + Math.floor(Math.random() * 50000),
      status: "success",
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      tables,
      recordCounts,
    };

    saveBackups([newBackup, ...backups]);
    setIsCreating(false);

    // Show success notification
    useNotificationStore.getState().addNotification({
      userId: currentUser?.id || "user-owner-1",
      title: "Backup Completed",
      message: `Backup ${newBackup.fileName} created successfully`,
      category: "system",
      priority: "normal",
      isRead: false,
      actionUrl: "/owner/backups",
      actionLabel: "View Backups",
    });
  };

  const handleDownloadBackup = (backup: BackupRecord) => {
    // Gather all data from stores
    const backupData = {
      metadata: {
        version: "1.0",
        createdAt: backup.createdAt,
        appVersion: "1.0.0",
        backupId: backup.id,
      },
      products: useProductStore.getState().products,
      categories: useProductStore.getState().categories,
      suppliers: useSupplierStore.getState().suppliers,
      purchaseOrders: useSupplierStore.getState().purchaseOrders,
      inventory: useInventoryStore.getState().movements,
      stockMovements: useInventoryStore.getState().movements,
      posOrders: usePOSStore.getState().orders,
      onlineOrders: usePOSStore.getState().orders,
      deliveries: useDeliveryStore.getState().deliveries,
      trucks: useDeliveryStore.getState().trucks,
      drivers: useDeliveryStore.getState().drivers,
      expenses: useFinancialStore.getState().expenses,
      supplierPayments: useFinancialStore.getState().supplierPayments,
      cashFlow: useFinancialStore.getState().cashFlowEntries,
      users: useAuthStore.getState().users,
      settings: JSON.parse(localStorage.getItem("rcs-settings") || "{}"),
      notifications: useNotificationStore.getState().notifications,
      activityLogs: useActivityLogStore.getState().logs,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backup.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestorePreview = (backup: BackupRecord) => {
    setSelectedBackup(backup);

    // Simulate preview - in real app, parse the backup file
    const preview: RestorePreview = {
      backupId: backup.id,
      fileName: backup.fileName,
      tables: backup.tables,
      recordCounts: backup.recordCounts,
      conflicts: [
        { table: "products", type: "update", count: 3 },
        { table: "onlineOrders", type: "new", count: 2 },
        { table: "expenses", type: "update", count: 1 },
      ],
    };

    setRestorePreview(preview);
    setRestoreDialogOpen(true);
  };

  const handleConfirmRestore = async () => {
    if (!selectedBackup) return;

    setRestoreDialogOpen(false);

    // Simulate restore process
    alert(`Restoring from ${selectedBackup.fileName}... (simulated)`);

    // In real app: parse backup file, validate schema, apply changes
    // For now, just show success
    useNotificationStore.getState().addNotification({
      userId: currentUser?.id || "user-owner-1",
      title: "Restore Completed",
      message: `Data restored from ${selectedBackup.fileName}`,
      category: "system",
      priority: "normal",
      isRead: false,
      actionUrl: "/owner/backups",
      actionLabel: "View Backups",
    });
  };

  const handleDeleteBackup = (id: string) => {
    if (confirm("Delete this backup record? This cannot be undone.")) {
      saveBackups(backups.filter(b => b.id !== id));
    }
  };

  const statusColors = {
    success: "bg-green-100 text-green-800 border-green-200",
    failed: "bg-red-100 text-red-800 border-red-200",
    "in-progress": "bg-blue-100 text-blue-800 border-blue-200",
    scheduled: "bg-gray-100 text-gray-800 border-gray-200",
  };

  const canView = can("manage_backups");

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Backup Management</h1>
            <p className="text-muted-foreground">Manage automated backups and manual restore points</p>
          </div>
          <SimulatedBadge feature="Backup Management" />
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
            <p className="text-muted-foreground">You don&apos;t have permission to manage backups.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const latestBackup = backups[0];
  const successfulBackups = backups.filter(b => b.status === "success").length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Backup Management</h1>
          <p className="text-muted-foreground">Manage automated backups and manual restore points</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Backup Management" inline size="sm" />
          <Button onClick={handleCreateBackup} disabled={isCreating}>
            <Database className="w-4 h-4 mr-2" />
            {isCreating ? "Creating..." : "Create Backup Now"}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Backups</p>
                <p className="text-3xl font-bold">{backups.length}</p>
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
                <p className="text-sm text-muted-foreground">Successful</p>
                <p className="text-3xl font-bold text-green-600">{successfulBackups}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Latest Backup</p>
                <p className="text-3xl font-bold">{latestBackup ? formatDate(latestBackup.createdAt, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never"}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Size</p>
                <p className="text-3xl font-bold">{formatFileSize(backups.reduce((sum, b) => sum + b.size, 0))}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                <HardDrive className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Auto Backup Settings */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><RotateCcw className="w-5 h-5" /> Automated Backup Schedule</CardTitle>
          <CardDescription>Configure automatic daily backups (simulated)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="font-medium">Enable Automatic Daily Backups</Label>
              <p className="text-sm text-muted-foreground">Creates a full backup at the specified time each day</p>
            </div>
            <Switch
              checked={autoBackupEnabled}
              onCheckedChange={(checked: boolean) => { setAutoBackupEnabled(checked); saveAutoBackupConfig(); }}
            />
          </div>

          {autoBackupEnabled && (
            <div className="flex items-center gap-4">
              <Label htmlFor="backup-time">Backup Time</Label>
              <Input id="backup-time" type="time" value={autoBackupTime} onChange={e => { setAutoBackupTime(e.target.value); saveAutoBackupConfig(); }} className="w-40" />
              <p className="text-sm text-muted-foreground">Runs daily at this time (simulated via cron)</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="history" className="space-y-6">
        <TabsList>
          <TabsTrigger value="history"><History className="w-4 h-4 mr-2" />Backup History</TabsTrigger>
          <TabsTrigger value="restore"><RotateCcw className="w-4 h-4 mr-2" />Restore</TabsTrigger>
        </TabsList>

        {/* Backup History Tab */}
        <TabsContent value="history">
          <Card className="border-border/50">
            <CardHeader className="pb-0">
              <CardTitle>Backup History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {backups.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Completed</TableHead>
                        <TableHead>Tables</TableHead>
                        <TableHead>Records</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {backups.map(backup => (
                        <TableRow key={backup.id} className="hover:bg-accent transition-colors">
                          <TableCell className="font-mono text-sm">{backup.fileName}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={statusColors[backup.status]}>
                              {backup.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatFileSize(backup.size)}</TableCell>
                          <TableCell>{formatDate(backup.createdAt, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}</TableCell>
                          <TableCell>{backup.completedAt ? formatDate(backup.completedAt, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "-"}</TableCell>
                          <TableCell className="hidden md:table-cell">{backup.tables.length}</TableCell>
                          <TableCell className="hidden md:table-cell">{Object.values(backup.recordCounts).reduce((a, b) => a + b, 0)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" onClick={() => handleDownloadBackup(backup)} className="h-7 w-7" aria-label="Download backup">
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleRestorePreview(backup)} className="h-7 w-7" aria-label="Preview restore">
                                <RotateCcw className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteBackup(backup.id)} className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" aria-label="Delete backup">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 text-muted-foreground">
                  <Database className="w-12 h-12 mb-2 opacity-50" />
                  <p>No backups yet. Create your first backup!</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Restore Tab */}
        <TabsContent value="restore">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><RotateCcw className="w-5 h-5" /> Restore from Backup</CardTitle>
              <CardDescription>Preview and restore data from a backup file</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">Drag & drop a backup JSON file here, or click to browse</p>
                <Input type="file" accept=".json" className="w-full max-w-md mx-auto" onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    alert(`File selected: ${file.name} (simulated - would parse and show preview)`);
                  }
                }} />
                <p className="text-xs text-muted-foreground mt-2">Supported: .json files from RCS Backup exports</p>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-3">Or select from history</h4>
                <div className="grid gap-2 md:grid-cols-2">
                  {backups.filter(b => b.status === "success").map(backup => (
                    <Button
                      key={backup.id}
                      variant="outline"
                      className="justify-start"
                      onClick={() => handleRestorePreview(backup)}
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-mono text-sm">{backup.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(backup.createdAt)} · {formatFileSize(backup.size)} · {Object.values(backup.recordCounts).reduce((a, b) => a + b, 0)} records
                          </p>
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Restore Preview Dialog */}
      <Dialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Restore Preview
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {restorePreview && (
              <>
                <div className="flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-medium">This will replace current data with backup data. Review changes below.</span>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Backup: {restorePreview.fileName}</h4>
                  <p className="text-sm text-muted-foreground">{restorePreview.tables.length} tables · {Object.values(restorePreview.recordCounts).reduce((a, b) => a + b, 0)} total records</p>
                </div>

                <Separator />

                <div>
                  <h5 className="font-medium mb-2">Data Conflicts</h5>
                  {restorePreview.conflicts.length > 0 ? (
                    <div className="space-y-2">
                      {restorePreview.conflicts.map((conflict, i) => (
                        <div key={i} className="flex items-center justify-between p-3 border rounded-lg bg-muted/50">
                          <div className="flex items-center gap-3">
                            <Badge variant={conflict.type === "new" ? "success" : conflict.type === "update" ? "default" : "destructive"}>
                              {conflict.type.toUpperCase()}
                            </Badge>
                            <span>{conflict.table}: {conflict.count} record(s)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No conflicts detected</p>
                  )}
                </div>

                <Separator />

                <div>
                  <h5 className="font-medium mb-2">Tables in Backup</h5>
                  <div className="grid gap-2 sm:grid-cols-2 max-h-48 overflow-y-auto">
                    {Object.entries(restorePreview.recordCounts).map(([table, count]) => (
                      <div key={table} className="flex items-center justify-between p-2 border rounded text-sm">
                        <span>{table}</span>
                        <Badge variant="secondary">{count} records</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestoreDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleConfirmRestore} className="bg-amber-600 hover:bg-amber-700">
              <RotateCcw className="w-4 h-4 mr-2" />
              Confirm Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}