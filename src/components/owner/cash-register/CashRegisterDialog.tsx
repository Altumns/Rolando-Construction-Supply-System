"use client";

import * as React from "react";
import { DollarSign, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface CashRegisterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}

export function CashRegisterDialog({ open, onOpenChange, onSubmit }: CashRegisterDialogProps) {
  const { createRegister } = useCashRegisterStore();
  const { currentUser } = useAuthStore();

  const [registerNumber, setRegisterNumber] = React.useState("");
  const [name, setName] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [openingCash, setOpeningCash] = React.useState<number | "">("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: form initialization on dialog open */
  React.useEffect(() => {
    setRegisterNumber("");
    setName("");
    setLocation("");
    setOpeningCash("");
    setError("");
  }, [open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleSubmit = async () => {
    if (!currentUser || isSubmitting) return;
    const openingCashNum = typeof openingCash === "number" ? openingCash : parseFloat(openingCash) || 0;
    if (!registerNumber.trim() || !name.trim() || openingCashNum < 0) {
      setError("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      createRegister({
        registerNumber: registerNumber.trim(),
        name: name.trim(),
        location: location.trim() || undefined,
      });
      onSubmit();
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create register");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-green-100">
              <DollarSign className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <DialogTitle>Create Register</DialogTitle>
              <DialogDescription>Enter the details for the new cash register</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="registerNumber">Register Number</Label>
            <Input
              id="registerNumber"
              value={registerNumber}
              onChange={(e) => setRegisterNumber(e.target.value)}
              placeholder="REG-001"
              maxLength={20}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Register Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Main Counter"
              maxLength={50}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location (Optional)</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Branch A - Counter 1"
              maxLength={100}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="openingCash">Opening Cash Float</Label>
            <CurrencyInput
              id="openingCash"
              value={openingCash}
              onChange={(val) => setOpeningCash(typeof val === "number" ? val : val)}
              placeholder="0.00"
              disabled={isSubmitting}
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
                Creating...
              </>
            ) : (
              <>
                <DollarSign className="h-4 w-4 mr-2" />
                Create Register
              </>
            )}
          </Button>
        </DialogFooter>

        <SimulatedBadge feature="Cash Register Creation" inline={true} size="sm" className="mx-auto mt-3" />
      </DialogContent>
    </Dialog>
  );
}

export default CashRegisterDialog;