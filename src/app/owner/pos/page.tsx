"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, CreditCard, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { POSHeader } from "@/components/pos/POSHeader";
import { ProductSearch } from "@/components/pos/ProductSearch";
import { Cart } from "@/components/pos/Cart";
import { DiscountInput } from "@/components/pos/DiscountInput";
import { PaymentSplitter } from "@/components/pos/PaymentSplitter";
import { ConflictReviewModal } from "@/components/pos/ConflictReviewModal";
import { DiscountApprovalModal } from "@/components/pos/DiscountApprovalModal";
import { ReceiptPreviewModal } from "@/components/pos/ReceiptPreviewModal";
import { usePOSStore } from "@/lib/store/usePOSStore";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { POSOrder, type PaymentMethod } from "@/types/entities";

type AddToCartInput = {
  productId: string;
  productName: string;
  variationId?: string;
  variationName?: string;
  sku: string;
  unitPrice: number;
  quantity?: number;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  notes?: string;
};

export default function OwnerPOSPage() {
  const router = useRouter();
  const { currentUser, currentRole } = useAuthStore();
  const { can } = usePermissions();
  const [mounted, setMounted] = React.useState(false);

  const mountedRef = React.useRef(false);

  React.useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    setMounted(true);
  }, []);

  // POS Store
  const {
    currentCart,
    currentOrderDiscount,
    calculateTotals,
    validateStock,
    processPayment,
    clearCart,
    offlineQueue,
  } = usePOSStore();

  // Cash Register Store
  const { registers, getOpenRegister, openRegister } = useCashRegisterStore();
  const openRegisterState = getOpenRegister();

  // State
  const [activeTab, setActiveTab] = React.useState<"pos" | "payments">("pos");
  const [showReceipt, setShowReceipt] = React.useState(false);
  const [lastOrder, setLastOrder] = React.useState<POSOrder | null>(null);
  const [showConflictModal, setShowConflictModal] = React.useState(false);
  const [conflictQueueItemId, setConflictQueueItemId] = React.useState("");
  const [showDiscountApproval, setShowDiscountApproval] = React.useState(false);
  const [discountApprovalData, setDiscountApprovalData] = React.useState<{
    type: "percentage" | "fixed";
    value: number;
    subtotal: number;
    discountAmount: number;
    orderNumber?: string;
    requestedBy: string;
    requestedByName: string;
  } | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = React.useState(false);
  const [paymentError, setPaymentError] = React.useState("");

  const totals = calculateTotals();
  const isAssistant = currentRole === "assistant";
  const canManageDiscounts = can("manage_discounts") || currentRole === "owner";

  // Check for conflicts in offline queue
  const conflictCheckRef = React.useRef(false);

  React.useEffect(() => {
    if (conflictCheckRef.current) return;
    const conflictItem = offlineQueue.find((item) => item.status === "conflict");
    if (conflictItem && !showConflictModal) {
      conflictCheckRef.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setConflictQueueItemId(conflictItem.id);
      setShowConflictModal(true);
    }
  }, [offlineQueue, showConflictModal]);

  const handleAddToCart = React.useCallback((productData: AddToCartInput) => {
    usePOSStore.getState().addToCart(productData);
  }, []);

  const handlePaymentComplete = React.useCallback(async (payments: Array<{ method: PaymentMethod; amount: number; referenceNumber?: string; notes?: string }>) => {
    if (currentCart.length === 0) return;

    // Validate stock
    const validation = validateStock();
    if (!validation.valid) {
      setPaymentError(validation.errors.join("; "));
      return;
    }

    // Check discount approval needed
    if (currentOrderDiscount.value > 0 && isAssistant && !canManageDiscounts) {
      const defaultLimit = currentOrderDiscount.type === "percentage" ? 10 : 100;
      if (currentOrderDiscount.value > defaultLimit) {
        setDiscountApprovalData({
          type: currentOrderDiscount.type,
          value: currentOrderDiscount.value,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          requestedBy: currentUser?.id || "",
          requestedByName: currentUser?.name || "",
        });
        setShowDiscountApproval(true);
        return;
      }
    }

    setIsProcessingPayment(true);
    setPaymentError("");

    try {
      const register = openRegisterState || registers[0];
      if (!register) {
        setPaymentError("No register available. Please open a register first.");
        return;
      }

      const result = processPayment({
        registerId: register.id,
        registerName: register.name,
        payments,
        isOffline: !navigator.onLine,
      });

      if (result.success && result.order) {
        setLastOrder(result.order);
        setShowReceipt(true);
        // Switch back to POS tab after successful payment
        setActiveTab("pos");
      } else if (result.conflict) {
        setPaymentError("Inventory conflict detected. Please resolve in the conflict modal.");
      } else {
        setPaymentError(result.error || "Payment failed");
      }
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setIsProcessingPayment(false);
    }
  }, [currentCart, currentOrderDiscount, totals, isAssistant, canManageDiscounts, currentUser, validateStock, processPayment, openRegisterState, registers]);

  const handleDiscountApproved = React.useCallback(() => {
    setShowDiscountApproval(false);
    setDiscountApprovalData(null);
    // Retry payment
    // The payment will be retried by the user clicking pay again
  }, []);

  const handleDiscountRejected = React.useCallback(() => {
    setShowDiscountApproval(false);
    setDiscountApprovalData(null);
    // Reset discount to default limit
    usePOSStore.getState().setOrderDiscount(currentOrderDiscount.type, currentOrderDiscount.type === "percentage" ? 10 : 100);
  }, [currentOrderDiscount.type]);

  const handleConflictResolved = React.useCallback(() => {
    setShowConflictModal(false);
    setConflictQueueItemId("");
  }, []);

  const handleNewSale = React.useCallback(() => {
    clearCart();
    setLastOrder(null);
    setShowReceipt(false);
    setActiveTab("pos");
  }, [clearCart]);

  const handlePrintReceipt = React.useCallback(() => {
    window.print();
  }, []);

  // Show loading skeleton during hydration to avoid mismatch
  if (!mounted) {
    return (
      <div className="flex-1 h-full bg-background">
        <div className="animate-pulse space-y-4 p-4 lg:p-6">
          <div className="h-16 bg-muted rounded-lg" />
          <div className="flex gap-4">
            <div className="flex-1 h-96 bg-muted rounded-lg" />
            <div className="w-1/3 h-96 bg-muted rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  // Render "No User" state after hydration
  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-semibold">No User Logged In</h2>
          <p className="text-muted-foreground mt-2">Please select a role to access POS</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <POSHeader
        onRegisterChange={() => {}}
        onNewSale={handleNewSale}
        onViewReceipts={() => router.push("/owner/receipts")}
      />

      <div className="flex-1 overflow-hidden">
        <div className="flex h-full">
          {/* Left Panel: Product Search & Cart */}
          <div className="w-full lg:w-2/3 border-r border-border flex flex-col">
            {/* Tabs */}
            <div className="flex border-b border-border px-4">
              <Button
                variant={activeTab === "pos" ? "default" : "ghost"}
                className="px-4 py-2 text-sm"
                onClick={() => setActiveTab("pos")}
              >
                Point of Sale
              </Button>
              <Button
                variant={activeTab === "payments" ? "default" : "ghost"}
                className="px-4 py-2 text-sm"
                onClick={() => setActiveTab("payments")}
              >
                Payment
              </Button>
            </div>

            {activeTab === "pos" && (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Product Search */}
                <div className="p-4 border-b border-border">
                  <ProductSearch onAddToCart={handleAddToCart} />
                </div>

                {/* Cart */}
                <div className="flex-1 overflow-hidden">
                  <Cart onItemUpdate={() => {}} />
                </div>
              </div>
            )}

            {activeTab === "payments" && (
              <div className="flex-1 flex flex-col overflow-hidden p-4">
                {/* Discount Input */}
                <div className="mb-4">
                  <DiscountInput onDiscountChange={() => {}} />
                </div>

                {/* Payment Splitter */}
                <div className="flex-1 overflow-y-auto">
                  <PaymentSplitter
                    totalAmount={totals.totalAmount}
                    onPaymentsChange={handlePaymentComplete}
                    disabled={currentCart.length === 0 || isProcessingPayment}
                  />
                </div>

                {/* Error Message */}
                {paymentError && (
                  <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span>{paymentError}</span>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-4 flex gap-2 border-t pt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setActiveTab("pos")}
                    disabled={isProcessingPayment}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Back to Cart
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => {}}
                    disabled={currentCart.length === 0 || isProcessingPayment}
                  >
                    {isProcessingPayment ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Process Payment
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Order Summary */}
          <div className="w-full lg:w-1/3 flex flex-col border-l border-border bg-card">
            {/* Order Summary Header */}
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold">Order Summary</h3>
              <p className="text-sm text-muted-foreground">{currentCart.length} item{currentCart.length !== 1 ? "s" : ""}</p>
            </div>

            {/* Totals */}
            <div className="p-4 space-y-3 border-b border-border">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <CurrencyDisplay amount={totals.subtotal} showSymbol={true} smartDecimals={true} className="font-medium" />
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount</span>
                  <CurrencyDisplay amount={totals.discountAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
                </div>
              )}

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax (12%)</span>
                <CurrencyDisplay amount={totals.taxAmount} showSymbol={true} smartDecimals={true} className="font-medium" />
              </div>

              <Separator />

              <div className="flex justify-between text-lg font-semibold">
                <span>Total</span>
                <CurrencyDisplay amount={totals.totalAmount} showSymbol={true} smartDecimals={true} />
              </div>
            </div>

            {/* Register Status */}
            <div className="p-4 border-b border-border">
              <h4 className="font-medium mb-2">Register Status</h4>
              <div className="space-y-2 text-sm">
                {openRegisterState ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Register</span>
                      <span className="font-medium">{openRegisterState.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current Cash</span>
                      <CurrencyDisplay amount={openRegisterState.currentCash} showSymbol={true} smartDecimals={true} className="font-medium" />
                    </div>
                    <Badge variant="success" className="w-full justify-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                      Open
                    </Badge>
                  </>
                ) : registers.length > 0 ? (
                  <>
                    <p className="text-muted-foreground text-center py-2">No register open</p>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => openRegister?.(registers[0].id, 0, currentUser?.id || "", currentUser?.name || "")}>
                      Open Register
                    </Button>
                  </>
                ) : (
                  <p className="text-muted-foreground text-center py-2">No registers configured</p>
                )}
              </div>
            </div>

            {/* Offline Queue Status */}
            {offlineQueue.length > 0 && (
              <div className="p-4 border-b border-border">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  Offline Queue
                </h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pending</span>
                    <span>{offlineQueue.filter((i) => i.status === "pending").length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Conflicts</span>
                    <span className="text-destructive">{offlineQueue.filter((i) => i.status === "conflict").length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Synced</span>
                    <span className="text-green-600">{offlineQueue.filter((i) => i.status === "synced").length}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Simulated Badge */}
            <div className="p-4">
              <SimulatedBadge feature="POS System" inline={true} size="sm" />
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ConflictReviewModal
        open={showConflictModal}
        onOpenChange={handleConflictResolved}
        queueItemId={conflictQueueItemId}
      />

      <DiscountApprovalModal
        open={showDiscountApproval}
        onOpenChange={(open) => { if (!open) { setShowDiscountApproval(false); setDiscountApprovalData(null); } }}
        discountData={discountApprovalData}
        onApprove={handleDiscountApproved}
        onReject={handleDiscountRejected}
      />

      <ReceiptPreviewModal
        open={showReceipt}
        onOpenChange={(open) => { if (!open) { setShowReceipt(false); setLastOrder(null); } }}
        order={lastOrder}
        onPrint={handlePrintReceipt}
      />
    </>
  );
}