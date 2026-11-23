"use client";

import * as React from "react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { POSOrder } from "@/types/entities";

interface ReceiptProps {
  order: POSOrder;
  className?: string;
  isPrint?: boolean;
}

export function Receipt({ order, className: _className, isPrint = false }: ReceiptProps) {
  const paymentsByMethod = order.payments.reduce((acc, p) => {
    acc[p.method] = (acc[p.method] || 0) + p.amount;
    return acc;
  }, {} as Record<string, number>);

  const baseStyle = isPrint
    ? "font-mono text-sm leading-tight max-w-xs mx-auto"
    : "font-mono text-sm max-w-xs mx-auto p-6 bg-white";

  return (
    <div className={baseStyle}>
      {/* Header */}
      <div className="text-center mb-4">
        <div className="text-xl font-bold mb-1">Rolando Construction Supply</div>
        <div className="text-xs text-gray-500">Construction Materials & Hardware</div>
        <div className="text-xs text-gray-500">123 Rizal St., Manila, Philippines</div>
        <div className="text-xs text-gray-500">VAT Reg: 123-456-789-000</div>
      </div>

      <hr className="border-t border-gray-300 my-3" />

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

      <hr className="border-t border-gray-300 my-3" />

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
              <div className="grid grid-cols-12 gap-1 text-xs text-gray-500 pl-2">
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

      <hr className="border-t border-gray-300 my-3" />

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
        <hr className="border-t border-gray-300 my-1" />
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>{formatCurrency(order.totalAmount)}</span>
        </div>
      </div>

      <hr className="border-t border-gray-300 my-3" />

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
          <hr className="border-t border-gray-300 my-1" />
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
        <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-center text-xs text-yellow-800 mb-3">
          ⚠ OFFLINE TRANSACTION - Pending Synchronization
        </div>
      )}

      <hr className="border-t border-gray-300 my-3" />

      {/* Footer */}
      <div className="text-center text-xs text-gray-500 space-y-1">
        <div>{order.posSettings?.footerMessage || "Thank you for shopping at RCS!"}</div>
        <div>This is a prototype receipt.</div>
        <div className="text-red-600 font-medium">NOT BIR-COMPLIANT - For demonstration only</div>
        <div>ID: {order.id.slice(-8).toUpperCase()}</div>
      </div>
    </div>
  );
}

export default Receipt;