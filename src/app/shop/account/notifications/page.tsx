"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import { useHydrated, useIsAuthenticated, useCurrentUser } from "@/lib/store/useAuthStore";
import { useCustomerStore, useCustomerStoreHydrated } from "@/lib/store/useCustomerStore";
import { useNotificationStore, useNotificationStoreHydrated, useNotifications, useUnreadCount, useNotificationPreferences } from "@/lib/store/useNotificationStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import type { NotificationCategory, NotificationPriority, NotificationPreferences } from "@/types/entities";
import {
  Bell,
  Mail,
  BellOff,
  Filter,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Truck,
  ShoppingBag,
  CreditCard,
  Settings,
  Shield,
  Info,
  MoreVertical,
} from "lucide-react";

const CATEGORIES = [
  { value: "all", label: "All", icon: Bell },
  { value: "orders", label: "Orders", icon: ShoppingBag },
  { value: "deliveries", label: "Deliveries", icon: Truck },
  { value: "payments", label: "Payments", icon: CreditCard },
  { value: "promotions", label: "Promotions", icon: Info },
  { value: "system", label: "System", icon: Settings },
] as const;

const PRIORITIES = [
  { value: "all", label: "All Priorities" },
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
] as const;

export default function ShopNotifications() {
  const hydrated = useHydrated();
  const customerHydrated = useCustomerStoreHydrated();
  const notificationHydrated = useNotificationStoreHydrated();
  const isAuthenticated = useIsAuthenticated();
  const currentUser = useCurrentUser();
  const { findByEmail } = useCustomerStore();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<string>("list");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterRead, setFilterRead] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Get user's customer ID for notifications
  const customer = useMemo(() => {
    if (!currentUser) return null;
    return findByEmail(currentUser.email);
  }, [currentUser, findByEmail]);

  const userId = customer?.id || (currentUser?.id === "user-owner-1" ? "user-owner-1" : currentUser?.id === "user-assistant-1" ? "user-assistant-1" : "user-customer-1");

  // Fetch notifications
  const notifications = useNotifications({
    userId,
    category: filterCategory === "all" ? undefined : filterCategory as NotificationCategory,
    priority: filterPriority === "all" ? undefined : filterPriority as NotificationPriority,
    isRead: filterRead === "all" ? undefined : filterRead === "unread",
  });

  const unreadCount = useUnreadCount(userId);
  const preferences = useNotificationPreferences(userId);

  // Filter by search query
  const filteredNotifications = useMemo(() => {
    if (!searchQuery.trim()) return notifications;
    const query = searchQuery.toLowerCase();
    return notifications.filter(
      (n) =>
        n.title.toLowerCase().includes(query) ||
        n.message.toLowerCase().includes(query) ||
        n.category.toLowerCase().includes(query)
    );
  }, [notifications, searchQuery]);

  const handleMarkAsRead = (id: string) => {
    const success = useNotificationStore.getState().markAsRead(id, userId);
    if (success) {
      toast({ title: "Marked as Read", description: "Notification marked as read." });
    }
  };

  const handleMarkAllAsRead = () => {
    const count = useNotificationStore.getState().markAllAsRead(userId);
    if (count > 0) {
      toast({ title: "All Marked as Read", description: `${count} notifications marked as read.` });
    }
  };

  const handleDelete = (id: string) => {
    const success = useNotificationStore.getState().deleteNotification(id);
    if (success) {
      toast({ title: "Deleted", description: "Notification removed." });
    }
  };

  const handleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handlePreferenceChange = (category: NotificationCategory, value: boolean) => {
    useNotificationStore.getState().updatePreferences(userId, { categories: { [category]: value } as Record<NotificationCategory, boolean> });
    toast({ title: "Updated", description: `${category} notifications ${value ? "enabled" : "disabled"}.` });
  };

  const handlePriorityChange = (priority: NotificationPriority, value: boolean) => {
    useNotificationStore.getState().updatePreferences(userId, { priorities: { [priority]: value } as Record<NotificationPriority, boolean> });
    toast({ title: "Updated", description: `${priority} priority notifications ${value ? "enabled" : "disabled"}.` });
  };

  const handleChannelChange = (channel: keyof NonNullable<NotificationPreferences["channels"]>, value: boolean) => {
    useNotificationStore.getState().updatePreferences(userId, { channels: { [channel]: value } as NotificationPreferences["channels"] });
    toast({ title: "Updated", description: `${channel} channel ${value ? "enabled" : "disabled"} (simulated).` });
  };

  const getCategoryIcon = (category: string) => {
    const cat = CATEGORIES.find((c) => c.value === category);
    return cat?.icon || Bell;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-destructive text-destructive-foreground";
      case "high": return "bg-orange-500 text-white";
      case "normal": return "bg-primary text-primary-foreground";
      case "low": return "bg-muted text-muted-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = parseISO(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return format(date, "MMM d, yyyy");
    } catch {
      return dateStr;
    }
  };

  if (!hydrated || !customerHydrated || !notificationHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <Bell className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Please Sign In</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          You need to be logged in to view your notifications.
        </p>
        <Button asChild size="lg" className="gap-2">
          <a href="/shop/account/login?callbackUrl=/shop/account/notifications">
            Sign In
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold flex items-center gap-2">
            <Bell className="w-6 h-6" />
            Notifications
          </h1>
          <p className="text-muted-foreground mt-1">Stay updated with your orders, deliveries, and account activity</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllAsRead} className="gap-1">
              <CheckCircle className="w-4 h-4" />
              Mark All Read ({unreadCount})
            </Button>
          )}
          <SimulatedBadge feature="Notifications" inline size="sm" />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="list">
            <Bell className="w-4 h-4 mr-2" />
            Notifications
            {unreadCount > 0 && <Badge variant="destructive" className="ml-2">{unreadCount}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Settings className="w-4 h-4 mr-2" />
            Preferences
          </TabsTrigger>
        </TabsList>

        {/* Notifications List Tab */}
        <TabsContent value="list" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="relative flex-1 max-w-md">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search notifications..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          <cat.icon className="w-4 h-4 mr-2" />
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="All Priorities" />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterRead} onValueChange={setFilterRead}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="Read Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="unread">Unread</SelectItem>
                      <SelectItem value="read">Read</SelectItem>
                    </SelectContent>
                  </Select>
                  {(filterCategory !== "all" || filterPriority !== "all" || filterRead !== "all" || searchQuery) && (
                    <Button variant="ghost" size="icon" onClick={() => {
                      setFilterCategory("all");
                      setFilterPriority("all");
                      setFilterRead("all");
                      setSearchQuery("");
                    }} aria-label="Clear filters">
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification List */}
          {filteredNotifications.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-6">
                  <BellOff className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium mb-2">No Notifications</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  {searchQuery || filterCategory !== "all" || filterPriority !== "all" || filterRead !== "all"
                    ? "No notifications match your current filters. Try adjusting your search or filters."
                    : "You're all caught up! New notifications will appear here."}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((notification) => {
                const CategoryIcon = getCategoryIcon(notification.category);
                const isExpanded = expandedIds.has(notification.id);
                const isUnread = !notification.isRead;

                return (
                  <Card
                    key={notification.id}
                    className={cn(
                      "transition-all",
                      isUnread && "border-primary/50 bg-primary/5 shadow-sm",
                      isExpanded && "shadow-md"
                    )}
                  >
                    <CardContent className="pt-4">
                      <div className="flex flex-col sm:flex-row gap-4">
                        {/* Left: Category Icon & Priority */}
                        <div className="flex flex-col items-center sm:items-start gap-2 flex-shrink-0">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center",
                            isUnread ? "bg-primary/10" : "bg-muted/50"
                          )}>
                            <CategoryIcon className={cn("w-5 h-5", isUnread ? "text-primary" : "text-muted-foreground")} />
                          </div>
                          <Badge className={cn("text-xs capitalize whitespace-nowrap", getPriorityColor(notification.priority))}>
                            {notification.priority}
                          </Badge>
                        </div>

                        {/* Center: Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className={cn("font-medium", isUnread ? "text-foreground" : "text-muted-foreground")}>
                                  {notification.title}
                                </h4>
                                {isUnread && (
                                  <span className="w-2 h-2 rounded-full bg-primary" />
                                )}
                              </div>
                              <p className={cn("text-sm mt-1", isUnread ? "text-foreground" : "text-muted-foreground")}>
                                {notification.message}
                              </p>
                              {notification.relatedEntityType && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  {notification.relatedEntityType}: {notification.relatedEntityId}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
                              <span>{formatDate(notification.createdAt)}</span>
                            </div>
                          </div>

                          {/* Expandable content */}
                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t space-y-2 text-sm">
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <CategoryIcon className="w-4 h-4" />
                                <span>Category: {notification.category}</span>
                              </div>
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <AlertCircle className="w-4 h-4" />
                                <span>Priority: {notification.priority}</span>
                              </div>
                              {notification.actionUrl && (
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="gap-1">
                                    <ChevronDown className="w-3 h-3" />
                                    Action: {notification.actionLabel || "View"}
                                  </Badge>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Actions */}
                          <div className="mt-3 flex items-center gap-2">
                            {!notification.isRead && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleMarkAsRead(notification.id)}
                                className="gap-1 text-xs"
                              >
                                <CheckCircle className="w-3 h-3" />
                                Mark Read
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleExpand(notification.id)}
                              className="gap-1 text-xs"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="w-3 h-3" />
                                  Less
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3 h-3" />
                                  More
                                </>
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(notification.id)}
                              className="text-destructive hover:text-destructive ml-auto"
                              aria-label="Delete notification"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Action Button */}
                      {notification.actionUrl && (
                        <div className="mt-4 pt-4 border-t">
                          <Button variant="outline" size="sm" asChild className="w-full sm:w-auto gap-2">
                            <a href={notification.actionUrl}>
                              <ChevronDown className="w-4 h-4" />
                              {notification.actionLabel || "View Details"}
                            </a>
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Load More / Pagination placeholder */}
          {filteredNotifications.length > 20 && (
            <div className="text-center">
              <Button variant="outline" onClick={() => toast({ title: "Load More", description: "Pagination would load more notifications (simulated)" })}>
                Load More Notifications
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notification Preferences</CardTitle>
              <CardDescription>Customize how and when you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Channels */}
              <div className="space-y-4">
                <h4 className="font-medium">Delivery Channels</h4>
                <div className="space-y-3">
                  {Object.entries(preferences.channels).map(([channel, enabled]) => (
                    <label key={channel} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg cursor-pointer">
                      <div className="flex items-center gap-3">
                        {channel === "inApp" && <Bell className="w-5 h-5 text-muted-foreground" />}
                        {channel === "email" && <Mail className="w-5 h-5 text-muted-foreground" />}
                        {channel === "sms" && <Shield className="w-5 h-5 text-muted-foreground" />}
                        {channel === "push" && <Bell className="w-5 h-5 text-muted-foreground" />}
                        <div>
                          <p className="font-medium capitalize">{channel === "inApp" ? "In-App" : channel}</p>
                          <p className="text-sm text-muted-foreground">
                            {channel === "inApp" ? "Notifications within the app" :
                             channel === "email" ? "Email notifications (simulated)" :
                             channel === "sms" ? "SMS notifications (simulated)" :
                             "Browser push notifications (simulated)"}
                          </p>
                        </div>
                      </div>
                      <Checkbox
                        checked={enabled}
                        onCheckedChange={(c: boolean) => handleChannelChange(channel as keyof typeof preferences.channels, c)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Categories */}
              <div className="space-y-4">
                <h4 className="font-medium">Notification Categories</h4>
                <div className="space-y-3">
                  {Object.entries(preferences.categories).map(([category, enabled]) => {
                    const catInfo = CATEGORIES.find((c) => c.value === category);
                    return (
                      <label key={category} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg cursor-pointer">
                        <div className="flex items-center gap-3">
                          {catInfo?.icon && <catInfo.icon className="w-5 h-5 text-muted-foreground" />}
                          <div>
                            <p className="font-medium capitalize">{category}</p>
                            <p className="text-sm text-muted-foreground">
                              {category === "orders" ? "Order status updates, confirmations, changes" :
                               category === "deliveries" ? "Delivery assignments, status, completion" :
                               category === "payments" ? "Payment received, failed, refunds" :
                               category === "promotions" ? "Special offers, sales, new products" :
                               category === "system" ? "System updates, maintenance, backups" :
                               "Other notifications"}
                            </p>
                          </div>
                        </div>
                        <Checkbox
                          checked={enabled}
                          onCheckedChange={(c: boolean) => handlePreferenceChange(category as keyof typeof preferences.categories, c)}
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              <Separator />

              {/* Priorities */}
              <div className="space-y-4">
                <h4 className="font-medium">Priority Levels</h4>
                <p className="text-sm text-muted-foreground">Choose which priority levels you want to receive</p>
                <div className="space-y-3">
                  {Object.entries(preferences.priorities).map(([priority, enabled]) => (
                    <label key={priority} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg cursor-pointer">
                      <div className="flex items-center gap-3">
                        <Badge className={cn("text-xs", getPriorityColor(priority))}>{priority}</Badge>
                        <p className="text-sm text-muted-foreground">
                          {priority === "urgent" ? "Critical issues requiring immediate attention" :
                           priority === "high" ? "Important updates that need action soon" :
                           priority === "normal" ? "Standard notifications for regular updates" :
                           "Low priority informational notifications"}
                        </p>
                      </div>
                      <Checkbox
                        checked={enabled}
                        onCheckedChange={(c: boolean) => handlePriorityChange(priority as keyof typeof preferences.priorities, c)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Quiet Hours */}
              <div className="space-y-4">
                <h4 className="font-medium">Quiet Hours</h4>
                <p className="text-sm text-muted-foreground">Notifications will be silenced during these hours (simulated)</p>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <Label htmlFor="quiet-start">Start Time</Label>
                    <Input
                      id="quiet-start"
                      type="time"
                      defaultValue={preferences.quietHours?.start}
                      disabled
                    />
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="quiet-end">End Time</Label>
                    <Input
                      id="quiet-end"
                      type="time"
                      defaultValue={preferences.quietHours?.end}
                      disabled
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <p className="font-medium mb-1">Simulated Notifications</p>
                  <p>All notification features in this prototype are simulated. No actual emails, SMS, or push notifications will be sent. The in-app notifications you see are stored locally in your browser.</p>
                  <p className="mt-2">In a production environment, these would integrate with real notification services (email providers, SMS gateways, push notification services).</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}