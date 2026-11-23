"use client";

import { useState } from "react";
import { useSupplierStore } from "@/lib/store/useSupplierStore";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, Building2 } from "lucide-react";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { SupplierContact, Supplier } from "@/types/entities";
import { toast } from "@/components/ui/use-toast";

interface SupplierDialogProps {
  supplier?: Supplier;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const PHILIPPINE_PROVINCES = [
  "Metro Manila", "Cavite", "Laguna", "Rizal", "Bulacan", "Pampanga",
  "Batangas", "Quezon", "Nueva Ecija", "Tarlac", "Zambales", "Bataan",
  "Pangasinan", "La Union", "Ilocos Sur", "Ilocos Norte", "Abra",
  "Benguet", "Mountain Province", "Ifugao", "Kalinga", "Apayao",
  "Cagayan", "Isabela", "Nueva Vizcaya", "Quirino", "Batanes",
  "Albay", "Camarines Norte", "Camarines Sur", "Catanduanes", "Masbate", "Sorsogon",
  "Aklan", "Antique", "Capiz", "Iloilo", "Guimaras", "Negros Occidental",
  "Negros Oriental", "Bohol", "Cebu", "Siquijor", "Leyte", "Southern Leyte",
  "Biliran", "Eastern Samar", "Northern Samar", "Samar", "Basilan",
  "Lanao del Norte", "Lanao del Sur", "Maguindanao", "North Cotabato", "South Cotabato",
  "Sultan Kudarat", "Sulu", "Tawi-Tawi", "Zamboanga del Norte", "Zamboanga del Sur", "Zamboanga Sibugay",
  "Agusan del Norte", "Agusan del Sur", "Dinagat Islands", "Surigao del Norte", "Surigao del Sur",
  "Bukidnon", "Camiguin", "Misamis Occidental", "Misamis Oriental",
  "Davao de Oro", "Davao del Norte", "Davao del Sur", "Davao Occidental", "Davao Oriental",
];

const PAYMENT_TERMS = ["COD", "Net 15", "Net 30", "Net 45", "Net 60", "2/10 Net 30", "50% Down, 50% Delivery"];

export function SupplierDialog({ supplier, open, onOpenChange, onSuccess }: SupplierDialogProps) {
  const { createSupplier, updateSupplier } = useSupplierStore();
  const isEditing = !!supplier;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<{
    name: string;
    code: string;
    description: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
    contacts: Array<{ name: string; role: string; phone: string; email: string; isPrimary: boolean }>;
    paymentTerms: string;
    taxId: string;
    status: "active" | "inactive";
    notes: string;
  }>({
    name: supplier?.name || "",
    code: supplier?.code || "",
    description: supplier?.description || "",
    address: supplier?.address || "",
    city: supplier?.city || "",
    province: supplier?.province || "Metro Manila",
    postalCode: supplier?.postalCode || "",
    contacts: supplier?.contacts?.length ? [...supplier.contacts] : [
      { name: "", role: "", phone: "", email: "", isPrimary: true },
    ],
    paymentTerms: supplier?.paymentTerms || "Net 30",
    taxId: supplier?.taxId || "",
    status: (supplier?.status as "active" | "inactive") || "active",
    notes: supplier?.notes || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      toast({ title: "Error", description: "Name and code are required" });
      return;
    }

    // Validate primary contact
    const primaryContacts = formData.contacts.filter((c) => c.isPrimary);
    if (primaryContacts.length === 0 && formData.contacts.some((c) => c.name || c.phone || c.email)) {
      toast({ title: "Error", description: "Please mark one contact as primary" });
      return;
    }

    setIsSubmitting(true);

    try {
      const supplierData = {
        ...formData,
        contacts: formData.contacts.filter((c) => c.name || c.phone || c.email),
      };

      if (isEditing) {
        updateSupplier(supplier!.id, supplierData);
        toast({ title: "Success", description: "Supplier updated successfully" });
      } else {
        createSupplier(supplierData);
        toast({ title: "Success", description: "Supplier created successfully" });
      }
      onSuccess?.();
      onOpenChange(false);
    } catch {
      toast({ title: "Error", description: "Failed to save supplier" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addContact = () => {
    setFormData((prev) => ({
      ...prev,
      contacts: [...prev.contacts, { name: "", role: "", phone: "", email: "", isPrimary: false }],
    }));
  };

  const removeContact = (index: number) => {
    if (formData.contacts.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index),
    }));
  };

  const setPrimaryContact = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c, i) => ({ ...c, isPrimary: i === index })),
    }));
  };

  const updateContact = (index: number, field: keyof SupplierContact, value: string) => {
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Supplier" : "Add New Supplier"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Basic Information</CardTitle>
                <SimulatedBadge label="Prototype Data" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Supplier Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter supplier name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code">Supplier Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g., SUP-001"
                    required
                    className="text-uppercase"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Brief description of the supplier"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address *</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="Street address"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="City"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="province">Province *</Label>
                  <Select value={formData.province} onValueChange={(v) => setFormData((prev) => ({ ...prev, province: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select province" />
                    </SelectTrigger>
                    <SelectContent>
                      {PHILIPPINE_PROVINCES.map((province) => (
                        <SelectItem key={province} value={province}>{province}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postalCode">Postal Code</Label>
                  <Input
                    id="postalCode"
                    value={formData.postalCode}
                    onChange={(e) => setFormData((prev) => ({ ...prev, postalCode: e.target.value }))}
                    placeholder="e.g., 1700"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Contacts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.contacts.map((contact, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-3 bg-card">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Contact #{index + 1}</span>
                    <div className="flex items-center gap-2">
                      {formData.contacts.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeContact(index)}
                          disabled={formData.contacts.length <= 1}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`contact-name-${index}`}>Name</Label>
                      <Input
                        id={`contact-name-${index}`}
                        value={contact.name}
                        onChange={(e) => updateContact(index, "name", e.target.value)}
                        placeholder="Contact person name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`contact-role-${index}`}>Role</Label>
                      <Input
                        id={`contact-role-${index}`}
                        value={contact.role}
                        onChange={(e) => updateContact(index, "role", e.target.value)}
                        placeholder="e.g., Sales Manager"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`contact-phone-${index}`}>Phone</Label>
                      <Input
                        id={`contact-phone-${index}`}
                        value={contact.phone}
                        onChange={(e) => updateContact(index, "phone", e.target.value)}
                        placeholder="+63 9XX XXX XXXX"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`contact-email-${index}`}>Email</Label>
                      <Input
                        id={`contact-email-${index}`}
                        type="email"
                        value={contact.email}
                        onChange={(e) => updateContact(index, "email", e.target.value)}
                        placeholder="contact@supplier.com"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name={`primary-contact-${supplier?.id || "new"}`}
                        checked={contact.isPrimary}
                        onChange={() => setPrimaryContact(index)}
                        className="sr-only"
                      />
                      <span className="flex items-center gap-2">
                        <span className="relative flex h-4 w-4 items-center justify-center rounded-full border border-input bg-background">
                          <span className={cn(
                            "absolute block h-2 w-2 rounded-full bg-primary transition-opacity",
                            contact.isPrimary ? "opacity-100" : "opacity-0"
                          )} />
                        </span>
                        <span className="text-sm">Primary Contact</span>
                      </span>
                    </label>
                    {index === 0 && formData.contacts.length > 1 && (
                      <Badge variant="secondary" className="text-xs">First contact is primary by default</Badge>
                    )}
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" onClick={addContact} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Add Another Contact
              </Button>
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Commercial Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentTerms">Payment Terms *</Label>
                  <Select value={formData.paymentTerms} onValueChange={(v) => setFormData((prev) => ({ ...prev, paymentTerms: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment terms" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_TERMS.map((term) => (
                        <SelectItem key={term} value={term}>{term}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxId">Tax ID (TIN)</Label>
                  <Input
                    id="taxId"
                    value={formData.taxId}
                    onChange={(e) => setFormData((prev) => ({ ...prev, taxId: e.target.value }))}
                    placeholder="000-000-000-000"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData((prev) => ({ ...prev, status: v as "active" | "inactive" }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Internal notes about this supplier"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isEditing ? "Update Supplier" : "Create Supplier"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}