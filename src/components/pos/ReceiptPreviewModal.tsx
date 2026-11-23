"use client";

import * as React from "react";
import { Printer, Download, X, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { POSOrder } from "@/types/entities";

interface ReceiptPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: POSOrder | null;
  onPrint?: () => void;
  onDownloadPDF?: () => void;
}

export function ReceiptPreviewModal({
  open,
  onOpenChange,
  order,
  onPrint,
  onDownloadPDF,
}: ReceiptPreviewModalProps) {
  const [isPrinting, setIsPrinting] = React.useState(false);
  const [isDownloading, setIsDownloading] = React.useState(false);

  const handlePrint = async () => {
    if (!order || isPrinting) return;
    setIsPrinting(true);
    try {
      onPrint?.();
      // Trigger browser print
      window.print();
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!order || isDownloading) return;
    setIsDownloading(true);
    try {
      onDownloadPDF?.();
    } finally {
      setIsDownloading(false);
    }
  };

  if (!open || !order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] p-0">
        {/* Receipt Preview */}
        <div className="p-6 print:hidden">
          <DialogHeader className="border-b pb-4">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg">Receipt Preview</DialogTitle>
                <DialogDescription>Review before printing or downloading</DialogDescription>
              </div>
              <Badge variant={order.isOffline ? "warning" : "default"} className="text-xs">
                {order.isOffline ? "Offline - Pending Sync" : order.status}
              </Badge>
            </div>
          </DialogHeader>

          <div className="py-4">
            <ReceiptContent order={order} />
          </div>

          <DialogFooter className="border-t pt-4">
            <div className="w-full flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrint} disabled={isPrinting} className="flex-1">
                {isPrinting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Printing...
                  </>
                ) : (
                  <>
                    <Printer className="h-4 w-4 mr-2" />
                    Print
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadPDF} disabled={isDownloading} className="flex-1">
                {isDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </>
                )}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="flex-1">
                <X className="h-4 w-4 mr-2" />
                Close
              </Button>
            </div>
          </DialogFooter>
        </div>

        {/* Print-only Receipt */}
        <div className="hidden print:block p-4">
          <ReceiptContent order={order} isPrint={true} />
        </div>

        <SimulatedBadge feature="Receipt Generation" inline={true} size="sm" className="print:hidden mt-4 mx-auto" />
      </DialogContent>
    </Dialog>
  );
}

// Receipt Content Component (used for both preview and print)
function ReceiptContent({ order, isPrint = false }: { order: POSOrder; isPrint?: boolean }) {
  const baseClass = isPrint ? "font-mono text-sm leading-tight" : "font-mono text-sm";

  const paymentsByMethod: Record<string, number> = order.payments.reduce((acc, p) => {
    acc[p.method] = (acc[p.method] || 0) + p.amount;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className={cn(baseClass, "max-w-xs mx-auto")}>
      {/* Header */}
      <div className="text-center mb-4">
        <div className="text-xl font-bold mb-1">Rolando Construction Supply</div>
        <div className="text-xs text-muted-foreground">Construction Materials & Hardware</div>
        <div className="text-xs text-muted-foreground">123 Rizal St., Manila, Philippines</div>
        <div className="text-xs text-muted-foreground">VAT Reg: 123-456-789-000</div>
      </div>

      <Separator className="my-3" />

      {/* Order Info */}
      <div className="space-y-1 mb-3">
        <div className="flex justify-between">
          <span>POS Invoice</span>
          <span className="font-bold">{order.orderNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>Date</span>
          <span>{formatDateTime(order.createdAt)}</span>
        </div>
        <div className="flex justify-between">
          <span>Cashier</span>
          <span>{order.cashierName}</span>
        </div>
        <div className="flex justify-between">
          <span>Register</span>
          <span>{order.registerName}</span>
        </div>
        {order.customerName && (
          <div className="flex justify-between">
            <span>Customer</span>
            <span>{order.customerName}</span>
          </div>
        )}
      </div>

      <Separator className="my-3" />

      {/* Items */}
      <div className="mb-3">
        <div className="grid grid-cols-12 gap-1 text-xs mb-1">
          <span className="col-span-6 font-medium">Item</span>
          <span className="col-span-2 text-right font-medium">Qty</span>
          <span className="col-span-2 text-right font-medium">Price</span>
          <span className="col-span-2 text-right font-medium">Total</span>
        </div>
        {order.items.map((item) => (
          <div key={item.id} className="space-y-1">
            <div className="grid grid-cols-12 gap-1 text-xs">
              <span className="col-span-6 truncate">{item.productName}</span>
              <span className="col-span-2 text-right">{item.quantity}</span>
              <span className="col-span-2 text-right">{formatCurrency(item.unitPrice)}</span>
              <span className="col-span-2 text-right font-medium">{formatCurrency(item.lineTotal)}</span>
            </div>
            {item.variationName && item.variationName !== "default" && (
              <div className="grid grid-cols-12 gap-1 text-xs text-muted-foreground pl-2">
                <span className="col-span-6 truncate">{item.variationName}</span>
              </div>
            )}
            {(item.discountAmount > 0 || item.discountValue > 0) && (
              <div className="grid grid-cols-12 gap-1 text-xs text-green-600 pl-2">
                <span className="col-span-6">Disc: {item.discountType === "percentage" ? `${item.discountValue}%` : formatCurrency(item.discountValue)}</span>
                <span className="col-span-6 text-right">-{formatCurrency(item.discountAmount)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <Separator className="my-3" />

      {/* Totals */}
      <div className="space-y-1 mb-3">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatCurrency(order.subtotal)}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount ({order.discountType === "percentage" ? `${order.discountValue}%` : formatCurrency(order.discountValue)})</span>
            <span>-{formatCurrency(order.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>VAT (12%)</span>
          <span>{formatCurrency(order.taxAmount)}</span>
        </div>
        <Separator />
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>{formatCurrency(order.totalAmount)}</span>
        </div>
      </div>

      <Separator className="my-3" />

      {/* Payments */}
      <div className="mb-3">
        <div className="font-medium mb-1">Payment Details</div>
        <div className="space-y-1 text-xs">
          {Object.entries(paymentsByMethod).map(([method, amount]) => (
            <div key={method} className="flex justify-between">
              <span className="capitalize">{method.replace("_", " ")}</span>
              <span>{formatCurrency(amount)}</span>
            </div>
          ))}
          <Separator className="my-1" />
          <div className="flex justify-between">
            <span>Total Paid</span>
            <span className="font-medium">{formatCurrency(order.paidAmount)}</span>
          </div>
          {order.changeAmount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Change</span>
              <span>{formatCurrency(order.changeAmount)}</span>
            </div>
          )}
        </div>
      </div>

      {order.isOffline && (
        <div className="p-2 bg-amber-50 border border-amber-200 rounded text-center text-xs text-amber-800 mb-3">
          <AlertTriangle className="h-3 w-3 inline mr-1" />
          OFFLINE TRANSACTION - Pending Synchronization
        </div>
      )}

      <Separator className="my-3" />

      {/* Footer */}
      <div className="text-center text-xs text-muted-foreground space-y-1">
        <div>{order.posSettings?.footerMessage || "Thank you for shopping at RCS!"}</div>
        <div>This is a prototype receipt.</div>
        <div className="text-destructive font-medium">NOT BIR-COMPLIANT - For demonstration only</div>
        <div>ID: {order.id.slice(-8).toUpperCase()}</div>
      </div>
    </div>
  );
}

export default ReceiptPreviewModal;