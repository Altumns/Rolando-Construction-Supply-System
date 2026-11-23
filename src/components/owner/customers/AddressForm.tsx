"use client";

import * as React from "react";
import { MapPin, Trash2, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { CustomerAddress } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";

interface AddressFormProps {
  address?: CustomerAddress | null;
  onSave: (address: Omit<CustomerAddress, "id"> & { id?: string }) => void;
  onCancel: () => void;
  isEditing?: boolean;
  isDefault?: boolean;
  onDelete?: () => void;
}

const PHILIPPINES_CITIES = [
  "Manila", "Quezon City", "Caloocan", "Davao City", "Cebu City",
  "Zamboanga City", "Taguig", "Antipolo", "Pasig", "Cagayan de Oro",
  "Las Piñas", "Bacoor", "General Santos", "Parañaque", "Dasmariñas",
  "Makati", "Bacolod", "Muntinlupa", "Iligan City", "Mandaluyong",
];

const PHILIPPINES_PROVINCES = [
  "Metro Manila", "Cebu", "Davao del Sur", "Cavite", "Laguna",
  "Batangas", "Rizal", "Pampanga", "Bulacan", "Pangasinan",
  "Iloilo", "Negros Occidental", "Quezon", "Nueva Ecija", "Tarlac",
];

export function AddressForm({
  address,
  onSave,
  onCancel,
  isEditing = false,
  isDefault = false,
  onDelete,
}: AddressFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [formData, setFormData] = React.useState({
    label: address?.label || "",
    recipientName: address?.recipientName || "",
    phone: address?.phone || "",
    addressLine1: address?.addressLine1 || "",
    addressLine2: address?.addressLine2 || "",
    city: address?.city || "",
    province: address?.province || "",
    postalCode: address?.postalCode || "",
    landmark: address?.landmark || "",
    isDefault: address?.isDefault ?? isDefault,
    deliveryInstructions: address?.deliveryInstructions || "",
  });

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.label.trim()) {
      toast({ title: "Error", description: "Address label is required", variant: "destructive" });
      return;
    }
    if (!formData.recipientName.trim()) {
      toast({ title: "Error", description: "Recipient name is required", variant: "destructive" });
      return;
    }
    if (!formData.phone.trim()) {
      toast({ title: "Error", description: "Phone number is required", variant: "destructive" });
      return;
    }
    if (!formData.addressLine1.trim()) {
      toast({ title: "Error", description: "Address line 1 is required", variant: "destructive" });
      return;
    }
    if (!formData.city.trim()) {
      toast({ title: "Error", description: "City is required", variant: "destructive" });
      return;
    }
    if (!formData.province.trim()) {
      toast({ title: "Error", description: "Province is required", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      onSave({ ...formData, id: address?.id });
      toast({ title: "Success", description: "Address saved successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to save address", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this address?")) {
      onDelete?.();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-card border border-border rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium">
          {address ? (isEditing ? "Edit Address" : "Address Details") : "Add New Address"}
        </h3>
        {address && !isEditing && onDelete && (
          <Button variant="ghost" size="sm" onClick={handleDelete} className="text-destructive gap-1">
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        )}
      </div>

      <Separator className="mb-4" />

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="label">Label *</Label>
          <Input
            id="label"
            value={formData.label}
            onChange={(e) => handleChange("label", e.target.value)}
            placeholder="Home, Office, Site, etc."
            disabled={!isEditing}
            required
          />
        </div>

        <div className="flex items-end gap-2">
          <Checkbox
            id="isDefault"
            checked={formData.isDefault}
            onCheckedChange={(checked) => handleChange("isDefault", checked)}
            disabled={!isEditing}
          />
          <Label htmlFor="isDefault" className="text-sm font-normal mb-0 cursor-pointer">
            Set as default address
          </Label>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="recipientName">Recipient Name *</Label>
          <Input
            id="recipientName"
            value={formData.recipientName}
            onChange={(e) => handleChange("recipientName", e.target.value)}
            placeholder="Juan Dela Cruz"
            disabled={!isEditing}
            required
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
      </div>

      <div>
        <Label htmlFor="addressLine1">Address Line 1 *</Label>
        <Input
          id="addressLine1"
          value={formData.addressLine1}
          onChange={(e) => handleChange("addressLine1", e.target.value)}
          placeholder="123 Rizal Street, Barangay Poblacion"
          disabled={!isEditing}
          required
        />
      </div>

      <div>
        <Label htmlFor="addressLine2">Address Line 2</Label>
        <Input
          id="addressLine2"
          value={formData.addressLine2}
          onChange={(e) => handleChange("addressLine2", e.target.value)}
          placeholder="Building, Floor, Unit, etc. (optional)"
          disabled={!isEditing}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="city">City/Municipality *</Label>
          <Select value={formData.city} onValueChange={(v) => handleChange("city", v)} disabled={!isEditing}>
            <SelectTrigger>
              <SelectValue placeholder="Select city" />
            </SelectTrigger>
            <SelectContent>
              {PHILIPPINES_CITIES.map((city) => (
                <SelectItem key={city} value={city}>{city}</SelectItem>
              ))}
              <SelectItem value="">Other...</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="province">Province *</Label>
          <Select value={formData.province} onValueChange={(v) => handleChange("province", v)} disabled={!isEditing}>
            <SelectTrigger>
              <SelectValue placeholder="Select province" />
            </SelectTrigger>
            <SelectContent>
              {PHILIPPINES_PROVINCES.map((province) => (
                <SelectItem key={province} value={province}>{province}</SelectItem>
              ))}
              <SelectItem value="">Other...</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="postalCode">Postal Code</Label>
          <Input
            id="postalCode"
            value={formData.postalCode}
            onChange={(e) => handleChange("postalCode", e.target.value)}
            placeholder="1000"
            disabled={!isEditing}
          />
        </div>

        <div>
          <Label htmlFor="landmark">Landmark</Label>
          <Input
            id="landmark"
            value={formData.landmark}
            onChange={(e) => handleChange("landmark", e.target.value)}
            placeholder="Near SM Mall, beside church, etc. (optional)"
            disabled={!isEditing}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="deliveryInstructions">Delivery Instructions</Label>
        <Textarea
          id="deliveryInstructions"
          value={formData.deliveryInstructions}
          onChange={(e) => handleChange("deliveryInstructions", e.target.value)}
          placeholder="Gate code, call upon arrival, leave at guardhouse, etc. (optional)"
          disabled={!isEditing}
          rows={2}
        />
      </div>

      {!isEditing && address && (
        <div className="pt-2 border-t">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" />
            <span>
              {address.addressLine1}
              {address.addressLine2 && `, ${address.addressLine2}`}
              {`, ${address.city}, ${address.province}`}
              {address.postalCode && ` ${address.postalCode}`}
            </span>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        {isEditing && (
          <Button type="submit" disabled={isSubmitting} className="gap-1">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Save Address
              </>
            )}
          </Button>
        )}
      </div>
    </form>
  );
}