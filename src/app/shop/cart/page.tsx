"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartItems, useCartSubtotal, useCartTotalItems, useCartStoreHydrated, useCartActions } from "@/lib/store/useCartStore";
import { useProductStore } from "@/lib/store/useProductStore";
import { useSettingsStore, useSettingsStoreHydrated } from "@/lib/store/useSettingsStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  Truck,
  CreditCard,
  Loader2,
  Package,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

export default function ShopCart() {
  const router = useRouter();
  const hydrated = useCartStoreHydrated();
  const settingsHydrated = useSettingsStoreHydrated();
  const items = useCartItems();
  const subtotal = useCartSubtotal();
  const totalItems = useCartTotalItems();
  const { updateQuantity, removeItem, clearCart, validateStock } = useCartActions();
  const { products } = useProductStore();
  const { baseFee: DELIVERY_FEE = 250, freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD = 5000 } = useSettingsStore((state) => state.deliveryConfig);
  const taxRate = useSettingsStore((state) => state.taxRate);
  const { toast } = useToast();

  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [promoCode, setPromoCode] = useState("");
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  // Calculate totals
  const discountAmount = 0; // Promo code discount would go here
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * taxRate;
  const deliveryFee = deliveryMethod === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const totalAmount = taxableAmount + taxAmount + deliveryFee;

  // Check stock for each item
  const stockStatus = React.useMemo(() => {
    const status: Record<string, { available: number; inStock: boolean; lowStock: boolean }> = {};
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        const variation = item.variationId
          ? product.variations.find((v) => v.id === item.variationId)
          : product.variations.find((v) => v.isDefault);
        if (variation) {
          const available = variation.stock - variation.reservedStock;
          status[item.id] = {
            available,
            inStock: available > 0,
            lowStock: available > 0 && available <= (product.lowStockThreshold || 10),
          };
        }
      }
    }
    return status;
  }, [items, products]);

  const hasStockIssues = Object.values(stockStatus).some((s) => !s.inStock || s.lowStock);

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    setIsUpdating(itemId);
    const result = updateQuantity(itemId, newQuantity);
    if (!result.success) {
      toast({
        title: "Cannot Update Quantity",
        description: result.error,
        variant: "destructive",
      });
    }
    setIsUpdating(null);
  };

  const handleRemoveItem = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    removeItem(itemId);
    if (item) {
      toast({
        title: "Removed from Cart",
        description: `${item.productName} has been removed from your cart.`,
      });
    }
  };

  const handleClearCart = () => {
    if (items.length === 0) return;
    if (confirm("Are you sure you want to clear your cart?")) {
      clearCart();
      toast({
        title: "Cart Cleared",
        description: "All items have been removed from your cart.",
      });
    }
  };

  const handleProceedToCheckout = () => {
    const validation = validateStock();
    if (!validation.valid) {
      toast({
        title: "Stock Issue",
        description: validation.errors.join(". "),
        variant: "destructive",
      });
      return;
    }
    // Navigate to checkout
    router.push("/shop/checkout");
  };

  if (!hydrated || !settingsHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <ShoppingCart className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Your Cart is Empty</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          Looks like you haven&apos;t added any products yet. Start shopping to fill your cart!
        </p>
        <Button asChild size="lg" className="gap-2">
          <Link href="/shop/products">
            <ArrowLeft className="w-4 h-4" />
            Continue Shopping
          </Link>
        </Button>
        <SimulatedBadge feature="Shopping Cart" inline className="mt-6" size="sm" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Shopping Cart</h1>
          <p className="text-muted-foreground mt-1">
            {totalItems} item{totalItems !== 1 ? "s" : ""} in your cart
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Shopping Cart" inline size="sm" />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between py-4">
              <CardTitle className="text-lg">Cart Items ({items.length})</CardTitle>
              {items.length > 1 && (
                <Button variant="ghost" size="sm" onClick={handleClearCart} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-4 h-4 mr-1" />
                  Clear Cart
                </Button>
              )}
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-4">
                {items.map((item) => {
                  const status = stockStatus[item.id];
                  const product = products.find((p) => p.id === item.productId);
                  const _variation = product?.variations.find(
                    (v) => v.id === item.variationId
                  ) || product?.variations.find((v) => v.isDefault);
                  const lineTotal = item.unitPrice * item.quantity;
                  const inStock = status?.inStock ?? true;
                  const lowStock = status?.lowStock ?? false;
                  const available = status?.available ?? 0;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex flex-col sm:flex-row gap-4 p-4 border border-border rounded-lg",
                        !inStock && "border-destructive/50 bg-destructive/5"
                      )}
                    >
                      {/* Product Image */}
                      <div className="w-24 h-24 flex-shrink-0 bg-muted/50 rounded-lg overflow-hidden relative">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="w-8 h-8 text-muted-foreground/30" />
                        </div>
                      </div>

                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <Link
                              href={`/shop/products/p/${item.productId}`}
                              className="font-medium hover:text-primary transition-colors line-clamp-1"
                            >
                              {item.productName}
                            </Link>
                            {item.variationName && (
                              <p className="text-sm text-muted-foreground">{item.variationName}</p>
                            )}
                            <p className="text-sm text-muted-foreground font-mono">{item.variationSku}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Stock status */}
                            <Badge
                              variant={inStock ? (lowStock ? "warning" : "success") : "destructive"}
                              className="text-xs capitalize whitespace-nowrap"
                            >
                              {inStock ? (lowStock ? `Low Stock (${available} left)` : `In Stock (${available})`) : "Out of Stock"}
                            </Badge>
                          </div>
                        </div>

                        {/* Quantity Selector */}
                        <div className="flex items-center gap-3 mt-3">
                          <div className="flex items-center border border-border rounded-lg overflow-hidden">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 p-0"
                              onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                              disabled={item.quantity <= 1 || isUpdating === item.id || !inStock}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 1;
                                handleQuantityChange(item.id, val);
                              }}
                              className="w-16 text-center border-0 bg-transparent focus:ring-0 p-0"
                              min={1}
                              max={available || 999}
                              disabled={!inStock}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 p-0"
                              onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                              disabled={isUpdating === item.id || !inStock || (available > 0 && item.quantity >= available)}
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>

                          <span className="text-lg font-bold tabular-nums text-foreground">
                            {formatCurrency(lineTotal)}
                          </span>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive ml-auto"
                            onClick={() => handleRemoveItem(item.id)}
                            aria-label={`Remove ${item.productName} from cart`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Stock warning */}
                        {!inStock && (
                          <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            <span>This item is out of stock. Please update quantity or remove.</span>
                          </div>
                        )}
                        {lowStock && inStock && (
                          <div className="mt-2 flex items-center gap-2 text-sm text-amber-600">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            <span>Only {available} left in stock!</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Promo Code */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="text-sm font-medium mb-1 block">Promo Code</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      className="flex-1"
                    />
                    <Button variant="outline" disabled={!promoCode}>
                      Apply
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Promo codes will be applied at checkout
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal ({items.length} items)</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm items-center">
                  <span className="text-muted-foreground flex items-center gap-1">
                    VAT (12%)
                    <SimulatedBadge feature="VAT Calculation" inline size="sm" />
                  </span>
                  <span className="font-medium">{formatCurrency(taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Delivery
                    {deliveryMethod === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD && (
                      <span className="ml-1 text-xs text-muted-foreground">(Free over ₱{FREE_DELIVERY_THRESHOLD.toLocaleString()})</span>
                    )}
                  </span>
                  <span className="font-medium">
                    {deliveryFee > 0 ? formatCurrency(deliveryFee) : "Free"}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              {/* Delivery Method */}
              <div className="space-y-3 pt-4 border-t">
                <label className="text-sm font-medium block mb-2">Delivery Method</label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={deliveryMethod === "delivery" ? "default" : "outline"}
                    className="h-20 flex-col gap-1 text-left"
                    onClick={() => setDeliveryMethod("delivery")}
                  >
                    <Truck className="w-5 h-5" />
                    <span className="font-medium">Delivery</span>
                    <span className="text-xs text-muted-foreground">
                      {subtotal >= FREE_DELIVERY_THRESHOLD ? "Free" : formatCurrency(DELIVERY_FEE)}
                    </span>
                  </Button>
                  <Button
                    variant={deliveryMethod === "pickup" ? "default" : "outline"}
                    className="h-20 flex-col gap-1 text-left"
                    onClick={() => setDeliveryMethod("pickup")}
                  >
                    <Package className="w-5 h-5" />
                    <span className="font-medium">Pickup</span>
                    <span className="text-xs text-muted-foreground">Free</span>
                  </Button>
                </div>
              </div>

              {/* Free Delivery Progress */}
              {deliveryMethod === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Add {formatCurrency(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery</span>
                    <span>{Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              <Button
                className="w-full gap-2"
                size="lg"
                onClick={handleProceedToCheckout}
                disabled={hasStockIssues}
              >
                <CreditCard className="w-4 h-4" />
                Proceed to Checkout
                {hasStockIssues && (
                  <AlertCircle className="w-4 h-4" />
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                By proceeding, you agree to our Terms of Service and Privacy Policy
              </p>
            </CardContent>
          </Card>

          {/* Security Badges */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-muted/50">
              <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <p className="text-xs text-muted-foreground">Secure Payment</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50">
              <Truck className="w-5 h-5 text-primary mx-auto mb-1" />
              <p className="text-xs text-muted-foreground">Fast Delivery</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50">
              <ArrowLeft className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-xs text-muted-foreground">Easy Returns</p>
            </div>
          </div>

          <Button variant="ghost" asChild className="w-full gap-1">
            <Link href="/shop/products">
              <ArrowLeft className="w-4 h-4" />
              Continue Shopping
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}