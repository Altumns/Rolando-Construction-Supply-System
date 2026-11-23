"use client";

import * as React from "react";
import { Plus, X, CreditCard, Banknote, Smartphone, Building, RotateCcw, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { CurrencyDisplay, CurrencyInput } from "@/components/shared/currency-display";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { PaymentMethod } from "@/lib/constants/statuses";

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { value: "cash", label: "Cash", icon: <Banknote className="h-4 w-4" /> },
  { value: "gcash", label: "GCash", icon: <Smartphone className="h-4 w-4" /> },
  { value: "maya", label: "Maya", icon: <CreditCard className="h-4 w-4" /> },
  { value: "bank-transfer", label: "Bank Transfer", icon: <Building className="h-4 w-4" /> },
  { value: "card", label: "Card", icon: <CreditCard className="h-4 w-4" /> },
];

interface PaymentSplitterProps {
  totalAmount: number;
  onPaymentsChange: (payments: Array<{ method: PaymentMethod; amount: number; referenceNumber?: string; notes?: string }>) => void;
  className?: string;
  disabled?: boolean;
}

interface PaymentRow {
  id: string;
  method: PaymentMethod;
  amount: number;
  referenceNumber?: string;
  notes?: string;
}

export function PaymentSplitter({ totalAmount, onPaymentsChange, className, disabled }: PaymentSplitterProps) {
  const [payments, setPayments] = React.useState<PaymentRow[]>([
    { id: "1", method: "cash", amount: 0 },
  ]);
  const [showReference, setShowReference] = React.useState<Record<string, boolean>>({});

  // Auto-fill first payment with total amount (only on mount or totalAmount change)
  const initializedRef = React.useRef(false);
  React.useEffect(() => {
    if (!initializedRef.current && totalAmount > 0) {
      initializedRef.current = true;
      setPayments((prev) => {
        if (prev.length === 1 && prev[0].amount === 0) {
          return [{ ...prev[0], amount: totalAmount }];
        }
        return prev;
      });
    }
  }, [totalAmount]);

  const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0);
  const changeAmount = Math.max(0, paidAmount - totalAmount);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const isFullyPaid = paidAmount >= totalAmount;

  const updatePayment = (id: string, updates: Partial<PaymentRow>) => {
    setPayments((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    // Trigger callback after state update
    setTimeout(() => {
      onPaymentsChange(payments.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    }, 0);
  };

  const addPayment = () => {
    const newPayment: PaymentRow = {
      id: Date.now().toString(),
      method: "cash",
      amount: remainingAmount > 0 ? remainingAmount : 0,
    };
    setPayments((prev) => [...prev, newPayment]);
  };

  const removePayment = (id: string) => {
    if (payments.length <= 1) return;
    setPayments((prev) => prev.filter((p) => p.id !== id));
    setTimeout(() => {
      onPaymentsChange(payments.filter((p) => p.id !== id));
    }, 0);
  };

  const distributeEvenly = () => {
    if (payments.length === 0) return;
    const perPayment = totalAmount / payments.length;
    setPayments((prev) =>
      prev.map((p, i) => ({
        ...p,
        amount: i === prev.length - 1 ? totalAmount - perPayment * (prev.length - 1) : perPayment,
      }))
    );
    setTimeout(() => onPaymentsChange(payments), 0);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Payment Methods */}
      <div>
        <Label className="text-sm font-medium mb-2 block">Payment Methods</Label>
        <div className="space-y-2">
          {payments.map((payment, _index) => (
            <div
              key={payment.id}
              className="flex items-center gap-2 p-3 bg-card border border-border rounded-lg"
            >
              {/* Payment Method Selector */}
              <Select value={payment.method} onValueChange={(v) => updatePayment(payment.id, { method: v as PaymentMethod })} disabled={disabled}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Method" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      <div className="flex items-center gap-2">
                        {m.icon}
                        <span>{m.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Amount Input */}
              <div className="flex-1">
                <CurrencyInput
                  label=""
                  value={payment.amount}
                  onChange={(val) => updatePayment(payment.id, { amount: typeof val === "number" ? val : 0 })}
                  disabled={disabled}
                  className="w-full"
                />
              </div>

              {/* Reference Number (for non-cash) */}
              {(payment.method !== "cash" || showReference[payment.id]) && (
                <div className="w-40">
                  <Input
                    type="text"
                    placeholder="Ref #"
                    value={payment.referenceNumber || ""}
                    onChange={(e) => updatePayment(payment.id, { referenceNumber: e.target.value })}
                    className="text-sm"
                    disabled={disabled}
                  />
                </div>
              )}

              {/* Toggle Reference */}
              {payment.method !== "cash" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setShowReference((prev) => ({ ...prev, [payment.id]: !prev[payment.id] }))}
                  disabled={disabled}
                  aria-label="Toggle reference number"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}

              {/* Remove Payment */}
              {payments.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  onClick={() => removePayment(payment.id)}
                  disabled={disabled}
                  aria-label="Remove payment method"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* Add Payment Button */}
        <Button variant="outline" size="sm" onClick={addPayment} disabled={disabled} className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Add Payment Method
        </Button>
      </div>

      {/* Quick Actions */}
      {!disabled && payments.length > 1 && (
        <Button variant="ghost" size="sm" onClick={distributeEvenly} className="w-full justify-start">
          <RotateCcw className="h-4 w-4 mr-2" />
          Distribute Evenly
        </Button>
      )}

      <Separator />

      {/* Summary */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total Due</span>
          <CurrencyDisplay amount={totalAmount} showSymbol={true} smartDecimals={true} className="font-semibold" />
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Amount Paid</span>
          <CurrencyDisplay amount={paidAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
        </div>

        {remainingAmount > 0 && (
          <div className="flex justify-between text-sm text-amber-600">
            <span>Remaining</span>
            <CurrencyDisplay amount={remainingAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
          </div>
        )}

        {changeAmount > 0 && (
          <div className="flex justify-between text-sm text-green-600">
            <span>Change</span>
            <CurrencyDisplay amount={changeAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
          </div>
        )}

        <Separator />

        <div className="flex justify-between text-lg font-semibold">
          <span>Status</span>
          {isFullyPaid ? (
            <span className="flex items-center gap-1 text-green-600">
              <CheckCircle className="h-5 w-5" />
              Fully Paid
            </span>
          ) : (
            <span className="text-amber-600">Partial</span>
          )}
        </div>
      </div>

      {/* Validation Message */}
      {!isFullyPaid && !disabled && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-sm text-amber-800 flex items-center gap-1">
            <AlertCircle className="h-4 w-4" />
            Please complete payment before processing the order.
          </p>
        </div>
      )}

      {/* Simulated Badge */}
      <SimulatedBadge feature="Payment Processing" inline={true} size="sm" />
    </div>
  );
}

export default PaymentSplitter;