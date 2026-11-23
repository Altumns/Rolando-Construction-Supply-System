"use client";

import * as React from "react";
import { Plus, Minus, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyInput } from "@/components/shared/currency-display";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

type TransactionType = "addition" | "withdrawal";
type ReferenceType = "pos-order" | "expense" | "manual";

const TRANSACTION_TYPES: { value: TransactionType; label: string; icon: React.ReactNode; color: string }[] = [
  { value: "addition", label: "Add Cash", icon: <Plus className="h-4 w-4" />, color: "text-green-600" },
  { value: "withdrawal", label: "Withdraw Cash", icon: <Minus className="h-4 w-4" />, color: "text-amber-600" },
];

const REFERENCE_TYPES: { value: ReferenceType; label: string }[] = [
  { value: "manual", label: "Manual Entry" },
  { value: "pos-order", label: "POS Sale" },
  { value: "expense", label: "Expense" },
];

interface CashTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type?: TransactionType;
  onSubmit: (data: { amount: number; description: string; referenceId?: string; referenceType?: "pos-order" | "expense" | "manual" }) => void;
}

export function CashTransactionDialog({ open, onOpenChange, type: initialType, onSubmit }: CashTransactionDialogProps) {
  const { addCash, withdrawCash, getOpenRegister } = useCashRegisterStore();
  const { currentUser } = useAuthStore();

  const [type, setType] = React.useState<TransactionType>(initialType || "addition");
  const [amount, setAmount] = React.useState<number | "">("");
  const [description, setDescription] = React.useState("");
  const [referenceType, setReferenceType] = React.useState<ReferenceType>("manual");
  const [referenceId, setReferenceId] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const register = getOpenRegister();

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: form initialization on dialog open */
  React.useEffect(() => {
    setType(initialType || "addition");
    setAmount("");
    setDescription("");
    setReferenceType("manual");
    setReferenceId("");
    setError("");
  }, [open, initialType]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleSubmit = async () => {
    if (!currentUser || isSubmitting) return;
    const numAmount = typeof amount === "number" ? amount : parseFloat(amount) || 0;
    if (!numAmount || numAmount <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    if (!description.trim()) {
      setError("Please enter a description");
      return;
    }
    if (type === "withdrawal" && register && register.currentCash < numAmount) {
      setError("Insufficient cash in register");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      if (type === "addition") {
        const result = addCash(
          register?.id || "",
          numAmount,
          description,
          currentUser.id,
          currentUser.name,
          referenceId || undefined,
          referenceType
        );
        if (!result) {
          setError("Failed to add cash. No open register found.");
          return;
        }
      } else {
        const result = withdrawCash(
          register?.id || "",
          numAmount,
          description,
          currentUser.id,
          currentUser.name,
          referenceId || undefined,
          referenceType
        );
        if (!result) {
          setError("Failed to withdraw cash. Register may be closed or insufficient funds.");
          return;
        }
      }
      onSubmit({ amount: numAmount, description, referenceId: referenceId || undefined, referenceType });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  const typeConfig = TRANSACTION_TYPES.find((t) => t.value === type) || TRANSACTION_TYPES[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className={cn("p-2 rounded-lg bg-muted")}>
              <span className={cn("h-6 w-6", typeConfig.color)}>{typeConfig.icon}</span>
            </div>
            <div>
              <DialogTitle>{typeConfig.label}</DialogTitle>
              <DialogDescription>Record a cash {type === "addition" ? "addition" : "withdrawal"} for the open register</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Register Info */}
          {register && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Current Cash</span>
                <span className="font-medium font-mono tabular-nums">
                  {register.currentCash.toLocaleString("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/\.00$/, "")}
                </span>
              </div>
            </div>
          )}

          {/* Transaction Type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Transaction Type</Label>
            <div className="flex gap-2">
              {TRANSACTION_TYPES.map((t) => (
                <Button
                  key={t.value}
                  variant={type === t.value ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setType(t.value)}
                >
                  <span className={cn("mr-2", t.color)}>{t.icon}</span>
                  {t.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Amount</Label>
            <CurrencyInput
              value={amount}
              onChange={(val) => setAmount(typeof val === "number" ? val : val)}
              placeholder="0.00"
              className="w-full"
              inputMode="decimal"
            />
            {error && (
              <div className="flex items-center gap-1 text-sm text-destructive">
                <AlertCircle className="h-3 w-3" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Reason for cash addition/withdrawal..."
              rows={3}
              className="w-full"
            />
          </div>

          {/* Reference Type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Reference Type</Label>
            <Select value={referenceType} onValueChange={(v) => setReferenceType(v as ReferenceType)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select reference type" />
              </SelectTrigger>
              <SelectContent>
                {REFERENCE_TYPES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reference ID */}
          <div className="space-y-2">
            <Label htmlFor="referenceId" className="text-sm font-medium">Reference ID (Optional)</Label>
            <Input
              id="referenceId"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              placeholder="e.g., order number, expense ID..."
              className="w-full"
            />
          </div>
        </div>

        <DialogFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Recording...
              </>
            ) : (
              <>
                {typeConfig.icon}
                <span className="ml-2">{typeConfig.label}</span>
              </>
            )}
          </Button>
        </DialogFooter>

        <SimulatedBadge feature="Cash Transaction" inline={true} size="sm" className="mx-auto mt-3" />
      </DialogContent>
    </Dialog>
  );
}

export default CashTransactionDialog;