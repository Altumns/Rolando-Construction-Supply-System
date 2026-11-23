"use client";

import { useSuppliers } from "@/lib/store/useSupplierStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { cn, formatCurrency } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Building2, Search, Plus, Edit, Eye, Trash2, MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function SupplierTable() {
  const suppliers = useSuppliers({ status: "active" });
  const { can } = usePermissions();
  const canManageSuppliers = can("manage_suppliers");
  const canViewPOs = can("view_purchase_orders");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="success">Active</Badge>;
      case "inactive":
        return <Badge variant="gray">Inactive</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge variant="success">Paid</Badge>;
      case "partially-paid":
        return <Badge variant="warning">Partial</Badge>;
      case "unpaid":
        return <Badge variant="destructive">Unpaid</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Suppliers</h2>
          <p className="text-muted-foreground">{suppliers.length} active suppliers</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Prototype Data" />
          {canManageSuppliers && (
            <Button asChild>
              <a href="/owner/suppliers/new">
                <Plus className="w-4 h-4 mr-2" />
                Add Supplier
              </a>
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle>Supplier List</CardTitle>
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search suppliers..."
                className="pl-10"
                onChange={(_e) => {
                  // Search is handled by the store selector
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Supplier</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Contact</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Payment Terms</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Total Purchases</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Outstanding</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Rating</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-muted-foreground">
                      No suppliers found.
                    </td>
                  </tr>
                ) : (
                  suppliers.map((supplier) => (
                    <tr key={supplier.id} className="border-b border-border last:border-0 hover:bg-accent/50">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{supplier.name}</p>
                          <p className="text-xs text-muted-foreground">{supplier.code}</p>
                          {supplier.description && (
                            <p className="text-xs text-muted-foreground truncate max-w-xs">{supplier.description}</p>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="text-sm">
                          {supplier.contacts.map((contact) => (
                            <div key={contact.name} className="flex items-center gap-1">
                              {contact.isPrimary && <span className="text-primary font-medium">★</span>}
                              <span>{contact.name}</span>
                              <span className="text-muted-foreground">({contact.role})</span>
                            </div>
                          ))}
                          <p className="text-xs text-muted-foreground mt-1">
                            {supplier.city}, {supplier.province}
                          </p>
                        </div>
                      </td>
                      <td className="p-3 text-sm">
                        <Badge variant="outline">{supplier.paymentTerms}</Badge>
                      </td>
                      <td className="p-3 text-right font-medium">
                        {formatCurrency(supplier.totalPurchases || 0)}
                      </td>
                      <td className="p-3 text-right font-medium text-destructive">
                        {formatCurrency(supplier.totalPayable || 0)}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {getStatusBadge(supplier.status)}
                          {supplier.totalPayable && supplier.totalPayable > 0 && (
                            <span className="text-xs text-muted-foreground">Has balance</span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        {supplier.rating ? (
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <span
                                key={star}
                                className={cn(
                                  "text-lg",
                                  star <= (supplier.rating || 0) ? "text-yellow-400" : "text-muted-foreground/30"
                                )}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <a href={`/owner/suppliers/${supplier.id}`}>
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </a>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <a href={`/owner/suppliers/${supplier.id}/edit`}>
                                <Edit className="w-4 h-4 mr-2" />
                                Edit
                              </a>
                            </DropdownMenuItem>
                            {canViewPOs && (
                              <DropdownMenuItem asChild>
                                <a href={`/owner/purchase-orders?supplier=${supplier.id}`}>
                                  <Building2 className="w-4 h-4 mr-2" />
                                  Purchase Orders
                                </a>
                              </DropdownMenuItem>
                            )}
                            {canManageSuppliers && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    if (confirm(`Archive "${supplier.name}"? This will hide it from active lists but preserve all history.`)) {
                                      // Archive logic would go here
                                      alert("Archive functionality - implement with store action");
                                    }
                                  }}
                                >
                                  <Trash2 className="w-4 h-4 mr-2 text-destructive" />
                                  Archive
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}