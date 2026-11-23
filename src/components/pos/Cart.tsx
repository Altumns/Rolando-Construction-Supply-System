"use client";

import * as React from "react";
import { Trash2, Minus, Plus, Percent, Tag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface CartProps {
  className?: string;
  onItemUpdate?: () => void;
}

export function Cart({ className, onItemUpdate }: CartProps) {
  const { currentCart, updateCartItemQuantity, updateCartItemDiscount, removeFromCart, clearCart, calculateTotals } = usePOSStore();

  const totals = calculateTotals();

  const handleQuantityChange = (cartItemId: string, delta: number) => {
    const item = currentCart.find((i) => i.id === cartItemId);
    if (item) {
      updateCartItemQuantity(cartItemId, item.quantity + delta);
      onItemUpdate?.();
    }
  };

  const handleQuantityBlur = (cartItemId: string, value: string) => {
    const qty = parseInt(value, 10);
    if (!isNaN(qty) && qty > 0) {
      updateCartItemQuantity(cartItemId, qty);
      onItemUpdate?.();
    }
  };

  const handleDiscountChange = (cartItemId: string, discountType: "percentage" | "fixed", discountValue: number) => {
    updateCartItemDiscount(cartItemId, discountType, discountValue);
    onItemUpdate?.();
  };

  const handleRemove = (cartItemId: string) => {
    removeFromCart(cartItemId);
    onItemUpdate?.();
  };

  const handleClearCart = () => {
    if (currentCart.length === 0) return;
    if (confirm("Clear all items from cart?")) {
      clearCart();
      onItemUpdate?.();
    }
  };

  if (currentCart.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center h-full py-12 text-center text-muted-foreground", className)}>
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0h12m-12 0l1.5 1.5a2 2 0 002.828 0L18.5 11m-12 0a2 2 0 012.828-2.828L18.5 5" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-foreground mb-1">Cart is empty</h3>
        <p className="text-sm">Add products to start a sale</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Cart Items */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-2">
          <div className="space-y-3">
            {currentCart.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 p-3 bg-card border border-border rounded-lg transition-shadow hover:shadow-sm"
              >
                {/* Product Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.productName}</p>
                      {item.variationName && item.variationName !== "default" && (
                        <p className="text-xs text-muted-foreground truncate">{item.variationName}</p>
                      )}
                      <p className="text-xs text-muted-foreground truncate">{item.sku}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Remove ${item.productName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Quantity & Price Controls */}
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    {/* Quantity */}
                    <div className="flex items-center gap-1 border border-input rounded-md bg-background">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 p-0"
                        onClick={() => handleQuantityChange(item.id, -1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <Input
                        type="number"
                        min="1"
                        max="999"
                        value={item.quantity}
                        onBlur={(e) => handleQuantityBlur(item.id, e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleQuantityBlur(item.id, e.currentTarget.value)}
                        className="w-16 h-7 text-center border-0 bg-transparent focus:ring-0 focus:border-transparent text-sm font-mono tabular-nums"
                        inputMode="numeric"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 p-0"
                        onClick={() => handleQuantityChange(item.id, 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <span className="text-xs text-muted-foreground">×</span>

                    {/* Unit Price */}
                    <CurrencyDisplay amount={item.unitPrice} showSymbol={true} smartDecimals={true} className="font-mono text-sm" />

                    {/* Line Discount */}
                    <div className="flex items-center gap-1 ml-auto">
                      <Label className="text-xs text-muted-foreground">Disc</Label>
                      <Select value={item.discountType || "percentage"} onValueChange={(v) => handleDiscountChange(item.id, v as "percentage" | "fixed", item.discountValue)}>
                        <SelectTrigger className="w-24 h-7 text-xs">
                          <SelectValue placeholder="Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage"><Percent className="h-3 w-3 mr-2" /> Percentage</SelectItem>
                          <SelectItem value="fixed"><Tag className="h-3 w-3 mr-2" /> Fixed Amount</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.discountValue}
                        onChange={(e) => handleDiscountChange(item.id, item.discountType || "percentage", parseFloat(e.target.value) || 0)}
                        className="w-20 h-7 text-right text-sm font-mono tabular-nums border-input"
                        placeholder="0"
                        inputMode="decimal"
                      />
                      {item.discountAmount > 0 && (
                        <Badge variant="secondary" className="text-xs ml-1">
                          <CurrencyDisplay amount={item.discountAmount} showSymbol={true} smartDecimals={true} />
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Line Total */}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Line Total</span>
                    <CurrencyDisplay amount={item.lineTotal} showSymbol={true} smartDecimals={true} className="font-semibold text-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Cart Summary */}
      <Separator className="my-3" />
      <div className="space-y-2">
        {/* Subtotal */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <CurrencyDisplay amount={totals.subtotal} showSymbol={true} smartDecimals={true} className="font-medium" />
        </div>

        {/* Item Discounts */}
        {totals.discountAmount > 0 && (
          <div className="flex justify-between text-sm text-green-600">
            <span>Discount</span>
            <CurrencyDisplay amount={totals.discountAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
          </div>
        )}

        {/* Tax */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Tax (12%)</span>
          <CurrencyDisplay amount={totals.taxAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
        </div>

        <Separator />

        {/* Total */}
        <div className="flex justify-between text-lg font-semibold">
          <span>Total</span>
          <CurrencyDisplay amount={totals.totalAmount} showSymbol={true} smartDecimals={true} />
        </div>

        {/* Clear Cart Button */}
        {currentCart.length > 0 && (
          <Button variant="ghost" size="sm" className="w-full justify-start text-destructive hover:text-destructive" onClick={handleClearCart}>
            <X className="h-4 w-4 mr-2" />
            Clear Cart
          </Button>
        )}

        {/* Simulated Badge */}
        <SimulatedBadge feature="Cart Management" inline={true} size="sm" />
      </div>
    </div>
  );
}

export default Cart;