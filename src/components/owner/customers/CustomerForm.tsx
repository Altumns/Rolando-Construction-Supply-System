"use client";

import * as React from "react";
import { User, Mail, CreditCard, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { Badge } from "@/components/ui/badge";
import { Customer, CustomerAddress, PaymentMethod } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface CustomerFormProps {
  customer?: Customer | null;
  onSave: (customer: Omit<Customer, "id" | "createdAt" | "updatedAt" | "totalOrders" | "totalSpent" | "lastOrderAt" | "creditUsed" | "addresses" | "isGuest"> & { id?: string; addresses?: CustomerAddress[]; isGuest?: boolean }) => void;
  onCancel: () => void;
  isEditing?: boolean;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank-transfer", label: "Bank Transfer" },
  { value: "cod", label: "Cash on Delivery" },
  { value: "cop", label: "Collect on Pickup" },
  { value: "card", label: "Card" },
  { value: "check", label: "Check" },
  { value: "other", label: "Other" },
];

export function CustomerForm({
  customer,
  onSave,
  onCancel,
  isEditing = false,
}: CustomerFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [formData, setFormData] = React.useState({
    name: customer?.name || "",
    email: customer?.email || "",
    phone: customer?.phone || "",
    status: customer?.status || "active",
    creditLimit: customer?.creditLimit ?? 0,
    preferredPaymentMethod: customer?.preferredPaymentMethod || "cash",
    notificationPreferences: {
      email: customer?.notificationPreferences?.email ?? true,
      sms: customer?.notificationPreferences?.sms ?? true,
      push: customer?.notificationPreferences?.push ?? false,
      orderUpdates: customer?.notificationPreferences?.orderUpdates ?? true,
      promotions: customer?.notificationPreferences?.promotions ?? false,
    },
  });

  const handleChange = <K extends keyof typeof formData>(field: K, value: (typeof formData)[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = <K extends keyof typeof formData.notificationPreferences>(
    parent: "notificationPreferences",
    field: K,
    value: boolean
  ) => {
    setFormData((prev) => ({
      ...prev,
      [parent]: { ...prev[parent], [field]: value },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast({ title: "Error", description: "Customer name is required", variant: "destructive" });
      return;
    }
    if (!formData.phone.trim()) {
      toast({ title: "Error", description: "Phone number is required", variant: "destructive" });
      return;
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast({ title: "Error", description: "Invalid email format", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      onSave({
        ...formData,
        id: customer?.id,
        addresses: customer?.addresses || [],
        isGuest: customer?.isGuest || false,
      });
      toast({ title: "Success", description: "Customer saved successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to save customer", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-6 bg-card border border-border rounded-lg max-w-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          {customer ? (isEditing ? "Edit Customer" : "Customer Details") : "Add New Customer"}
        </h2>
        {!isEditing && customer && (
          <div className="flex items-center gap-2">
            {customer.isGuest && (
              <Badge variant="secondary" className="gap-1">
                <User className="h-3 w-3" />
                Guest Customer
              </Badge>
            )}
            <SimulatedBadge feature="Customer Management" inline size="sm" />
          </div>
        )}
      </div>

      <Separator className="mb-4" />

      {/* Basic Info */}
      <div className="space-y-4">
        <h3 className="font-medium text-lg flex items-center gap-2">
          <User className="h-5 w-5" />
          Basic Information
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="Juan Dela Cruz"
              disabled={!isEditing}
              required
            />
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="juan@example.com"
              disabled={!isEditing}
            />
          </div>

          <div>
            <Label htmlFor="phone">Phone *</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              placeholder="09XX-XXX-XXXX"
              disabled={!isEditing}
              required
            />
          </div>

          <div>
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(v) => handleChange("status", v as "active" | "inactive")} disabled={!isEditing}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Credit Settings */}
      <div className="space-y-4 pt-4 border-t">
        <h3 className="font-medium text-lg flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Credit Settings
        </h3>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <Label htmlFor="creditLimit">Credit Limit</Label>
            <Input
              id="creditLimit"
              type="number"
              min="0"
              step="100"
              value={formData.creditLimit}
              onChange={(e) => handleChange("creditLimit", parseFloat(e.target.value) || 0)}
              placeholder="0"
              disabled={!isEditing}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Maximum credit this customer can use. Set to 0 for no credit.
            </p>
          </div>

          {customer && !customer.isGuest && (
            <div className="flex items-center justify-center md:justify-start">
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Credit Used</p>
                <CurrencyDisplay amount={customer.creditUsed} className="text-2xl font-bold" />
                <p className="text-xs text-muted-foreground mt-1">
                  of <CurrencyDisplay amount={customer.creditLimit} />
                </p>
                {customer.creditLimit > 0 && (
                  <div className="mt-2 h-2 bg-muted-foreground/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, (customer.creditUsed / customer.creditLimit) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="preferredPaymentMethod">Preferred Payment Method</Label>
          <Select
            value={formData.preferredPaymentMethod}
            onValueChange={(v) => handleChange("preferredPaymentMethod", v as PaymentMethod)}
            disabled={!isEditing}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select payment method" />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((method) => (
                <SelectItem key={method.value} value={method.value}>
                  {method.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="space-y-4 pt-4 border-t">
        <h3 className="font-medium text-lg flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Notification Preferences
        </h3>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {([
            { key: "email", label: "Email Notifications" },
            { key: "sms", label: "SMS Notifications" },
            { key: "push", label: "Push Notifications" },
            { key: "orderUpdates", label: "Order Updates" },
            { key: "promotions", label: "Promotional Offers" },
          ] as const).map(({ key, label }) => (
            <div key={key} className="flex items-center gap-2">
              <Checkbox
                id={`notif-${key}`}
                checked={Boolean(formData.notificationPreferences[key])}
                onCheckedChange={(checked: boolean) => handleNestedChange("notificationPreferences", key, checked)}
                disabled={!isEditing}
              />
              <Label htmlFor={`notif-${key}`} className="text-sm font-normal cursor-pointer">
                {label}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* Notes removed - not in Customer type */}

      {/* Summary for existing customers */}
      {customer && !isEditing && (
        <div className="pt-4 border-t space-y-3">
          <h3 className="font-medium">Summary</h3>
          <div className="grid gap-4 md:grid-cols-4 text-center">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Total Orders</p>
              <p className="text-2xl font-bold">{customer.totalOrders}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Total Spent</p>
              <CurrencyDisplay amount={customer.totalSpent} className="text-2xl font-bold" />
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Last Order</p>
              <p className="text-sm font-medium">
                {customer.lastOrderAt ? new Date(customer.lastOrderAt).toLocaleDateString() : "Never"}
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Customer Since</p>
              <p className="text-sm font-medium">
                {new Date(customer.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        {isEditing && (
          <Button type="submit" disabled={isSubmitting} className="gap-2">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Save Customer
              </>
            )}
          </Button>
        )}
      </div>
    </form>
  );
}