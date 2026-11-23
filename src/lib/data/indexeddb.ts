"use client";

import { openDB, DBSchema, IDBPDatabase } from "idb";
import { OfflinePOSQueueItem } from "@/types/entities";

interface POSOfflineDB extends DBSchema {
  "offline-queue": {
    key: string;
    value: OfflinePOSQueueItem;
    indexes: {
      queuedAt: string;
      status: string;
      idempotencyKey: string;
    };
  };
  "delivery-photos": {
    key: string;
    value: DeliveryPhoto;
    indexes: {
      deliveryId: string;
      stopId: string;
      capturedAt: string;
    };
  };
}

export interface DeliveryPhoto {
  id: string;
  deliveryId: string;
  stopId: string;
  blob: Blob;
  capturedAt: string;
  capturedBy: string;
  latitude?: number;
  longitude?: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

let dbInstance: IDBPDatabase<POSOfflineDB> | null = null;

export async function getPOSOfflineDB(): Promise<IDBPDatabase<POSOfflineDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<POSOfflineDB>("rcs-pos-offline", 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const store = db.createObjectStore("offline-queue", { keyPath: "id" });
        store.createIndex("queuedAt", "queuedAt");
        store.createIndex("status", "status");
        store.createIndex("idempotencyKey", "idempotencyKey", { unique: true });
      }
      if (oldVersion < 2) {
        const photoStore = db.createObjectStore("delivery-photos", { keyPath: "id" });
        photoStore.createIndex("deliveryId", "deliveryId");
        photoStore.createIndex("stopId", "stopId");
        photoStore.createIndex("capturedAt", "capturedAt");
      }
    },
  });

  return dbInstance;
}

export async function queueOfflineOrder(order: OfflinePOSQueueItem): Promise<void> {
  const db = await getPOSOfflineDB();
  await db.put("offline-queue", order);
}

export async function getOfflineQueue(): Promise<OfflinePOSQueueItem[]> {
  const db = await getPOSOfflineDB();
  const items = await db.getAllFromIndex("offline-queue", "queuedAt");
  return items.sort((a, b) => new Date(a.queuedAt).getTime() - new Date(b.queuedAt).getTime());
}

export async function getOfflineQueueByStatus(status: OfflinePOSQueueItem["status"]): Promise<OfflinePOSQueueItem[]> {
  const db = await getPOSOfflineDB();
  return db.getAllFromIndex("offline-queue", "status", status);
}

export async function updateOfflineOrder(id: string, updates: Partial<OfflinePOSQueueItem>): Promise<void> {
  const db = await getPOSOfflineDB();
  const existing = await db.get("offline-queue", id);
  if (existing) {
    await db.put("offline-queue", { ...existing, ...updates });
  }
}

export async function removeOfflineOrder(id: string): Promise<void> {
  const db = await getPOSOfflineDB();
  await db.delete("offline-queue", id);
}

export async function clearSyncedOrders(): Promise<number> {
  const db = await getPOSOfflineDB();
  const syncedItems = await db.getAllFromIndex("offline-queue", "status", "synced");
  let count = 0;
  for (const item of syncedItems) {
    await db.delete("offline-queue", item.id);
    count++;
  }
  return count;
}

export async function getOfflineOrderByIdempotencyKey(idempotencyKey: string): Promise<OfflinePOSQueueItem | undefined> {
  const db = await getPOSOfflineDB();
  return db.getFromIndex("offline-queue", "idempotencyKey", idempotencyKey);
}

export async function getOfflineQueueStats(): Promise<{
  total: number;
  pending: number;
  syncing: number;
  synced: number;
  conflict: number;
  failed: number;
}> {
  const db = await getPOSOfflineDB();
  const all = await db.getAll("offline-queue");

  return {
    total: all.length,
    pending: all.filter((i) => i.status === "pending").length,
    syncing: all.filter((i) => i.status === "syncing").length,
    synced: all.filter((i) => i.status === "synced").length,
    conflict: all.filter((i) => i.status === "conflict").length,
    failed: all.filter((i) => i.status === "failed").length,
  };
}

// ============================================
// Delivery Photo Storage (IndexedDB)
// ============================================

export async function saveDeliveryPhoto(photo: DeliveryPhoto): Promise<void> {
  const db = await getPOSOfflineDB();
  await db.put("delivery-photos", photo);
}

export async function getDeliveryPhotos(deliveryId: string): Promise<DeliveryPhoto[]> {
  const db = await getPOSOfflineDB();
  return db.getAllFromIndex("delivery-photos", "deliveryId", deliveryId);
}

export async function getDeliveryStopPhoto(deliveryId: string, stopId: string): Promise<DeliveryPhoto | undefined> {
  const db = await getPOSOfflineDB();
  const photos = await db.getAllFromIndex("delivery-photos", "deliveryId", deliveryId);
  return photos.find((p) => p.stopId === stopId);
}

export async function getDeliveryPhotoById(id: string): Promise<DeliveryPhoto | undefined> {
  const db = await getPOSOfflineDB();
  return db.get("delivery-photos", id);
}

export async function deleteDeliveryPhoto(id: string): Promise<void> {
  const db = await getPOSOfflineDB();
  await db.delete("delivery-photos", id);
}

export async function createDeliveryPhotoObjectURL(photo: DeliveryPhoto): Promise<string> {
  return URL.createObjectURL(photo.blob);
}

export async function revokeDeliveryPhotoObjectURL(url: string): Promise<void> {
  URL.revokeObjectURL(url);
}