"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CustomerFilters } from "@/components/owner/customers/CustomerFilters";
import { CustomerTableWrapper } from "@/components/owner/customers/CustomerTable";
import { CustomerDetailModal } from "@/components/owner/customers/CustomerDetailModal";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Customer, AssistantCustomer } from "@/components/owner/customers/CustomerTable";

export default function AssistantCustomersPage() {
  const { getCustomersForAssistant, getCustomerForAssistant } = useCustomerStore();
  const { toast } = useToast();

  const [filters, setFilters] = React.useState({
    search: "",
    status: "" as "active" | "inactive" | "",
    hasOrders: false,
    startDate: "",
    endDate: "",
  });

  const [selectedCustomer, setSelectedCustomer] = React.useState<AssistantCustomer | null>(null);
  const [showDetail, setShowDetail] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);

  // Filter customers - assistant only sees permitted fields
  const allCustomers = React.useMemo(() => {
    return getCustomersForAssistant();
  }, [getCustomersForAssistant]);

  const filteredCustomers = React.useMemo(() => {
    let result = allCustomers;
    if (filters.search) {
      const query = filters.search.toLowerCase();
      result = result.filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query) ||
        c.phone.includes(query)
      );
    }
    if (filters.status) {
      result = result.filter(c => c.status === filters.status);
    }
    if (filters.hasOrders) {
      result = result.filter(c => c.totalOrders > 0);
    }
    // Note: startDate/endDate filtering would need createdAt which is not available for assistant
    return result;
  }, [allCustomers, filters]);

  // Stats (only for display, no financial data)
  const stats = React.useMemo(() => {
    const active = filteredCustomers.filter(c => c.status === "active").length;
    const withOrders = filteredCustomers.filter(c => c.totalOrders > 0).length;
    return { active, withOrders, total: filteredCustomers.length };
  }, [filteredCustomers]);

  const handleFiltersChange = (newFilters: {
    search?: string;
    status?: "active" | "inactive" | "";
    hasOrders?: boolean;
    startDate?: string;
    endDate?: string;
  }) => {
    setFilters({
      search: newFilters.search || "",
      status: newFilters.status || "",
      hasOrders: newFilters.hasOrders || false,
      startDate: newFilters.startDate || "",
      endDate: newFilters.endDate || "",
    });
  };

  const handleViewCustomer = (customer: ReturnType<typeof getCustomersForAssistant>[0]) => {
    // Get full customer data for detail view (still restricted)
    const fullCustomer = getCustomerForAssistant(customer.id);
    if (fullCustomer) {
      setSelectedCustomer(fullCustomer);
      setShowDetail(true);
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      toast({ title: "Refreshed", description: "Customer data refreshed" });
    }, 500);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Customer Lookup</h1>
          <p className="text-muted-foreground">
            View customer profiles, addresses, and order history (read-only)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimulatedBadge feature="Customer Lookup" inline size="sm" />
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading} className="gap-1">
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">Total Customers</p>
            <p className="text-xl font-bold tabular-nums">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">Active</p>
            <p className="text-xl font-bold tabular-nums text-green-600">{stats.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">With Orders</p>
            <p className="text-xl font-bold tabular-nums">{stats.withOrders}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="text-sm text-muted-foreground">Access Level</p>
            <p className="text-xl font-bold tabular-nums text-primary">Read Only</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <CustomerFilters
        mode="assistant"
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
            customers={filteredCustomers as (Customer | AssistantCustomer)[]}
            mode="assistant"
            isLoading={isLoading}
            onCustomerClick={handleViewCustomer}
            initialPageSize={15}
          />
        </CardContent>
      </Card>

      {/* Customer Detail Modal */}
      {showDetail && (
        <CustomerDetailModal
          customer={selectedCustomer}
          open={showDetail}
          onClose={() => { setShowDetail(false); setSelectedCustomer(null); }}
          mode="assistant"
        />
      )}
    </div>
  );
}