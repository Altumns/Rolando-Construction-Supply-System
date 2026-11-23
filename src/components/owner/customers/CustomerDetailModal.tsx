"use client";

import * as React from "react";
import { X, MapPin, Package, CreditCard, History, User, Mail, Phone, AlertTriangle, Trash2, Edit2, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Customer, CustomerAddress } from "@/types/entities";

// Assistant-safe customer type (omits financial fields)
type AssistantCustomer = Omit<Customer, "totalSpent" | "creditLimit" | "creditUsed" | "notificationPreferences" | "isGuest" | "createdAt" | "updatedAt">;
type ModalCustomer = Customer | AssistantCustomer;
import { useToast } from "@/components/ui/use-toast";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { AddressForm } from "./AddressForm";
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import { usePOSStore } from "@/lib/store/usePOSStore";

const STATUS_BADGE_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  completed: "success",
  "pending-sync": "warning",
  voided: "destructive",
  refunded: "secondary",
  pending: "warning",
  approved: "success",
  preparing: "default",
  ready: "success",
  delivered: "success",
  cancelled: "destructive",
};

interface CustomerDetailModalProps {
  customer: ModalCustomer | null;
  open: boolean;
  onClose: () => void;
  mode: "owner" | "assistant";
}

export function CustomerDetailModal({
  customer,
  open,
  onClose,
  mode,
}: CustomerDetailModalProps) {
  const { toast } = useToast();
  const { updateCustomer, deleteCustomer, addAddress, updateAddress, removeAddress, getPurchaseHistory } = useCustomerStore();
  const { getOrder: _getOrder, getOrders: getPOSOrders } = usePOSStore();

  const [activeTab, setActiveTab] = React.useState("profile");
  const [isEditing, setIsEditing] = React.useState(false);
  const [editingAddress, setEditingAddress] = React.useState<CustomerAddress | null>(null);
  const [showAddAddress, setShowAddAddress] = React.useState(false);
  const [_isSubmitting, setIsSubmitting] = React.useState(false);
  const [expandedAddressId, setExpandedAddressId] = React.useState<string | null>(null);

  // Get purchase history from store
  const purchaseHistory = React.useMemo(() => {
    return customer ? getPurchaseHistory(customer.id) : [];
  }, [customer, getPurchaseHistory]);

  // Transform purchase history for display (Purchase History tab)
  const transformedPurchases = React.useMemo(() => {
    return purchaseHistory.map((order) => {
      const isPOS = "registerId" in order; // POSOrder has registerId, OnlineOrder doesn't
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        source: isPOS ? "pos" as const : "online" as const,
        date: order.createdAt,
        itemCount: order.items.length,
        amount: order.totalAmount,
        orderId: order.id,
      };
    });
  }, [purchaseHistory]);

  // Get actual POS orders for Order History tab (has full order details like items, status, etc.)
  const recentSales = React.useMemo(() => {
    if (!customer) return [];
    const posOrders = getPOSOrders().filter(
      (o) => o.customerId === customer.id && o.status === "completed" && !o.isOffline
    );
    return posOrders
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);
  }, [customer, getPOSOrders]);

  if (!open || !customer) return null;

  const handleSaveCustomer = (data: Partial<Customer> & { id?: string }) => {
    setIsSubmitting(true);
    try {
      if (customer.id) {
        updateCustomer(customer.id, data);
      }
      setIsEditing(false);
      toast({ title: "Success", description: "Customer updated successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to update customer", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveAddress = (addressData: Omit<CustomerAddress, "id"> & { id?: string }) => {
    setIsSubmitting(true);
    try {
      if (addressData.id) {
        updateAddress(customer.id, addressData.id, addressData);
      } else {
        addAddress(customer.id, addressData);
      }
      setEditingAddress(null);
      setShowAddAddress(false);
      toast({ title: "Success", description: "Address saved successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to save address", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAddress = (addressId: string) => {
    if (confirm("Are you sure you want to delete this address?")) {
      try {
        removeAddress(customer.id, addressId);
        toast({ title: "Success", description: "Address deleted" });
      } catch {
        toast({ title: "Error", description: "Failed to delete address", variant: "destructive" });
      }
    }
  };

  const handleDeleteCustomer = () => {
    if (confirm(`Are you sure you want to delete ${customer.name}? This action cannot be undone.`)) {
      try {
        deleteCustomer(customer.id);
        onClose();
        toast({ title: "Success", description: "Customer deleted" });
      } catch {
        toast({ title: "Error", description: "Failed to delete customer", variant: "destructive" });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
              {customer.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-semibold">{customer.name}</h2>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {"isGuest" in customer && customer.isGuest && (
                  <Badge variant="secondary" className="gap-1">
                    <User className="h-3 w-3" />
                    Guest
                  </Badge>
                )}
                <Badge variant={customer.status === "active" ? "success" : "secondary"}>
                  {customer.status}
                </Badge>
                <SimulatedBadge feature="Customer Details" inline size="sm" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {mode === "owner" && !isEditing && (
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="gap-1">
                <Edit2 className="h-4 w-4" />
                Edit
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="border-b border-border">
          <TabsList className="p-4 bg-muted/50">
            <TabsTrigger value="profile" className="gap-1">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="addresses" className="gap-1">
              <MapPin className="h-4 w-4" />
              Addresses ({customer.addresses.length})
            </TabsTrigger>
            <TabsTrigger value="purchases" className="gap-1">
              <Package className="h-4 w-4" />
              Purchase History ({purchaseHistory.length})
            </TabsTrigger>
            <TabsTrigger value="orders" className="gap-1">
              <History className="h-4 w-4" />
              Order History
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="p-4 overflow-y-auto flex-1">
            {isEditing ? (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      defaultValue={customer.name}
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      onBlur={(e) => handleSaveCustomer({ name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input
                      type="email"
                      defaultValue={customer.email}
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      onBlur={(e) => handleSaveCustomer({ email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Phone *</label>
                    <input
                      type="tel"
                      defaultValue={customer.phone}
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      onBlur={(e) => handleSaveCustomer({ phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Status</label>
                    <select
                      defaultValue={customer.status}
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      onChange={(e) => handleSaveCustomer({ status: e.target.value as "active" | "inactive" })}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {"creditLimit" in customer && (
                    <div>
                      <label className="block text-sm font-medium mb-1">Credit Limit</label>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        defaultValue={customer.creditLimit}
                        className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                        onBlur={(e) => handleSaveCustomer({ creditLimit: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium mb-1">Preferred Payment</label>
                    <select
                      defaultValue={customer.preferredPaymentMethod || "cash"}
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      onChange={(e) => handleSaveCustomer({ preferredPaymentMethod: e.target.value as "cash" | "gcash" | "maya" | "bank-transfer" | "cod" | "cop" | "card" | "check" | "other" })}
                    >
                      <option value="cash">Cash</option>
                      <option value="gcash">GCash</option>
                      <option value="maya">Maya</option>
                      <option value="bank-transfer">Bank Transfer</option>
                      <option value="cod">Cash on Delivery</option>
                      <option value="cop">Collect on Pickup</option>
                      <option value="card">Card</option>
                      <option value="check">Check</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                  <Button variant="secondary" onClick={() => setIsEditing(false)}>Done</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Contact Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{customer.email || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Phone</p>
                      <p className="font-medium">{customer.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Preferred Payment</p>
                      <p className="font-medium capitalize">{customer.preferredPaymentMethod?.replace("-", " ") || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Badge variant={customer.status === "active" ? "success" : "secondary"} className="h-10 w-auto px-3">
                        {customer.status}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <p className="font-medium capitalize">{customer.status}</p>
                    </div>
                  </div>
                </div>

                {/* Credit Info - Owner only */}
                {mode === "owner" && "creditLimit" in customer && customer.creditLimit > 0 && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                        <div>
                          <p className="font-medium text-amber-800">Credit Account</p>
                          <p className="text-sm text-amber-700">
                            Credit Limit: <CurrencyDisplay amount={customer.creditLimit} />
                            {"creditUsed" in customer && customer.creditUsed > 0 && (
                              <> | Used: <CurrencyDisplay amount={customer.creditUsed} className="font-bold" /></>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="w-48 h-2 bg-amber-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-600 rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, (("creditUsed" in customer ? customer.creditUsed : 0) / customer.creditLimit) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="p-4 bg-muted/50 rounded-lg text-center">
                    <p className="text-sm text-muted-foreground">Total Orders</p>
                    <p className="text-3xl font-bold">{customer.totalOrders}</p>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg text-center">
                    <p className="text-sm text-muted-foreground">Total Spent</p>
                    <CurrencyDisplay amount={"totalSpent" in customer ? customer.totalSpent : 0} className="text-3xl font-bold" />
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg text-center">
                    <p className="text-sm text-muted-foreground">Last Order</p>
                    <p className="font-medium">
                      {customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "Never"}
                    </p>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg text-center">
                    <p className="text-sm text-muted-foreground">Customer Since</p>
                    <p className="font-medium">{"createdAt" in customer ? formatDate(customer.createdAt) : "—"}</p>
                  </div>
                </div>

                {/* Notification Preferences - Owner only */}
                {mode === "owner" && "notificationPreferences" in customer && (
                  <div className="pt-4 border-t">
                    <h3 className="font-medium mb-3">Notification Preferences</h3>
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {[
                        { key: "email", label: "Email", icon: Mail },
                        { key: "sms", label: "SMS", icon: Phone },
                        { key: "push", label: "Push", icon: AlertTriangle },
                        { key: "orderUpdates", label: "Order Updates", icon: Package },
                        { key: "promotions", label: "Promotions", icon: CreditCard },
                      ].map(({ key, label, icon: Icon }) => (
                        <div key={key} className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                          <Icon className="h-5 w-5 text-muted-foreground" />
                          <span className="capitalize">{label}</span>
                          <Badge variant={customer.notificationPreferences[key as keyof typeof customer.notificationPreferences] ? "success" : "secondary"} className="ml-auto">
                            {customer.notificationPreferences[key as keyof typeof customer.notificationPreferences] ? "On" : "Off"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {mode === "owner" && (
                  <div className="pt-4 border-t flex justify-end">
                    <Button variant="outline" onClick={() => setIsEditing(true)} className="gap-1">
                      <Edit2 className="h-4 w-4" />
                      Edit Profile
                    </Button>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Addresses Tab */}
          <TabsContent value="addresses" className="p-4 overflow-y-auto flex-1">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium">Saved Addresses</h3>
              {mode === "owner" && (
                <Button size="sm" onClick={() => setShowAddAddress(true)} className="gap-1">
                  <Plus className="h-4 w-4" />
                  Add Address
                </Button>
              )}
            </div>

            {showAddAddress && (
              <AddressForm
                onSave={handleSaveAddress}
                onCancel={() => setShowAddAddress(false)}
                isEditing
              />
            )}

            {customer.addresses.length === 0 && !showAddAddress && (
              <div className="py-12 text-center">
                <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h4 className="text-lg font-medium text-muted-foreground">No addresses saved</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {mode === "owner" ? "Add an address to enable delivery options" : "Addresses will appear here when added"}
                </p>
                {mode === "owner" && (
                  <Button className="mt-4" onClick={() => setShowAddAddress(true)} size="sm">
                    Add First Address
                  </Button>
                )}
              </div>
            )}

            <div className="space-y-3">
              {customer.addresses.map((address) => (
                <div
                  key={address.id}
                  className="border border-border rounded-lg overflow-hidden"
                >
                  <Button
                    variant="ghost"
                    className="w-full justify-start p-3 gap-3"
                    onClick={() => setExpandedAddressId(expandedAddressId === address.id ? null : address.id)}
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{address.label}</span>
                        {address.isDefault && (
                          <Badge variant="success" className="text-xs">Default</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {address.addressLine1}
                        {address.addressLine2 && `, ${address.addressLine2}`}
                        {`, ${address.city}, ${address.province}`}
                        {address.postalCode && ` ${address.postalCode}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {expandedAddressId === address.id ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </Button>

                  {expandedAddressId === address.id && (
                    <div className="px-6 pb-4 border-t border-border space-y-4">
                      <div className="grid gap-2 md:grid-cols-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Recipient: </span>
                          <span className="font-medium">{address.recipientName}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Phone: </span>
                          <a href={`tel:${address.phone}`} className="font-medium hover:underline">{address.phone}</a>
                        </div>
                        {address.landmark && (
                          <div className="md:col-span-2">
                            <span className="text-muted-foreground">Landmark: </span>
                            <span>{address.landmark}</span>
                          </div>
                        )}
                        {address.deliveryInstructions && (
                          <div className="md:col-span-2">
                            <span className="text-muted-foreground">Instructions: </span>
                            <span>{address.deliveryInstructions}</span>
                          </div>
                        )}
                      </div>

                      {mode === "owner" && (
                        <div className="flex justify-end gap-2 pt-2 border-t">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingAddress(address)}
                            className="gap-1"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteAddress(address.id!)}
                            className="text-destructive gap-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {editingAddress && editingAddress.id === address.id && (
                    <AddressForm
                      address={address}
                      onSave={handleSaveAddress}
                      onCancel={() => setEditingAddress(null)}
                      isEditing
                    />
                  )}
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Purchase History Tab */}
          <TabsContent value="purchases" className="p-4 overflow-y-auto flex-1">
            <div className="space-y-4">
              {transformedPurchases.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h4 className="text-lg font-medium text-muted-foreground">No purchase history</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Purchases will appear here when the customer makes orders
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transformedPurchases
                    .slice()
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((purchase) => (
                      <div
                        key={purchase.id}
                        className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                              <Package className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-medium">{purchase.orderNumber}</p>
                              <p className="text-sm text-muted-foreground">
                                {formatDateTime(purchase.date)} • {purchase.itemCount} items
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <CurrencyDisplay amount={purchase.amount} className="text-lg font-bold" />
                            <Badge variant={purchase.source === "pos" ? "default" : "secondary"} className="ml-2 text-xs">
                              {purchase.source === "pos" ? "POS" : "Online"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Order History Tab */}
          <TabsContent value="orders" className="p-4 overflow-y-auto flex-1">
            <div className="space-y-4">
              {recentSales.length === 0 ? (
                <div className="py-12 text-center">
                  <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h4 className="text-lg font-medium text-muted-foreground">No order history</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Orders will appear here when the customer places orders
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentSales.map((sale) => (
                    <div
                      key={sale.id}
                      className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <Package className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium">{sale.orderNumber}</p>
                            <p className="text-sm text-muted-foreground">
                              {formatDateTime(sale.createdAt)} • {sale.items.length} items
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <CurrencyDisplay amount={sale.totalAmount} className="text-lg font-bold" />
                          <Badge variant={STATUS_BADGE_VARIANTS[sale.status] || "default"} className="ml-2 text-xs">
                            {sale.status.replace("-", " ")}
                          </Badge>
                        </div>
                      </div>
                      <div className="mt-3 ml-13 border-l-2 border-border pl-3 space-y-1">
                        {sale.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="flex justify-between text-sm">
                            <span className="text-muted-foreground truncate pr-2 max-w-xs">
                              {item.productName} × {item.quantity}
                            </span>
                            <CurrencyDisplay amount={item.lineTotal} />
                          </div>
                        ))}
                        {sale.items.length > 3 && (
                          <div className="text-sm text-muted-foreground">
                            +{sale.items.length - 3} more items
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

      {/* Footer Actions for Owner */}
      {mode === "owner" && !isEditing && (
        <div className="p-4 border-t border-border flex justify-end gap-2">
          <Button variant="outline" onClick={handleDeleteCustomer} className="text-destructive border-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4 mr-1" />
            Delete Customer
          </Button>
        </div>
      )}
    </div>
    </div>
  );
}