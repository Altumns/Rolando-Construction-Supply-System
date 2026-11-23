"use client";

import { useParams } from "next/navigation";
import { DriverDeliveryDetail } from "@/components/driver/deliveries/DriverDeliveryDetail";

export default function DriverDeliveryDetailPage() {
  const params = useParams();
  const deliveryId = params.id as string;

  return <DriverDeliveryDetail deliveryId={deliveryId} />;
}