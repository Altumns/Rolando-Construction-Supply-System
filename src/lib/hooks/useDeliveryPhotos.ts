"use client";

import { useState, useCallback } from "react";
import { DeliveryPhoto } from "@/lib/data/indexeddb";
import {
  saveDeliveryPhoto,
  getDeliveryPhotos,
  getDeliveryStopPhoto,
  deleteDeliveryPhoto,
  createDeliveryPhotoObjectURL,
  revokeDeliveryPhotoObjectURL,
} from "@/lib/data/indexeddb";
import { generateId } from "@/lib/utils";

interface UseDeliveryPhotosReturn {
  // State
  photos: DeliveryPhoto[];
  isLoading: boolean;
  error: string | null;
  previewUrl: string | null;
  previewPhoto: DeliveryPhoto | null;

  // Actions
  loadPhotos: (deliveryId: string) => Promise<void>;
  uploadPhoto: (
    deliveryId: string,
    stopId: string,
    file: File,
    capturedBy: string,
    latitude?: number,
    longitude?: number
  ) => Promise<DeliveryPhoto>;
  removePhoto: (photoId: string) => Promise<void>;
  getPhotoForStop: (deliveryId: string, stopId: string) => Promise<DeliveryPhoto | undefined>;
  openPreview: (photo: DeliveryPhoto) => Promise<void>;
  closePreview: () => void;
  hasPhotoForStop: (stopId: string) => boolean;
}

export function useDeliveryPhotos(_deliveryId?: string): UseDeliveryPhotosReturn {
  const [photos, setPhotos] = useState<DeliveryPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<DeliveryPhoto | null>(null);

  const loadPhotos = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const loadedPhotos = await getDeliveryPhotos(id);
      setPhotos(loadedPhotos);
    } catch (err) {
      setError("Failed to load photos");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const uploadPhoto = useCallback(
    async (
      deliveryId: string,
      stopId: string,
      file: File,
      capturedBy: string,
      latitude?: number,
      longitude?: number
    ): Promise<DeliveryPhoto> => {
      setError(null);
      try {
        const photo: DeliveryPhoto = {
          id: generateId("photo"),
          deliveryId,
          stopId,
          blob: file,
          capturedAt: new Date().toISOString(),
          capturedBy,
          latitude,
          longitude,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
        };

        await saveDeliveryPhoto(photo);
        setPhotos((prev) => [...prev, photo]);
        return photo;
      } catch (err) {
        setError("Failed to upload photo");
        console.error(err);
        throw err;
      }
    },
    []
  );

  const removePhoto = useCallback(async (photoId: string) => {
    setError(null);
    try {
      await deleteDeliveryPhoto(photoId);
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    } catch (err) {
      setError("Failed to delete photo");
      console.error(err);
      throw err;
    }
  }, []);

  const getPhotoForStop = useCallback(
    async (deliveryId: string, stopId: string): Promise<DeliveryPhoto | undefined> => {
      return getDeliveryStopPhoto(deliveryId, stopId);
    },
    []
  );

  const openPreview = useCallback(async (photo: DeliveryPhoto) => {
    try {
      const url = await createDeliveryPhotoObjectURL(photo);
      setPreviewUrl(url);
      setPreviewPhoto(photo);
    } catch (err) {
      setError("Failed to open preview");
      console.error(err);
    }
  }, []);

  const closePreview = useCallback(() => {
    if (previewUrl) {
      revokeDeliveryPhotoObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPreviewPhoto(null);
  }, [previewUrl]);

  const hasPhotoForStop = useCallback(
    (stopId: string) => {
      return photos.some((p) => p.stopId === stopId);
    },
    [photos]
  );

  // Load photos when deliveryId changes
  // Note: We don't auto-load because we want to control when to load
  // The component should call loadPhotos when needed

  return {
    photos,
    isLoading,
    error,
    previewUrl,
    previewPhoto,
    loadPhotos,
    uploadPhoto,
    removePhoto,
    getPhotoForStop,
    openPreview,
    closePreview,
    hasPhotoForStop,
  };
}