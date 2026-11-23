"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useNotificationStore, useNotificationStoreHydrated, useNotifications, useUnreadCount, useNotificationPreferences } from "@/lib/store/useNotificationStore";
import { useAuthStore, useHydrated } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { formatDateTime, cn } from "@/lib/utils";
import type { NotificationCategory, NotificationPriority } from "@/types/entities";
import {
  Bell,
  Filter,
  Check,
  Mail,
  Smartphone,
  Bell as BellIcon,
  Volume2,
  Moon,
  Sun,
  ChevronDown,
  Trash2,
  Eye,
} from "lucide-react";

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "orders", label: "Orders" },
  { value: "inventory", label: "Inventory" },
  { value: "deliveries", label: "Deliveries" },
  { value: "payments", label: "Payments" },
  { value: "expenses", label: "Expenses" },
  { value: "accounts", label: "Accounts" },
  { value: "system", label: "System" },
];

const PRIORITIES = [
  { value: "all", label: "All Priorities" },
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

const PRIORITY_COLORS = {
  urgent: "bg-red-100 text-red-800 border-red-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  normal: "bg-blue-100 text-blue-800 border-blue-200",
  low: "bg-gray-100 text-gray-800 border-gray-200",
};

const CATEGORY_ICONS = {
  orders: <ShoppingCart className="w-4 h-4" />,
  inventory: <Box className="w-4 h-4" />,
  deliveries: <Truck className="w-4 h-4" />,
  payments: <CreditCard className="w-4 h-4" />,
  expenses: <Receipt className="w-4 h-4" />,
  accounts: <Users className="w-4 h-4" />,
  system: <Settings className="w-4 h-4" />,
};

import { ShoppingCart, Box, Truck, CreditCard, Receipt, Users, Settings } from "lucide-react";

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  isRead: boolean;
  actionUrl?: string;
  actionLabel?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  createdAt: string;
  updatedAt: string;
  readAt?: string;
}

