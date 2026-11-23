"use client";

import * as React from "react";
import { Wifi, WifiOff, RefreshCw, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

export function OfflineIndicator({ className, showDetails = true }: { className?: string; showDetails?: boolean }) {
  const { isOnline, syncStatus, lastSyncAt, offlineQueue, syncOfflineQueue } = usePOSStore();

  const [showTooltip, setShowTooltip] = React.useState(false);

  const pendingCount = offlineQueue.filter((item) => item.status === "pending" || item.status === "syncing").length;
  const conflictCount = offlineQueue.filter((item) => item.status === "conflict").length;
  const failedCount = offlineQueue.filter((item) => item.status === "failed").length;
  const syncedCount = offlineQueue.filter((item) => item.status === "synced").length;

  const getStatusConfig = () => {
    if (!isOnline) {
      return {
        label: "Offline",
        icon: <WifiOff className="h-3 w-3" />,
        variant: "destructive" as const,
        description: "No internet connection. Sales will be queued for sync.",
      };
    }

    switch (syncStatus) {
      case "syncing":
        return {
          label: "Syncing...",
          icon: <Loader2 className="h-3 w-3 animate-spin" />,
          variant: "default" as const,
          description: "Synchronizing offline queue with server...",
        };
      case "conflict":
        return {
          label: "Conflicts",
          icon: <AlertTriangle className="h-3 w-3" />,
          variant: "destructive" as const,
          description: `${conflictCount} order(s) have inventory conflicts requiring resolution.`,
        };
      case "error":
        return {
          label: "Sync Error",
          icon: <AlertTriangle className="h-3 w-3" />,
          variant: "destructive" as const,
          description: `${failedCount} order(s) failed to sync. Check connection and retry.`,
        };
      case "synced":
        return {
          label: "Synced",
          icon: <CheckCircle className="h-3 w-3" />,
          variant: "default" as const,
          description: `All orders synced. Last sync: ${lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString() : "never"}`,
        };
      default:
        return {
          label: "Online",
          icon: <Wifi className="h-3 w-3" />,
          variant: "default" as const,
          description: "Connected to server. Ready to process sales.",
        };
    }
  };

  const config = getStatusConfig();

  const handleManualSync = async () => {
    if (!isOnline) return;
    await syncOfflineQueue();
  };

  return (
    <TooltipProvider>
      <Tooltip open={showTooltip} onOpenChange={setShowTooltip}>
        <TooltipTrigger asChild>
          <div
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors cursor-pointer",
              "hover:bg-accent",
              className
            )}
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            role="status"
            aria-live="polite"
          >
            <span className={cn("flex items-center gap-1.5", config.variant === "destructive" && "text-destructive")}>
              {config.icon}
              <span className="text-sm font-medium">{config.label}</span>
            </span>

            {showDetails && (pendingCount > 0 || conflictCount > 0 || failedCount > 0) && (
              <Badge variant="secondary" className="text-xs h-5 px-2">
                {pendingCount + conflictCount + failedCount} pending
              </Badge>
            )}
          </div>
        </TooltipTrigger>

        <TooltipContent side="bottom" align="start" className="w-72 p-0">
          <div className="p-3 space-y-3">
            {/* Connection Status */}
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
              <div className={cn("p-1.5 rounded-full", config.variant === "destructive" ? "bg-destructive/10" : "bg-green-500/10")}>
                {config.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{config.label}</p>
                <p className="text-xs text-muted-foreground truncate">{config.description}</p>
              </div>
            </div>

            {/* Queue Stats */}
            {showDetails && offlineQueue.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Offline Queue</p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 bg-muted/50 rounded">
                    <p className="text-lg font-semibold text-amber-600">{pendingCount}</p>
                    <p className="text-xs text-muted-foreground">Pending</p>
                  </div>
                  <div className="p-2 bg-muted/50 rounded">
                    <p className="text-lg font-semibold text-destructive">{conflictCount}</p>
                    <p className="text-xs text-muted-foreground">Conflicts</p>
                  </div>
                  <div className="p-2 bg-muted/50 rounded">
                    <p className="text-lg font-semibold text-green-600">{syncedCount}</p>
                    <p className="text-xs text-muted-foreground">Synced</p>
                  </div>
                  <div className="p-2 bg-muted/50 rounded">
                    <p className="text-lg font-semibold text-gray-500">{failedCount}</p>
                    <p className="text-xs text-muted-foreground">Failed</p>
                  </div>
                </div>
              </div>
            )}

            {/* Last Sync */}
            {lastSyncAt && (
              <div className="pt-2 border-t text-xs text-muted-foreground">
                Last sync: {new Date(lastSyncAt).toLocaleString()}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleManualSync}
                disabled={!isOnline || syncStatus === "syncing"}
              >
                {syncStatus === "syncing" ? (
                  <>
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Sync Now
                  </>
                )}
              </Button>
            </div>

            {/* Simulated Badge */}
            <SimulatedBadge feature="Offline Sync" inline={true} size="sm" />
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default OfflineIndicator;