"use client";

import { PurchaseOrderTable } from "@/components/owner/suppliers/PurchaseOrderTable";
import { PurchaseOrderDialog } from "@/components/owner/suppliers/PurchaseOrderDialog";
import { ReceiveItemsDialog } from "@/components/owner/suppliers/ReceiveItemsDialog";
import { useState } from "react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { useSupplierStore } from "@/lib/store/useSupplierStore";
import type { PurchaseOrder } from "@/types/entities";

export default function PurchaseOrdersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPO, setEditingPO] = useState<PurchaseOrder | undefined>(undefined);
  const [receivePO, setReceivePO] = useState<PurchaseOrder | undefined>(undefined);
  const { getPurchaseOrder } = useSupplierStore();

  const handleReceiveClick = (po: PurchaseOrder) => {
    const fullPO = getPurchaseOrder(po.id);
    if (fullPO) {
      setReceivePO(fullPO);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Purchase Orders</h1>
          <p className="text-muted-foreground">Create and manage purchase orders with suppliers</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      <PurchaseOrderTable onReceiveClick={handleReceiveClick} />

      {/* Create/Edit PO Dialog */}
      <PurchaseOrderDialog
        purchaseOrder={editingPO}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={() => {
          setEditingPO(undefined);
        }}
      />

      {/* Receive Items Dialog */}
      <ReceiveItemsDialog
        purchaseOrder={receivePO!}
        open={!!receivePO}
        onOpenChange={(open) => {
          if (!open) setReceivePO(undefined);
        }}
      />
    </div>
  );
}