function NotificationRow({ notification, onMarkRead, onDelete, onView }: {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onView: (url: string) => void;
}) {
  const priorityClass = PRIORITY_COLORS[notification.priority as keyof typeof PRIORITY_COLORS] || PRIORITY_COLORS.normal;

  return (
    <TableRow className={cn(!notification.isRead && "bg-muted/30 font-medium", "hover:bg-accent transition-colors")}>
      <TableCell className="w-10">
        {!notification.isRead && <div className="w-2 h-2 rounded-full bg-primary" />}
      </TableCell>
      <TableCell className="w-12">
        <div className="flex items-center justify-center">
          {CATEGORY_ICONS[notification.category as keyof typeof CATEGORY_ICONS] || <Bell className="w-4 h-4 text-muted-foreground" />}
        </div>
      </TableCell>
      <TableCell>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{notification.title}</span>
            <Badge variant="outline" className={cn("text-xs", priorityClass)}>
              {notification.priority}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-1">{notification.message}</p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="capitalize">{notification.category}</span>
            <span>{formatDateTime(notification.createdAt)}</span>
            {notification.actionUrl && (
              <Button variant="ghost" size="icon" onClick={() => onView(notification.actionUrl!)} className="h-6 w-6 p-0" aria-label="View notification details">
                <Eye className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">{notification.category}</Badge>
        </div>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          {!notification.isRead && (
            <Button variant="ghost" size="icon" onClick={() => onMarkRead(notification.id)} className="h-7 w-7" aria-label="Mark as read">
              <Check className="w-4 h-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => onDelete(notification.id)} className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" aria-label="Delete notification">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

interface NotificationPreferences {
  userId: string;
  categories: Record<string, boolean>;
  priorities: Record<string, boolean>;
  channels: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  quietHours?: { start: string; end: string };
}

function PreferencesDialog({ open, onOpenChange, preferences, onUpdate }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preferences: NotificationPreferences;
  onUpdate: (prefs: NotificationPreferences) => void;
}) {
  const [localPrefs, setLocalPrefs] = useState<NotificationPreferences>(() => preferences);

  // Reset local prefs when preferences prop changes (dialog reopens with new data)
  const prevPreferencesRef = useRef(preferences);
  useEffect(() => {
    if (prevPreferencesRef.current !== preferences) {
      prevPreferencesRef.current = preferences;
      setLocalPrefs(preferences);
    }
  }, [preferences]);

  const handleCategoryChange = (category: string, checked: boolean) => {
    setLocalPrefs((prev: NotificationPreferences) => ({
      ...prev,
      categories: { ...prev.categories, [category]: checked }
    }));
  };

  const handlePriorityChange = (priority: string, checked: boolean) => {
    setLocalPrefs((prev: NotificationPreferences) => ({
      ...prev,
      priorities: { ...prev.priorities, [priority]: checked }
    }));
  };

  const handleChannelChange = (channel: string, checked: boolean) => {
    setLocalPrefs((prev: NotificationPreferences) => ({
      ...prev,
      channels: { ...prev.channels, [channel]: checked }
    }));
  };

  const handleQuietHoursChange = (field: "start" | "end", value: string) => {
    setLocalPrefs((prev: NotificationPreferences) => ({
      ...prev,
      quietHours: { ...(prev.quietHours || { start: "22:00", end: "07:00" }), [field]: value }
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Notification Preferences</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          {/* Categories */}
          <div>
            <h4 className="font-medium mb-3">Categories</h4>
            <div className="grid gap-2 md:grid-cols-2">
              {Object.entries(localPrefs.categories).map(([key, value]) => (
                <Label key={key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={value} onCheckedChange={(checked: boolean) => handleCategoryChange(key, checked)} />
                  <span className="capitalize">{key}</span>
                </Label>
              ))}
            </div>
          </div>

          <Separator />

          {/* Priorities */}
          <div>
            <h4 className="font-medium mb-3">Priorities</h4>
            <div className="grid gap-2 md:grid-cols-2">
              {Object.entries(localPrefs.priorities).map(([key, value]) => (
                <Label key={key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={value} onCheckedChange={(checked: boolean) => handlePriorityChange(key, checked)} />
                  <span className="capitalize">{key}</span>
                </Label>
              ))}
            </div>
          </div>

          <Separator />

          {/* Channels */}
          <div>
            <h4 className="font-medium mb-3">Channels</h4>
            <div className="grid gap-2 md:grid-cols-2">
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={localPrefs.channels.inApp} onCheckedChange={(checked: boolean) => handleChannelChange("inApp", checked)} />
                <div className="flex items-center gap-2">
                  <BellIcon className="w-4 h-4" />
                  <span>In-App</span>
                </div>
              </Label>
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={localPrefs.channels.email} onCheckedChange={(checked: boolean) => handleChannelChange("email", checked)} />
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>Email <SimulatedBadge feature="Email Notifications" inline size="sm" /></span>
                </div>
              </Label>
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={localPrefs.channels.sms} onCheckedChange={(checked: boolean) => handleChannelChange("sms", checked)} />
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  <span>SMS <SimulatedBadge feature="SMS Notifications" inline size="sm" /></span>
                </div>
              </Label>
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={localPrefs.channels.push} onCheckedChange={(checked: boolean) => handleChannelChange("push", checked)} />
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4" />
                  <span>Push <SimulatedBadge feature="Push Notifications" inline size="sm" /></span>
                </div>
              </Label>
            </div>
          </div>

          <Separator />

          {/* Quiet Hours */}
          <div>
            <h4 className="font-medium mb-3">Quiet Hours</h4>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4" />
                <Label htmlFor="quiet-start">Start</Label>
                <Input id="quiet-start" type="time" value={localPrefs.quietHours?.start || "22:00"} onChange={e => handleQuietHoursChange("start", e.target.value)} className="w-32" />
              </div>
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4" />
                <Label htmlFor="quiet-end">End</Label>
                <Input id="quiet-end" type="time" value={localPrefs.quietHours?.end || "07:00"} onChange={e => handleQuietHoursChange("end", e.target.value)} className="w-32" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-1">No notifications will be sent during these hours (simulated)</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setLocalPrefs(preferences); onOpenChange(false); }}>Cancel</Button>
          <Button onClick={() => { onUpdate(localPrefs); onOpenChange(false); }}>Save Preferences</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function NotificationsPage() {
  const hydrated = useHydrated();
  const notificationHydrated = useNotificationStoreHydrated();
  const { currentUser } = useAuthStore();
  const isHydrated = hydrated && notificationHydrated;
  const { can } = usePermissions();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [readFilter, setReadFilter] = useState<"all" | "read" | "unread">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [prefsDialogOpen, setPrefsDialogOpen] = useState(false);

  const notifications = useNotifications({
    userId: currentUser?.id,
    category: categoryFilter !== "all" ? categoryFilter as NotificationCategory : undefined,
    priority: priorityFilter !== "all" ? priorityFilter as NotificationPriority : undefined,
    isRead: readFilter === "all" ? undefined : readFilter === "unread" ? false : true,
  });

  const unreadCount = useUnreadCount(currentUser?.id || "");
  const preferences = useNotificationPreferences(currentUser?.id || "");

  const filteredNotifications = useMemo(() => {
    if (!searchQuery) return notifications;
    const query = searchQuery.toLowerCase();
    return notifications.filter(n =>
      n.title.toLowerCase().includes(query) ||
      n.message.toLowerCase().includes(query)
    );
  }, [notifications, searchQuery]);

  const handleMarkRead = (id: string) => {
    useNotificationStore.getState().markAsRead(id, currentUser?.id || "");
  };

  const handleMarkAllRead = () => {
    useNotificationStore.getState().markAllAsRead(currentUser?.id || "");
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this notification?")) {
      useNotificationStore.getState().deleteNotification(id);
    }
  };

  const handleView = (url: string) => {
    window.location.href = url;
  };

  const handleUpdatePreferences = (prefs: NotificationPreferences) => {
    useNotificationStore.getState().updatePreferences(currentUser?.id || "", prefs);
  };

  const canView = can("view_notifications");

  if (!isHydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Notifications</h1>
            <p className="text-muted-foreground">Manage and view your notifications</p>
          </div>
          <SimulatedBadge feature="Notifications" />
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
            <Bell className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don&apos;t have permission to view notifications.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Manage and view your notifications</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Notifications" inline size="sm" />
          <Button variant="outline" onClick={() => setPrefsDialogOpen(true)}>
            <ChevronDown className="w-4 h-4 mr-2" />
            Preferences
          </Button>
          <Button variant="outline" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
            <Check className="w-4 h-4 mr-2" />
            Mark All Read ({unreadCount})
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[250px] max-w-md">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search notifications..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Priorities" />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={readFilter} onValueChange={(value: "all" | "read" | "unread") => setReadFilter(value)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="unread">Unread Only</SelectItem>
                <SelectItem value="read">Read Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      <Card className="border-border/50">
        <CardHeader className="pb-0">
          <CardTitle className="flex items-center justify-between">
            <span>Notifications ({filteredNotifications.length})</span>
            {unreadCount > 0 && (
              <Badge variant="default" className="ml-2">{unreadCount} unread</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredNotifications.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Notification</TableHead>
                    <TableHead className="hidden md:table-cell">Category</TableHead>
                    <TableHead className="text-right w-24">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredNotifications.map(n => (
                    <NotificationRow
                      key={n.id}
                      notification={n}
                      onMarkRead={handleMarkRead}
                      onDelete={handleDelete}
                      onView={handleView}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <Bell className="w-12 h-12 mb-2 opacity-50" />
              <p>No notifications found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preferences Dialog */}
      <PreferencesDialog
        open={prefsDialogOpen}
        onOpenChange={setPrefsDialogOpen}
        preferences={preferences}
        onUpdate={handleUpdatePreferences}
      />
    </div>
  );
}