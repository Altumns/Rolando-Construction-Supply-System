"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  Notification,
  NotificationCategory,
  NotificationPriority,
  NotificationPreferences,
  UserRole,
} from "@/types/entities";
import { generateId } from "@/lib/utils";

interface NotificationState {
  notifications: Notification[];
  preferences: Record<string, NotificationPreferences>; // keyed by userId

  // Actions
  addNotification: (notification: Omit<Notification, "id" | "createdAt" | "updatedAt">) => Notification;
  getNotifications: (filters?: {
    userId?: string;
    category?: NotificationCategory;
    priority?: NotificationPriority;
    isRead?: boolean;
    roleFilter?: UserRole[];
    startDate?: string;
    endDate?: string;
  }) => Notification[];
  markAsRead: (id: string, userId: string) => boolean;
  markAllAsRead: (userId: string) => number;
  deleteNotification: (id: string) => boolean;
  getUnreadCount: (userId: string) => number;
  getPreferences: (userId: string) => NotificationPreferences;
  updatePreferences: (userId: string, prefs: Partial<NotificationPreferences>) => NotificationPreferences;

  // Auto-notification triggers (called from other stores)
  notifyLowStock: (productId: string, productName: string, sku: string, currentStock: number, threshold: number) => void;
  notifyNewOrder: (orderId: string, orderNumber: string, customerName: string, amount: number) => void;
  notifyOrderStatusChange: (orderId: string, orderNumber: string, oldStatus: string, newStatus: string, customerName: string) => void;
  notifyDeliveryAssigned: (deliveryId: string, deliveryNumber: string, driverName: string) => void;
  notifyDeliveryStatusChange: (deliveryId: string, deliveryNumber: string, stopName: string, status: string) => void;
  notifyExpenseSubmitted: (expenseId: string, expenseName: string, amount: number, submittedBy: string) => void;
  notifyExpenseApproved: (expenseId: string, expenseName: string, amount: number) => void;
  notifyPaymentReceived: (paymentId: string, amount: number, method: string, reference: string) => void;
  notifyBackupComplete: (backupId: string, fileName: string, size: number) => void;
  notifyBackupFailed: (backupId: string, error: string) => void;

  hydrated: boolean;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  userId: "",
  categories: {
    orders: true,
    inventory: true,
    deliveries: true,
    payments: true,
    expenses: true,
    accounts: true,
    system: true,
  },
  priorities: {
    low: true,
    normal: true,
    high: true,
    urgent: true,
  },
  channels: {
    inApp: true,
    email: false, // Simulated
    sms: false, // Simulated
    push: false, // Simulated
  },
  quietHours: { start: "22:00", end: "07:00" },
};

