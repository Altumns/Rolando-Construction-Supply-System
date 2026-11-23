"use client";

import dynamic from "next/dynamic";
import { DeliveryStop } from "@/types/entities";
import { cn } from "@/lib/utils";

// Dynamically import MiniTrackingMap with SSR disabled
const MiniTrackingMap = dynamic(() => import("./TrackingMap").then((mod) => mod.MiniTrackingMap), {
  ssr: false,
  loading: () => (
    <div className={cn("w-full rounded-lg border border-border bg-muted/30 flex items-center justify-center", "h-40")}>
      <div className="text-center text-muted-foreground">
        <div className="w-8 h-8 opacity-50 mx-auto mb-1" />
        <p className="text-xs">Loading map...</p>
      </div>
    </div>
  ),
});

interface MiniTrackingMapClientProps {
  stops: DeliveryStop[];
  className?: string;
  height?: string;
}

export function MiniTrackingMapClient({
  stops,
  className,
  height = "h-40",
}: MiniTrackingMapClientProps) {
  return <MiniTrackingMap stops={stops} className={cn(className, "w-full")} height={height} />;
}