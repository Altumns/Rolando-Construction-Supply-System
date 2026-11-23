"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StatusType =
  | "in-stock"
  | "out-of-stock"
  | "pending"
  | "approved"
  | "preparing"
  | "ready"
  | "delivered"
  | "failed"
  | "cancelled"
  | "draft"
  | "on-delivery"
  | "available"
  | "maintenance"
  | "partially-received"
  | "received"
  | "sent"
  | "paid"
  | "unpaid"
  | "partially-paid"
  | "completed"
  | "preparing";

const statusConfig: Record<StatusType, { label: string; variant: "success" | "warning" | "destructive" | "default" | "info" | "gray" }> = {
  "in-stock": { label: "In Stock", variant: "success" },
  "out-of-stock": { label: "Out of Stock", variant: "destructive" },
  pending: { label: "Pending", variant: "warning" },
  approved: { label: "Approved", variant: "default" },
  preparing: { label: "Preparing", variant: "info" },
  ready: { label: "Ready", variant: "success" },
  delivered: { label: "Delivered", variant: "success" },
  failed: { label: "Failed", variant: "destructive" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  draft: { label: "Draft", variant: "gray" },
  "on-delivery": { label: "On Delivery", variant: "default" },
  available: { label: "Available", variant: "success" },
  maintenance: { label: "Under Maintenance", variant: "warning" },
  "partially-received": { label: "Partially Received", variant: "warning" },
  received: { label: "Received", variant: "success" },
  sent: { label: "Sent", variant: "info" },
  paid: { label: "Paid", variant: "success" },
  unpaid: { label: "Unpaid", variant: "destructive" },
  "partially-paid": { label: "Partially Paid", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
};

export interface StatusBadgeProps {
  status: StatusType;
  /** Show dot indicator */
  showDot?: boolean;
  /** Size variant */
  size?: "sm" | "default" | "lg";
  /** Custom className */
  className?: string;
}

export function StatusBadge({ status, showDot = true, size = "default", className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, variant: "default" };

  return (
    <Badge variant={config.variant} size={size} className={cn("gap-1.5", className)}>
      {showDot && (
        <span
          className={cn(
            "relative flex h-1.5 w-1.5 rounded-full",
            config.variant === "success" && "bg-green-500",
            config.variant === "warning" && "bg-amber-500",
            config.variant === "destructive" && "bg-red-500",
            config.variant === "default" && "bg-blue-500",
            config.variant === "info" && "bg-blue-500",
            config.variant === "gray" && "bg-gray-500"
          )}
          aria-hidden="true"
        />
      )}
      <span>{config.label}</span>
    </Badge>
  );
}

/**
 * StockStatusBadge - Specialized for inventory availability
 */
export function StockStatusBadge({
  availableStock,
  lowStockThreshold = 0,
  className,
}: {
  availableStock: number;
  lowStockThreshold?: number;
  className?: string;
}) {
  if (availableStock <= 0) {
    return <StatusBadge status="out-of-stock" className={className} />;
  }

  if (lowStockThreshold > 0 && availableStock <= lowStockThreshold) {
    return (
      <Badge variant="warning" className={cn("gap-1.5", className)}>
        <span className="relative flex h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        <span>Low Stock ({availableStock})</span>
      </Badge>
    );
  }

  return (
    <Badge variant="success" className={cn("gap-1.5", className)}>
      <span className="relative flex h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true" />
      <span>In Stock ({availableStock})</span>
    </Badge>
  );
}

/**
 * PaymentStatusBadge - For supplier payments
 */
export function PaymentStatusBadge({
  status,
  paidAmount,
  totalAmount,
  className,
}: {
  status: "paid" | "unpaid" | "partially-paid";
  paidAmount: number;
  totalAmount: number;
  className?: string;
}) {
  const remaining = totalAmount - paidAmount;
  const percentage = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <StatusBadge status={status} size="sm" />
      <div className="text-xs text-muted-foreground">
        {paidAmount > 0 && `₱${paidAmount.toLocaleString("en-PH")} paid`}
        {remaining > 0 && ` • ₱${remaining.toLocaleString("en-PH")} balance`}
        {totalAmount > 0 && ` (${percentage}%)`}
      </div>
    </div>
  );
}