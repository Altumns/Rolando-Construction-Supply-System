"use client";

import * as React from "react";
import { AlertCircle, Loader2, UserCheck, UserX, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface DiscountApprovalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discountData: {
    type: "percentage" | "fixed";
    value: number;
    subtotal: number;
    discountAmount: number;
    orderNumber?: string;
    requestedBy: string;
    requestedByName: string;
  } | null;
  onApprove: (notes?: string) => void;
  onReject: (reason: string) => void;
}

export function DiscountApprovalModal({
  open,
  onOpenChange,
  discountData,
  onApprove,
  onReject,
}: DiscountApprovalModalProps) {
  const { currentRole } = useAuthStore();
  const posSettings = usePOSStore((state) => state.posSettings);

  const [approvalNotes, setApprovalNotes] = React.useState("");
  const [rejectionReason, setRejectionReason] = React.useState("");
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [action, setAction] = React.useState<"approve" | "reject" | null>(null);

  const isOwner = currentRole === "owner";
  const defaultLimit = discountData?.type === "percentage" ? posSettings.defaultDiscountLimit : 100;
  const maxLimit = discountData?.type === "percentage" ? posSettings.maxDiscountLimit : 500;

  const handleApprove = async () => {
    if (!discountData || isProcessing) return;
    setIsProcessing(true);
    setAction("approve");
    try {
      await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate auth
      onApprove(approvalNotes);
      onOpenChange(false);
      setApprovalNotes("");
    } finally {
      setIsProcessing(false);
      setAction(null);
    }
  };

  const handleReject = async () => {
    if (!discountData || isProcessing) return;
    if (!rejectionReason.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }
    setIsProcessing(true);
    setAction("reject");
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      onReject(rejectionReason);
      onOpenChange(false);
      setRejectionReason("");
    } finally {
      setIsProcessing(false);
      setAction(null);
    }
  };

  if (!open || !discountData) return null;

  const discountLabel = discountData.type === "percentage" ? `${discountData.value}%` : `₱${discountData.value.toFixed(2)}`;
  const discountAmount = discountData.discountAmount;
  const exceedsMax = discountData.type === "percentage"
    ? discountData.value > maxLimit
    : discountData.value > maxLimit;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className={cn("p-2 rounded-lg", exceedsMax ? "bg-destructive/10" : "bg-amber-100")}>
              {exceedsMax ? (
                <AlertCircle className="h-6 w-6 text-destructive" />
              ) : (
                <Shield className="h-6 w-6 text-amber-600" />
              )}
            </div>
            <div>
              <DialogTitle>Discount Approval Required</DialogTitle>
              <DialogDescription>
                An assistant has requested a discount exceeding the allowed limit.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Request Details */}
          <div className="p-3 bg-muted/50 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Requested By</span>
              <span className="font-medium">{discountData.requestedByName}</span>
            </div>
            {discountData.orderNumber && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Order</span>
                <span className="font-mono font-medium">{discountData.orderNumber}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <CurrencyDisplay amount={discountData.subtotal} showSymbol={true} smartDecimals={true} className="font-medium" />
            </div>
          </div>

          {/* Discount Info */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant={exceedsMax ? "destructive" : "warning"} className="text-xs">
                {exceedsMax ? "Exceeds Maximum" : "Exceeds Default Limit"}
              </Badge>
              {exceedsMax && (
                <Badge variant="destructive" className="text-xs">
                  Requires Owner Override
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground">Discount Type</p>
                <p className="font-medium capitalize">{discountData.type}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Requested Value</p>
                <p className="font-medium text-lg text-amber-600">{discountLabel}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Default Limit</p>
                <p className="font-medium">{discountData.type === "percentage" ? `${defaultLimit}%` : `₱${defaultLimit}`}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Maximum Limit</p>
                <p className="font-medium">{discountData.type === "percentage" ? `${maxLimit}%` : `₱${maxLimit}`}</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground">Discount Amount</p>
                <CurrencyDisplay amount={discountAmount} showSymbol={true} smartDecimals={true} className="font-semibold text-xl" />
              </div>
            </div>

            {exceedsMax && (
              <div className="p-2 bg-destructive/10 border border-destructive/20 rounded text-sm text-destructive">
                <AlertCircle className="h-3 w-3 inline mr-1" />
                This discount exceeds the maximum allowed limit. Owner authorization required to override.
              </div>
            )}
          </div>

          {/* Approval Notes */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Approval Notes (optional)</Label>
            <Textarea
              placeholder="Enter any notes for this approval..."
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              rows={3}
              className="text-sm"
            />
          </div>

          {/* Rejection Reason */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Rejection Reason (required if rejecting)</Label>
            <Textarea
              placeholder="Enter reason for rejecting this discount request..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
              className="text-sm"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={handleReject}
            disabled={isProcessing}
          >
            {isProcessing && action === "reject" ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Rejecting...
              </>
            ) : (
              <>
                <UserX className="h-4 w-4 mr-2" />
                Reject
              </>
            )}
          </Button>
          <Button
            className="flex-1"
            onClick={handleApprove}
            disabled={isProcessing || (exceedsMax && !isOwner)}
            variant={exceedsMax && !isOwner ? "outline" : "default"}
          >
            {isProcessing && action === "approve" ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Approving...
              </>
            ) : exceedsMax && !isOwner ? (
              <>
                <Shield className="h-4 w-4 mr-2" />
                Owner Only
              </>
            ) : (
              <>
                <UserCheck className="h-4 w-4 mr-2" />
                Approve
              </>
            )}
          </Button>
        </DialogFooter>

        <SimulatedBadge feature="Discount Approval" inline={true} size="sm" className="mt-4 mx-auto" />
      </DialogContent>
    </Dialog>
  );
}

export default DiscountApprovalModal;