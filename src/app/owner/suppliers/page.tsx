"use client";

import { SupplierTable } from "@/components/owner/suppliers/SupplierTable";
import { SupplierDialog } from "@/components/owner/suppliers/SupplierDialog";
import { useState } from "react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import type { Supplier } from "@/types/entities";

export default function SuppliersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | undefined>(undefined);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Suppliers</h1>
          <p className="text-muted-foreground">Manage supplier information and contacts</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
        </div>
      </div>

      <SupplierTable />

      {/* Add/Edit Supplier Dialog */}
      <SupplierDialog
        supplier={editingSupplier}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={() => {
          setEditingSupplier(undefined);
        }}
      />
    </div>
  );
}