"use client";

import { useAuthStore } from "@/lib/store/useAuthStore";
import { DriverDeliveryList } from "@/components/driver/deliveries/DriverDeliveryList";

export default function DriverDeliveriesList() {
  const { currentUser } = useAuthStore();
  const driverId = currentUser?.id;

  return <DriverDeliveryList driverId={driverId} />;
}