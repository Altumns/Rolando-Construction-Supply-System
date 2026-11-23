"use client";

import * as React from "react";
import { Percent, Tag, AlertCircle, CheckCircle, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { usePermissions } from "@/lib/hooks/usePermissions";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface DiscountInputProps {
  className?: string;
  onDiscountChange?: () => void;
}

export function DiscountInput({ className, onDiscountChange }: DiscountInputProps) {
  const { currentOrderDiscount, setOrderDiscount, posSettings } = usePOSStore();
  const { currentRole } = useAuthStore();
  const { can } = usePermissions();
  const [showApprovalModal, setShowApprovalModal] = React.useState(false);
  const [pendingDiscount, setPendingDiscount] = React.useState<{ type: "percentage" | "fixed"; value: number } | null>(null);
  const [isApproving, setIsApproving] = React.useState(false);

  const isAssistant = currentRole === "assistant";
  const canManageDiscounts = can("manage_discounts") || currentRole === "owner";

  // Default and max limits from settings
  const defaultPercentageLimit = posSettings.defaultDiscountLimit ?? 10;
  const maxPercentageLimit = posSettings.maxDiscountLimit ?? 20;
  const defaultFixedLimit = 100; // ₱100 default fixed limit
  const maxFixedLimit = 500; // ₱500 max fixed limit

  const handleDiscountTypeChange = (type: "percentage" | "fixed") => {
    setOrderDiscount(type, currentOrderDiscount.value);
    onDiscountChange?.();
  };

  const handleDiscountValueChange = (value: number) => {
    const { type } = currentOrderDiscount;
    const newValue = Math.max(0, value);

    // Check limits
    if (type === "percentage") {
      if (isAssistant && !canManageDiscounts) {
        if (newValue > maxPercentageLimit) {
          // Exceeds absolute max - reject
          setOrderDiscount(type, maxPercentageLimit);
          onDiscountChange?.();
          return;
        }
        if (newValue > defaultPercentageLimit) {
          // Exceeds default limit - require approval
          setPendingDiscount({ type, value: newValue });
          setShowApprovalModal(true);
          return;
        }
      }
    } else {
      // Fixed amount
      if (isAssistant && !canManageDiscounts) {
        if (newValue > maxFixedLimit) {
          setOrderDiscount(type, maxFixedLimit);
          onDiscountChange?.();
          return;
        }
        if (newValue > defaultFixedLimit) {
          setPendingDiscount({ type, value: newValue });
          setShowApprovalModal(true);
          return;
        }
      }
    }

    setOrderDiscount(type, newValue);
    onDiscountChange?.();
  };

  const handleApprovalConfirm = async () => {
    if (!pendingDiscount) return;

    setIsApproving(true);
    // Simulate owner approval process
    await new Promise((resolve) => setTimeout(resolve, 500));
    setOrderDiscount(pendingDiscount.type, pendingDiscount.value);
    onDiscountChange?.();
    setShowApprovalModal(false);
    setPendingDiscount(null);
    setIsApproving(false);
  };

  const handleApprovalReject = () => {
    setShowApprovalModal(false);
    setPendingDiscount(null);
    // Revert to default limit
    if (currentOrderDiscount.type === "percentage") {
      setOrderDiscount("percentage", defaultPercentageLimit);
    } else {
      setOrderDiscount("fixed", defaultFixedLimit);
    }
    onDiscountChange?.();
  };

  const discountLabel = currentOrderDiscount.type === "percentage" ? "Discount %" : "Discount ₱";
  const discountPlaceholder = currentOrderDiscount.type === "percentage" ? "0" : "0.00";
  const discountStep = currentOrderDiscount.type === "percentage" ? "1" : "0.01";
  const maxLimit = currentOrderDiscount.type === "percentage" ? maxPercentageLimit : maxFixedLimit;

  return (
    <div className={cn("space-y-3", className)}>
      {/* Discount Type Selector */}
      <div>
        <Label className="text-sm font-medium">Discount Type</Label>
        <Select value={currentOrderDiscount.type} onValueChange={handleDiscountTypeChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select discount type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="percentage">
              <Percent className="h-4 w-4 mr-2" />
              Percentage
            </SelectItem>
            <SelectItem value="fixed">
              <Tag className="h-4 w-4 mr-2" />
              Fixed Amount
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Discount Value Input */}
      <div className="relative">
        <Label className="text-sm font-medium">{discountLabel}</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {currentOrderDiscount.type === "percentage" ? "%" : "₱"}
          </span>
          <Input
            type="number"
            min="0"
            max={maxLimit}
            step={discountStep}
            value={currentOrderDiscount.value}
            onChange={(e) => handleDiscountValueChange(parseFloat(e.target.value) || 0)}
            className="pl-8 pr-8 text-right font-mono tabular-nums"
            placeholder={discountPlaceholder}
            inputMode="decimal"
            disabled={isAssistant && !canManageDiscounts && currentOrderDiscount.value >= maxLimit}
          />
          {currentOrderDiscount.value > 0 && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={() => handleDiscountValueChange(0)}
              aria-label="Clear discount"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Limit: {currentOrderDiscount.type === "percentage" ? `${defaultPercentageLimit}%` : `₱${defaultFixedLimit}`}
          {isAssistant && !canManageDiscounts && (
            <> (Max: {currentOrderDiscount.type === "percentage" ? `${maxPercentageLimit}%` : `₱${maxFixedLimit}`})</>
          )}
        </p>
      </div>

      {/* Current Discount Display */}
      {currentOrderDiscount.value > 0 && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                Applied: {currentOrderDiscount.type === "percentage" ? `${currentOrderDiscount.value}%` : `₱${currentOrderDiscount.value.toFixed(2)}`}
              </span>
            </div>
            <Badge variant="secondary" className="text-xs">
              {isAssistant && !canManageDiscounts && currentOrderDiscount.value > defaultPercentageLimit ? "Approved" : "Auto"}
            </Badge>
          </div>
        </div>
      )}

      {/* Approval Modal */}
      <Dialog open={showApprovalModal} onOpenChange={setShowApprovalModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-2" />
            <DialogTitle className="text-center">Owner Approval Required</DialogTitle>
            <DialogDescription className="text-center">
              Assistant discount limit exceeded. An owner must approve this discount.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Requested Discount</span>
                <span className="font-medium">
                  {pendingDiscount?.type === "percentage"
                    ? `${pendingDiscount?.value}%`
                    : `₱${pendingDiscount?.value?.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-muted-foreground">Allowed Limit</span>
                <span className="font-medium">
                  {pendingDiscount?.type === "percentage"
                    ? `${defaultPercentageLimit}%`
                    : `₱${defaultFixedLimit}`}
                </span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-muted-foreground">Maximum Allowed</span>
                <span className="font-medium">
                  {pendingDiscount?.type === "percentage"
                    ? `${maxPercentageLimit}%`
                    : `₱${maxFixedLimit}`}
                </span>
              </div>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 inline mr-1" />
                This action requires owner authorization. The discount will only be applied after approval.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="flex-1" onClick={handleApprovalReject} disabled={isApproving}>
              <X className="h-4 w-4 mr-2" />
              Reject
            </Button>
            <Button className="flex-1" onClick={handleApprovalConfirm} disabled={isApproving}>
              {isApproving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Approve & Apply
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Simulated Badge */}
      <SimulatedBadge feature="Discount Controls" inline={true} size="sm" />
    </div>
  );
}

export default DiscountInput;