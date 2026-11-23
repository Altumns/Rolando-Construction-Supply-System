"use client";

import { SupplierPaymentTable } from "@/components/owner/suppliers/SupplierPaymentTable";
import { SupplierPaymentDialog } from "@/components/owner/suppliers/SupplierPaymentDialog";
import { useState } from "react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { useSearchParams } from "next/navigation";
import type { SupplierPayment } from "@/types/entities";

export default function SupplierPaymentsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<SupplierPayment | undefined>(undefined);
  const searchParams = useSearchParams();
  const preselectedSupplierId = searchParams.get("supplier") || undefined;
  const preselectedPOId = searchParams.get("po") || undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Supplier Payments</h1>
          <p className="text-muted-foreground">Record and track payments to suppliers</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      <SupplierPaymentTable />

      {/* Record/Edit Payment Dialog */}
      <SupplierPaymentDialog
        payment={editingPayment}
        preselectedSupplierId={preselectedSupplierId}
        preselectedPOId={preselectedPOId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={() => {
          setEditingPayment(undefined);
        }}
      />
    </div>
  );
}