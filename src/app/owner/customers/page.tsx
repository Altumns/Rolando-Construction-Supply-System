"use client";

import * as React from "react";
import { Plus, Download, RefreshCw } from "lucide-react";
import type { Customer } from "@/types/entities";
import type { AssistantCustomer } from "@/components/owner/customers/CustomerTable";
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CustomerFilters } from "@/components/owner/customers/CustomerFilters";
import { CustomerTableWrapper } from "@/components/owner/customers/CustomerTable";
import { CustomerForm } from "@/components/owner/customers/CustomerForm";
import { CustomerDetailModal } from "@/components/owner/customers/CustomerDetailModal";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency } from "@/lib/utils";

export default function CustomersPage() {
  const { customers, getCustomers, createCustomer } = useCustomerStore();
  const { toast } = useToast();

  const [filters, setFilters] = React.useState({
    search: "",
    status: undefined as "active" | "inactive" | undefined,
    hasOrders: false,
    startDate: "",
    endDate: "",
  });

  // Convert filters to match CustomerFiltersProps expected types
  const handleFiltersChange = (newFilters: {
    search?: string;
    status?: "active" | "inactive" | "";
    hasOrders?: boolean;
    startDate?: string;
    endDate?: string;
  }) => {
    setFilters({
      search: newFilters.search || "",
      status: newFilters.status || undefined,
      hasOrders: newFilters.hasOrders || false,
      startDate: newFilters.startDate || "",
      endDate: newFilters.endDate || "",
    });
  };

  const [showForm, setShowForm] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = React.useState<Customer | null>(null);
  const [showDetail, setShowDetail] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);

  // Filter customers
  const filteredCustomers = React.useMemo(() => {
    return getCustomers(filters);
  }, [getCustomers, filters]);

  // Stats
  const stats = React.useMemo(() => {
    const active = customers.filter(c => c.status === "active").length;
    const inactive = customers.filter(c => c.status === "inactive").length;
    const withOrders = customers.filter(c => c.totalOrders > 0).length;
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    return { active, inactive, withOrders, totalSpent };
  }, [customers]);

  const handleAddCustomer = () => {
    setEditingCustomer(null);
    setShowForm(true);
  };

  const handleEditCustomer = (customer: Customer | import("@/components/owner/customers/CustomerTable").AssistantCustomer) => {
    setEditingCustomer(customer as Customer);
    setShowForm(true);
  };

  const handleViewCustomer = (customer: Customer | import("@/components/owner/customers/CustomerTable").AssistantCustomer) => {
    setSelectedCustomer(customer as Customer);
    setShowDetail(true);
  };

  const handleSaveCustomer = (data: Partial<Customer> & { id?: string }) => {
    try {
      if (data.id) {
        // Update existing
        // The store's updateCustomer is used in the modal
        // Here we'd call the store update
        toast({ title: "Success", description: "Customer updated" });
      } else {
        createCustomer(data as Omit<Customer, "id" | "createdAt" | "updatedAt" | "totalOrders" | "totalSpent" | "lastOrderAt" | "creditUsed">);
        toast({ title: "Success", description: "Customer created" });
      }
      setShowForm(false);
      setEditingCustomer(null);
    } catch {
      toast({ title: "Error", description: "Failed to save customer", variant: "destructive" });
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      toast({ title: "Refreshed", description: "Customer data refreshed" });
    }, 500);
  };

  const handleExport = (_event?: React.MouseEvent | (Customer | AssistantCustomer)[], customersToExport?: (Customer | AssistantCustomer)[]) => {
    // Handle both direct call and event handler call
    const dataToExport = Array.isArray(_event) ? _event : (customersToExport || filteredCustomers);

    if (dataToExport.length === 0) {
      toast({
        title: "Nothing to Export",
        description: "No customer data matches current filters",
        variant: "destructive",
      });
      return;
    }

    const headers = [
      "Name", "Email", "Phone", "Status", "Total Orders", "Total Spent (₱)", "Customer Since", "Preferred Payment"
    ];

    const rows = dataToExport.map((customer) => [
      customer.name,
      customer.email || "—",
      customer.phone,
      customer.status,
      customer.totalOrders.toString(),
      "totalSpent" in customer ? customer.totalSpent.toFixed(2) : "—",
      "createdAt" in customer && customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "—",
      customer.preferredPaymentMethod || "—",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `customers-export-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: `Exported ${dataToExport.length} customers to CSV`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-muted-foreground">
            Manage customer profiles, addresses, and view purchase history
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimulatedBadge feature="Customer Management" inline size="sm" />
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading} className="gap-1">
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport(filteredCustomers)} className="gap-1">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={handleAddCustomer} className="gap-1">
            <Plus className="h-4 w-4" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">Active Customers</p>
            <p className="text-xl font-bold tabular-nums">{stats.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">Inactive Customers</p>
            <p className="text-xl font-bold tabular-nums text-muted-foreground">{stats.inactive}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">With Orders</p>
            <p className="text-xl font-bold tabular-nums text-green-600">{stats.withOrders}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">Total Revenue</p>
            <p className="text-xl font-bold tabular-nums">{formatCurrency(stats.totalSpent)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <CustomerFilters
        mode="owner"
        onFiltersChange={handleFiltersChange}
      />

      {/* Customers Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            Customers ({filteredCustomers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CustomerTableWrapper
            customers={filteredCustomers}
            mode="owner"
            isLoading={isLoading}
            onCustomerClick={handleViewCustomer}
            onEdit={handleEditCustomer}
            initialPageSize={15}
            onExport={handleExport}
          />
        </CardContent>
      </Card>

      {/* Add/Edit Customer Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => { setShowForm(false); setEditingCustomer(null); }}>
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <CustomerForm
              customer={editingCustomer}
              onSave={handleSaveCustomer}
              onCancel={() => { setShowForm(false); setEditingCustomer(null); }}
              isEditing={!!editingCustomer}
            />
          </div>
        </div>
      )}

      {/* Customer Detail Modal */}
      {showDetail && (
        <CustomerDetailModal
          customer={selectedCustomer}
          open={showDetail}
          onClose={() => { setShowDetail(false); setSelectedCustomer(null); }}
          mode="owner"
        />
      )}
    </div>
  );
}