const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: "notif-1",
    userId: "user-owner-1",
    title: "Low Stock Alert",
    message: "Portland Cement 40kg is below threshold (5 remaining, threshold 10)",
    category: "inventory",
    priority: "high",
    isRead: false,
    actionUrl: "/owner/inventory",
    actionLabel: "View Inventory",
    relatedEntityType: "product",
    relatedEntityId: "prod-1",
    createdAt: "2024-12-14T08:00:00Z",
    updatedAt: "2024-12-14T08:00:00Z",
  },
  {
    id: "notif-2",
    userId: "user-owner-1",
    title: "New Online Order",
    message: "Order ORD-2024-046 from Construction Co. for ₱15,500",
    category: "orders",
    priority: "normal",
    isRead: false,
    actionUrl: "/owner/online-orders",
    actionLabel: "Review Order",
    relatedEntityType: "online-order",
    relatedEntityId: "ORD-2024-046",
    createdAt: "2024-12-14T10:30:00Z",
    updatedAt: "2024-12-14T10:30:00Z",
  },
  {
    id: "notif-3",
    userId: "user-owner-1",
    title: "Delivery Completed",
    message: "Delivery DEL-2024-014 to Juan Dela Cruz completed",
    category: "deliveries",
    priority: "normal",
    isRead: true,
    readAt: "2024-12-14T12:00:00Z",
    actionUrl: "/owner/deliveries",
    actionLabel: "View Deliveries",
    relatedEntityType: "delivery",
    relatedEntityId: "DEL-2024-014",
    createdAt: "2024-12-14T11:30:00Z",
    updatedAt: "2024-12-14T11:30:00Z",
  },
  {
    id: "notif-4",
    userId: "user-assistant-1",
    title: "Expense Approved",
    message: "Your expense 'Fuel for Delivery Trucks' (₱8,500) has been approved",
    category: "expenses",
    priority: "normal",
    isRead: false,
    actionUrl: "/assistant/expenses",
    actionLabel: "View Expenses",
    relatedEntityType: "expense",
    relatedEntityId: "exp-2",
    createdAt: "2024-12-10T10:05:00Z",
    updatedAt: "2024-12-10T10:05:00Z",
  },
  {
    id: "notif-5",
    userId: "user-driver-1",
    title: "New Delivery Assigned",
    message: "You have been assigned to delivery DEL-2024-015",
    category: "deliveries",
    priority: "high",
    isRead: false,
    actionUrl: "/driver/deliveries/DEL-2024-015",
    actionLabel: "View Delivery",
    relatedEntityType: "delivery",
    relatedEntityId: "DEL-2024-015",
    createdAt: "2024-12-14T09:00:00Z",
    updatedAt: "2024-12-14T09:00:00Z",
  },
];

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: INITIAL_NOTIFICATIONS,
      preferences: {
        "user-owner-1": { ...DEFAULT_PREFERENCES, userId: "user-owner-1" },
        "user-assistant-1": { ...DEFAULT_PREFERENCES, userId: "user-assistant-1" },
        "user-driver-1": { ...DEFAULT_PREFERENCES, userId: "user-driver-1" },
        "user-driver-2": { ...DEFAULT_PREFERENCES, userId: "user-driver-2" },
      },
      hydrated: false,

      addNotification: (data) => {
        const notification: Notification = {
          ...data,
          id: generateId("notif"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ notifications: [notification, ...state.notifications] }));
        return notification;
      },

      getNotifications: (filters) => {
        let notifications = get().notifications;
        if (filters?.userId) notifications = notifications.filter((n) => n.userId === filters.userId);
        if (filters?.category) notifications = notifications.filter((n) => n.category === filters.category);
        if (filters?.priority) notifications = notifications.filter((n) => n.priority === filters.priority);
        if (filters?.isRead !== undefined) notifications = notifications.filter((n) => n.isRead === filters.isRead);
        if (filters?.roleFilter) {
          // Filter by role would require user lookup - simplified for prototype
        }
        if (filters?.startDate) notifications = notifications.filter((n) => n.createdAt >= filters.startDate!);
        if (filters?.endDate) notifications = notifications.filter((n) => n.createdAt <= filters.endDate!);
        return notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      markAsRead: (id, userId) => {
        const notification = get().notifications.find((n) => n.id === id && n.userId === userId);
        if (!notification || notification.isRead) return false;
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : n
          ),
        }));
        return true;
      },

      markAllAsRead: (userId) => {
        let count = 0;
        set((state) => ({
          notifications: state.notifications.map((n) => {
            if (n.userId === userId && !n.isRead) {
              count++;
              return { ...n, isRead: true, readAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
            }
            return n;
          }),
        }));
        return count;
      },

      deleteNotification: (id) => {
        const notification = get().notifications.find((n) => n.id === id);
        if (!notification) return false;
        set((state) => ({ notifications: state.notifications.filter((n) => n.id !== id) }));
        return true;
      },

      getUnreadCount: (userId) => {
        return get().notifications.filter((n) => n.userId === userId && !n.isRead).length;
      },

      getPreferences: (userId) => {
        return get().preferences[userId] || { ...DEFAULT_PREFERENCES, userId };
      },

      updatePreferences: (userId, prefs) => {
        const current = get().preferences[userId] || { ...DEFAULT_PREFERENCES, userId };
        const updated = { ...current, ...prefs };
        set((state) => ({ preferences: { ...state.preferences, [userId]: updated } }));
        return updated;
      },

      // Auto-notification triggers
      notifyLowStock: (productId, productName, sku, currentStock, threshold) => {
        const severity = currentStock <= 0 ? "urgent" : currentStock <= threshold / 2 ? "high" : "normal";
        const owners = ["user-owner-1"]; // In real app, query users with owner role
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["inventory"] && prefs.priorities[severity]) {
            get().addNotification({
              userId: ownerId,
              title: severity === "urgent" ? "CRITICAL: Out of Stock" : "Low Stock Alert",
              message: `${productName} (${sku}) is ${currentStock <= 0 ? "out of stock" : "below threshold"} (${currentStock} remaining, threshold ${threshold})`,
              category: "inventory",
              priority: severity,
              isRead: false,
              actionUrl: "/owner/inventory",
              actionLabel: "View Inventory",
              relatedEntityType: "product",
              relatedEntityId: productId,
            });
          }
        });
      },

      notifyNewOrder: (orderId, orderNumber, customerName, amount) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["orders"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: ownerId,
              title: "New Online Order",
              message: `Order ${orderNumber} from ${customerName} for ₱${amount.toLocaleString()}`,
              category: "orders",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/online-orders",
              actionLabel: "Review Order",
              relatedEntityType: "online-order",
              relatedEntityId: orderId,
            });
          }
        });
      },

      notifyOrderStatusChange: (orderId, orderNumber, oldStatus, newStatus, customerName) => {
        const owners = ["user-owner-1"];
        const assistants = ["user-assistant-1"];
        const allUsers = [...owners, ...assistants];

        allUsers.forEach((userId) => {
          const prefs = get().getPreferences(userId);
          if (prefs.categories["orders"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId,
              title: "Order Status Updated",
              message: `Order ${orderNumber} for ${customerName}: ${oldStatus} → ${newStatus}`,
              category: "orders",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/online-orders",
              actionLabel: "View Order",
              relatedEntityType: "online-order",
              relatedEntityId: orderId,
            });
          }
        });
      },

      notifyDeliveryAssigned: (deliveryId, deliveryNumber, driverName) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["deliveries"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: ownerId,
              title: "Delivery Assigned",
              message: `Delivery ${deliveryNumber} assigned to ${driverName}`,
              category: "deliveries",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/deliveries",
              actionLabel: "View Deliveries",
              relatedEntityType: "delivery",
              relatedEntityId: deliveryId,
            });
          }
        });

        // Notify driver (would need driver lookup in real app)
        const drivers = ["user-driver-1", "user-driver-2"];
        drivers.forEach((driverId) => {
          const prefs = get().getPreferences(driverId);
          if (prefs.categories["deliveries"] && prefs.priorities["high"]) {
            get().addNotification({
              userId: driverId,
              title: "New Delivery Assigned",
              message: `You have been assigned to delivery ${deliveryNumber}`,
              category: "deliveries",
              priority: "high",
              isRead: false,
              actionUrl: `/driver/deliveries/${deliveryId}`,
              actionLabel: "View Delivery",
              relatedEntityType: "delivery",
              relatedEntityId: deliveryId,
            });
          }
        });
      },

      notifyDeliveryStatusChange: (deliveryId, deliveryNumber, stopName, status) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["deliveries"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: ownerId,
              title: "Delivery Status Update",
              message: `Delivery ${deliveryNumber} - ${stopName}: ${status}`,
              category: "deliveries",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/deliveries",
              actionLabel: "View Deliveries",
              relatedEntityType: "delivery",
              relatedEntityId: deliveryId,
            });
          }
        });
      },

      notifyExpenseSubmitted: (expenseId, expenseName, amount, submittedBy) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["expenses"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: ownerId,
              title: "Expense Submitted for Approval",
              message: `${submittedBy} submitted "${expenseName}" for ₱${amount.toLocaleString()}`,
              category: "expenses",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/expenses",
              actionLabel: "Review Expense",
              relatedEntityType: "expense",
              relatedEntityId: expenseId,
            });
          }
        });
      },

      notifyExpenseApproved: (expenseId, expenseName, amount) => {
        const assistants = ["user-assistant-1"];
        assistants.forEach((assistantId) => {
          const prefs = get().getPreferences(assistantId);
          if (prefs.categories["expenses"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: assistantId,
              title: "Expense Approved",
              message: `Your expense "${expenseName}" (₱${amount.toLocaleString()}) has been approved`,
              category: "expenses",
              priority: "normal",
              isRead: false,
              actionUrl: "/assistant/expenses",
              actionLabel: "View Expenses",
              relatedEntityType: "expense",
              relatedEntityId: expenseId,
            });
          }
        });
      },

      notifyPaymentReceived: (paymentId, amount, method, reference) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["payments"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: ownerId,
              title: "Payment Received",
              message: `Payment of ₱${amount.toLocaleString()} received via ${method} (${reference})`,
              category: "payments",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/reports",
              actionLabel: "View Reports",
              relatedEntityType: "payment",
              relatedEntityId: paymentId,
            });
          }
        });
      },

      notifyBackupComplete: (backupId, fileName, size) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["system"] && prefs.priorities["normal"]) {
            get().addNotification({
              userId: ownerId,
              title: "Backup Completed",
              message: `Backup ${fileName} (${(size / 1024).toFixed(1)} KB) completed successfully`,
              category: "system",
              priority: "normal",
              isRead: false,
              actionUrl: "/owner/backups",
              actionLabel: "View Backups",
              relatedEntityType: "backup",
              relatedEntityId: backupId,
            });
          }
        });
      },

      notifyBackupFailed: (backupId, error) => {
        const owners = ["user-owner-1"];
        owners.forEach((ownerId) => {
          const prefs = get().getPreferences(ownerId);
          if (prefs.categories["system"] && prefs.priorities["urgent"]) {
            get().addNotification({
              userId: ownerId,
              title: "Backup Failed",
              message: `Backup failed: ${error}`,
              category: "system",
              priority: "urgent",
              isRead: false,
              actionUrl: "/owner/backups",
              actionLabel: "View Backups",
              relatedEntityType: "backup",
              relatedEntityId: backupId,
            });
          }
        });
      },
    }),
    {
      name: "rcs-notification-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        notifications: state.notifications,
        preferences: state.preferences,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    }
  )
);

// Selectors
export const useNotifications = (filters?: {
  userId?: string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
  isRead?: boolean;
  roleFilter?: UserRole[];
  startDate?: string;
  endDate?: string;
}) => useNotificationStore(useShallow((state) => state.getNotifications(filters)));

export const useNotification = (id: string) =>
  useNotificationStore(useShallow((state) => state.notifications.find((n) => n.id === id)));

export const useUnreadCount = (userId: string) =>
  useNotificationStore(useShallow((state) => state.getUnreadCount(userId)));

export const useNotificationPreferences = (userId: string) =>
  useNotificationStore(useShallow((state) => state.getPreferences(userId)));

export const useNotificationStoreHydrated = () =>
  useNotificationStore(useShallow((state) => state.hydrated));