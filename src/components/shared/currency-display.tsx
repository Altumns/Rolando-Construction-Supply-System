"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * CurrencyDisplay - Formats Philippine Peso amounts
 * Rules: Show ₱ symbol, commas for thousands, NO decimals when .00
 * Examples: ₱1,500 | ₱250 | ₱1,500.50
 */
export interface CurrencyDisplayProps {
  amount: number;
  /** Show currency symbol */
  showSymbol?: boolean;
  /** Show decimals only when needed (default: true) */
  smartDecimals?: boolean;
  /** Custom className */
  className?: string;
  /** HTML tag to render as */
  as?: "span" | "div" | "td" | "th";
  /** Show zero as dash */
  zeroAsDash?: boolean;
}

export function CurrencyDisplay({
  amount,
  showSymbol = true,
  smartDecimals = true,
  className,
  as: Component = "span",
  zeroAsDash = false,
}: CurrencyDisplayProps) {
  if (amount === 0 && zeroAsDash) {
    return <Component className={cn("text-muted-foreground", className)}>—</Component>;
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  // Check if amount has centavos
  const hasCentavos = smartDecimals && !Number.isInteger(absAmount);

  const formatted = new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: hasCentavos ? 2 : 0,
    maximumFractionDigits: hasCentavos ? 2 : 0,
  }).format(absAmount);

  const prefix = showSymbol ? "₱" : "";
  const sign = isNegative ? "-" : "";

  return (
    <Component className={cn("font-mono tabular-nums whitespace-nowrap", className)}>
      {sign}{prefix}{formatted}
    </Component>
  );
}

/**
 * CurrencyInput - Input component for currency values
 * Handles formatting on blur, raw value on focus
 */
export interface CurrencyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "onBlur"> {
  label?: string;
  error?: string;
  hint?: string;
  value: number | "";
  onChange: (value: number | "") => void;
  disabled?: boolean;
  required?: boolean;
}

export function CurrencyInput({
  label,
  error,
  hint,
  value,
  onChange,
  disabled,
  required,
  className,
  id,
  ...props
}: CurrencyInputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

  const displayValue = React.useMemo(() => {
    if (value === "" || value === undefined) return "";
    return new Intl.NumberFormat("en-PH", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    const num = raw === "" ? "" : parseFloat(raw);
    onChange(num);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    if (raw !== "") {
      const formatted = new Intl.NumberFormat("en-PH", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(parseFloat(raw));
      e.currentTarget.value = formatted;
    }
  };

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <Input
        id={inputId}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        disabled={disabled}
        error={error}
        hint={hint}
        placeholder="0.00"
        className={cn("text-right font-mono tabular-nums", className)}
        {...props}
      />
    </div>
  );
}