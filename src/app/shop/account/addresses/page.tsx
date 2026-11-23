"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useHydrated, useIsAuthenticated, useCurrentUser } from "@/lib/store/useAuthStore";
import { useCustomerStore, useCustomerStoreHydrated } from "@/lib/store/useCustomerStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { generateId, cn } from "@/lib/utils";
import {
  MapPin,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  Home,
  Building,
  MapPin as MapPinIcon,
  Loader2,
} from "lucide-react";

type AddressFormData = {
  id?: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  province: string;
  postalCode: string;
  landmark?: string;
  isDefault: boolean;
};

const PHILIPPINE_PROVINCES = [
  "Metro Manila",
  "Abra",
  "Agusan del Norte",
  "Agusan del Sur",
  "Aklan",
  "Albay",
  "Antique",
  "Apayao",
  "Aurora",
  "Basilan",
  "Bataan",
  "Batanes",
  "Batangas",
  "Benguet",
  "Biliran",
  "Bohol",
  "Bukidnon",
  "Bulacan",
  "Cagayan",
  "Camarines Norte",
  "Camarines Sur",
  "Camiguin",
  "Capiz",
  "Catanduanes",
  "Cavite",
  "Cebu",
  "Cotabato",
  "Davao de Oro",
  "Davao del Norte",
  "Davao del Sur",
  "Davao Occidental",
  "Davao Oriental",
  "Dinagat Islands",
  "Eastern Samar",
  "Guimaras",
  "Ifugao",
  "Ilocos Norte",
  "Ilocos Sur",
  "Iloilo",
  "Isabela",
  "Kalinga",
  "La Union",
  "Laguna",
  "Lanao del Norte",
  "Lanao del Sur",
  "Leyte",
  "Maguindanao del Norte",
  "Maguindanao del Sur",
  "Marinduque",
  "Masbate",
  "Misamis Occidental",
  "Misamis Oriental",
  "Mountain Province",
  "Negros Occidental",
  "Negros Oriental",
  "Northern Samar",
  "Nueva Ecija",
  "Nueva Vizcaya",
  "Occidental Mindoro",
  "Oriental Mindoro",
  "Palawan",
  "Pampanga",
  "Pangasinan",
  "Quezon",
  "Quirino",
  "Rizal",
  "Romblon",
  "Samar",
  "Sarangani",
  "Siquijor",
  "Sorsogon",
  "South Cotabato",
  "Southern Leyte",
  "Sultan Kudarat",
  "Sulu",
  "Surigao del Norte",
  "Surigao del Sur",
  "Tarlac",
  "Tawi-Tawi",
  "Zambales",
  "Zamboanga del Norte",
  "Zamboanga del Sur",
  "Zamboanga Sibugay",
];

const ADDRESS_LABELS = [
  { value: "home", label: "Home", icon: Home },
  { value: "office", label: "Office", icon: Building },
  { value: "site", label: "Construction Site", icon: MapPinIcon },
  { value: "other", label: "Other", icon: MapPinIcon },
];

export default function ShopAddresses() {
  const hydrated = useHydrated();
  const customerHydrated = useCustomerStoreHydrated();
  const isAuthenticated = useIsAuthenticated();
  const currentUser = useCurrentUser();
  const { updateCustomer, findByEmail } = useCustomerStore();
  const { toast } = useToast();

  const [addresses, setAddresses] = useState<AddressFormData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressFormData | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState<string | null>(null);

  const [formData, setFormData] = useState<AddressFormData>({
    label: "home",
    recipientName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    province: "",
    postalCode: "",
    landmark: "",
    isDefault: false,
  });

  // Load addresses when authenticated
  useEffect(() => {
    if (hydrated && customerHydrated && isAuthenticated && currentUser) {
      const customer = findByEmail(currentUser.email);
      if (customer) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAddresses(
          customer.addresses.map((addr) => ({
            id: addr.id,
            label: addr.label.toLowerCase(),
            recipientName: addr.recipientName,
            phone: addr.phone,
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2 || "",
            city: addr.city,
            province: addr.province,
            postalCode: addr.postalCode || "",
            landmark: addr.landmark || "",
            isDefault: addr.isDefault,
          }))
        );
      }
    }
  }, [hydrated, customerHydrated, isAuthenticated, currentUser, findByEmail]);

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.recipientName.trim()) {
      errors.recipientName = "Recipient name is required";
    }
    if (!formData.phone) {
      errors.phone = "Phone number is required";
    } else if (!/^\+?63\s?9\d{9}$/.test(formData.phone.replace(/\s/g, ""))) {
      errors.phone = "Please enter a valid Philippine mobile number (+63 9XX XXX XXXX)";
    }
    if (!formData.addressLine1.trim()) {
      errors.addressLine1 = "Address line 1 is required";
    }
    if (!formData.city.trim()) {
      errors.city = "City/Municipality is required";
    }
    if (!formData.province) {
      errors.province = "Province is required";
    }
    if (!formData.postalCode) {
      errors.postalCode = "Postal code is required";
    } else if (!/^\d{4}$/.test(formData.postalCode)) {
      errors.postalCode = "Postal code must be 4 digits";
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      toast({
        title: "Validation Error",
        description: Object.values(errors).join(", "),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const customer = findByEmail(currentUser.email);
      if (!customer) {
        toast({
          title: "Error",
          description: "Customer record not found",
          variant: "destructive",
        });
        return;
      }

      if (editingAddress) {
        // Update existing address
        const updated = updateCustomer(currentUser.id, {
          addresses: customer.addresses.map((addr) =>
            addr.id === editingAddress.id
              ? {
                  ...addr,
                  label: formData.label.charAt(0).toUpperCase() + formData.label.slice(1),
                  recipientName: formData.recipientName.trim(),
                  phone: formData.phone.trim(),
                  addressLine1: formData.addressLine1.trim(),
                  addressLine2: formData.addressLine2.trim() || undefined,
                  city: formData.city.trim(),
                  province: formData.province,
                  postalCode: formData.postalCode.trim() || undefined,
                  landmark: formData.landmark?.trim() || undefined,
                  isDefault: formData.isDefault,
                }
              : addr
          ),
        });

        if (updated) {
          // If this is set as default, update all others
          if (formData.isDefault) {
            updateCustomer(currentUser.id, {
              addresses: updated.addresses.map((addr) => ({
                ...addr,
                isDefault: addr.id === editingAddress.id,
              })),
            });
          }
          toast({ title: "Address Updated", description: "Your address has been updated." });
        }
      } else {
        // Add new address
        const newAddress = {
          id: generateId("addr"),
          label: formData.label.charAt(0).toUpperCase() + formData.label.slice(1),
          recipientName: formData.recipientName.trim(),
          phone: formData.phone.trim(),
          addressLine1: formData.addressLine1.trim(),
          addressLine2: formData.addressLine2.trim() || undefined,
          city: formData.city.trim(),
          province: formData.province,
          postalCode: formData.postalCode.trim() || undefined,
          landmark: formData.landmark?.trim() || undefined,
          isDefault: formData.isDefault || customer.addresses.length === 0,
        };

        const updated = updateCustomer(currentUser.id, {
          addresses: [
            ...customer.addresses.map((addr) =>
              newAddress.isDefault ? { ...addr, isDefault: false } : addr
            ),
            newAddress,
          ],
        });

        if (updated) {
          toast({ title: "Address Added", description: "New address has been added." });
        }
      }

      // Refresh addresses
      const refreshedCustomer = findByEmail(currentUser.email);
      if (refreshedCustomer) {
        setAddresses(
          refreshedCustomer.addresses.map((addr) => ({
            id: addr.id,
            label: addr.label.toLowerCase(),
            recipientName: addr.recipientName,
            phone: addr.phone,
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2 || "",
            city: addr.city,
            province: addr.province,
            postalCode: addr.postalCode || "",
            landmark: addr.landmark || "",
            isDefault: addr.isDefault,
          }))
        );
      }

      // Reset form
      setFormData({
        label: "home",
        recipientName: "",
        phone: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        province: "",
        postalCode: "",
        landmark: "",
        isDefault: false,
      });
      setEditingAddress(null);
      setShowForm(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save address",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (address: AddressFormData) => {
    setEditingAddress(address);
    setFormData({
      id: address.id,
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      city: address.city,
      province: address.province,
      postalCode: address.postalCode,
      landmark: address.landmark || "",
      isDefault: address.isDefault,
    });
    setShowForm(true);
  };

  const handleDeleteConfirm = (id: string) => {
    setAddressToDelete(id);
    setDeleteConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (!addressToDelete || !currentUser) return;

    setIsLoading(true);
    try {
      const customer = findByEmail(currentUser.email);
      if (!customer) return;

      const address = customer.addresses.find((a) => a.id === addressToDelete);
      const wasDefault = address?.isDefault;

      // Remove address
      const remainingAddresses = customer.addresses.filter((a) => a.id !== addressToDelete);

      // If deleted was default, make first remaining default
      if (wasDefault && remainingAddresses.length > 0) {
        remainingAddresses[0].isDefault = true;
      }

      const updated = updateCustomer(currentUser.id, { addresses: remainingAddresses });

      if (updated) {
        // Refresh
        const refreshedCustomer = findByEmail(currentUser.email);
        if (refreshedCustomer) {
          setAddresses(
            refreshedCustomer.addresses.map((addr) => ({
              id: addr.id,
              label: addr.label.toLowerCase(),
              recipientName: addr.recipientName,
              phone: addr.phone,
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 || "",
              city: addr.city,
              province: addr.province,
              postalCode: addr.postalCode || "",
              landmark: addr.landmark || "",
              isDefault: addr.isDefault,
            }))
          );
        }
        toast({ title: "Address Deleted", description: "The address has been removed." });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete address",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setDeleteConfirmOpen(false);
      setAddressToDelete(null);
    }
  };

  const handleCancelForm = () => {
    setFormData({
      label: "home",
      recipientName: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      province: "",
      postalCode: "",
      landmark: "",
      isDefault: false,
    });
    setEditingAddress(null);
    setShowForm(false);
  };

  const handleNewAddress = () => {
    setEditingAddress(null);
    setFormData({
      label: "home",
      recipientName: currentUser?.name || "",
      phone: currentUser?.phone || "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      province: "",
      postalCode: "",
      landmark: "",
      isDefault: addresses.length === 0,
    });
    setShowForm(true);
  };

  const getLabelInfo = (label: string) => {
    return ADDRESS_LABELS.find((l) => l.value === label) || ADDRESS_LABELS[3];
  };

  if (!hydrated || !customerHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <MapPin className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Please Sign In</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          You need to be logged in to manage your delivery addresses.
        </p>
        <Button asChild size="lg" className="gap-2">
          <a href="/shop/account/login?callbackUrl=/shop/account/addresses">
            Sign In
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">My Addresses</h1>
          <p className="text-muted-foreground mt-1">Manage your delivery addresses for faster checkout</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleNewAddress} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Address
          </Button>
          <SimulatedBadge feature="Address Management" inline size="sm" />
        </div>
      </div>

      {/* Address Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="text-lg">{editingAddress ? "Edit Address" : "New Address"}</CardTitle>
              <CardDescription>Fill in the delivery address details</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Label Selector */}
                <div className="space-y-2">
                  <Label className="block">Address Type</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {ADDRESS_LABELS.map(({ value, label, icon: Icon }) => (
                      <Button
                        key={value}
                        type="button"
                        variant={formData.label === value ? "default" : "outline"}
                        className="h-20 flex-col gap-1.5 text-left"
                        onClick={() => setFormData((prev) => ({ ...prev, label: value }))}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-sm font-medium">{label}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="recipientName">Recipient Name *</Label>
                    <Input
                      id="recipientName"
                      value={formData.recipientName}
                      onChange={(e) => setFormData((prev) => ({ ...prev, recipientName: e.target.value }))}
                      placeholder="Juan Dela Cruz"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+63 9XX XXX XXXX"
                    />
                    <p className="text-xs text-muted-foreground">Format: +63 9XX XXX XXXX</p>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="addressLine1">Address Line 1 *</Label>
                    <Input
                      id="addressLine1"
                      value={formData.addressLine1}
                      onChange={(e) => setFormData((prev) => ({ ...prev, addressLine1: e.target.value }))}
                      placeholder="Unit 123, Building Name, Street"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="addressLine2">Address Line 2</Label>
                    <Input
                      id="addressLine2"
                      value={formData.addressLine2}
                      onChange={(e) => setFormData((prev) => ({ ...prev, addressLine2: e.target.value }))}
                      placeholder="Barangay, Subdivision (Optional)"
                    />
                  </div>
                  <div>
                    <Label htmlFor="city">City / Municipality *</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                      placeholder="Quezon City"
                    />
                  </div>
                  <div>
                    <Label htmlFor="province">Province *</Label>
                    <Select value={formData.province} onValueChange={(v) => setFormData((prev) => ({ ...prev, province: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Province" />
                      </SelectTrigger>
                      <SelectContent>
                        {PHILIPPINE_PROVINCES.map((p) => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="postalCode">Postal Code *</Label>
                    <Input
                      id="postalCode"
                      value={formData.postalCode}
                      onChange={(e) => setFormData((prev) => ({ ...prev, postalCode: e.target.value }))}
                      placeholder="1100"
                      maxLength={4}
                    />
                  </div>
                  <div>
                    <Label htmlFor="landmark">Landmark (Optional)</Label>
                    <Input
                      id="landmark"
                      value={formData.landmark}
                      onChange={(e) => setFormData((prev) => ({ ...prev, landmark: e.target.value }))}
                      placeholder="Near Mall, Gate Color, etc."
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="isDefault"
                    checked={formData.isDefault}
                    onCheckedChange={(c: boolean) => setFormData((prev) => ({ ...prev, isDefault: c }))}
                  />
                  <Label htmlFor="isDefault" className="text-sm">
                    Set as default delivery address
                  </Label>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={handleCancelForm}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading} className="gap-2">
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        {editingAddress ? "Update Address" : "Add Address"}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Address List */}
      {addresses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-6">
              <MapPin className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No Addresses Yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Add your first delivery address to speed up checkout and enable delivery services.
            </p>
            <Button onClick={handleNewAddress} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Address
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {addresses.map((address) => {
            const LabelInfo = getLabelInfo(address.label);
            const LabelIcon = LabelInfo.icon;

            return (
              <Card
                key={address.id}
                className={cn(
                  "relative",
                  address.isDefault && "border-primary/50 shadow-sm"
                )}
              >
                {address.isDefault && (
                  <div className="absolute -top-2 -right-2">
                    <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-medium">
                      Default
                    </span>
                  </div>
                )}
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <LabelIcon className="w-6 h-6 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{address.recipientName}</span>
                            <Badge variant="secondary" className="text-xs capitalize">
                              {LabelInfo.label}
                            </Badge>
                            {address.isDefault && (
                              <Badge variant="default" className="text-xs">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Default
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{address.phone}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(address)}
                            aria-label="Edit address"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteConfirm(address.id!)}
                            aria-label="Delete address"
                            className="text-destructive hover:text-destructive"
                            disabled={addresses.length === 1}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="mt-3 text-sm text-muted-foreground space-y-1">
                        <p className="font-medium text-foreground">{address.addressLine1}</p>
                        {address.addressLine2 && <p>{address.addressLine2}</p>}
                        <p>
                          {address.city}, {address.province}{address.postalCode && ` ${address.postalCode}`}
                        </p>
                        {address.landmark && (
                          <p className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span>Landmark: {address.landmark}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {!address.isDefault && addresses.length > 1 && (
                    <div className="mt-4 pt-4 border-t flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const customer = findByEmail(currentUser?.email || "");
                          if (customer) {
                            updateCustomer(currentUser!.id, {
                              addresses: customer.addresses.map((a) => ({
                                ...a,
                                isDefault: a.id === address.id,
                              })),
                            });
                            // Refresh
                            const refreshed = findByEmail(currentUser!.email);
                            if (refreshed) {
                              setAddresses(
                                refreshed.addresses.map((addr) => ({
                                  id: addr.id,
                                  label: addr.label.toLowerCase(),
                                  recipientName: addr.recipientName,
                                  phone: addr.phone,
                                  addressLine1: addr.addressLine1,
                                  addressLine2: addr.addressLine2 || "",
                                  city: addr.city,
                                  province: addr.province,
                                  postalCode: addr.postalCode || "",
                                  landmark: addr.landmark || "",
                                  isDefault: addr.isDefault,
                                }))
                              );
                            }
                            toast({ title: "Default Updated", description: "This address is now your default." });
                          }
                        }}
                        className="gap-1"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Set as Default
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {/* Map Preview Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Map Preview (Simulated)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-video bg-muted/50 rounded-lg flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/5" />
                <div className="relative z-10 text-center p-8">
                  <MapPin className="w-12 h-12 text-primary/50 mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">Interactive Map Preview</p>
                  <p className="text-muted-foreground mb-4">
                    Shows your saved addresses on a map with route optimization (simulated)
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                    {addresses.slice(0, 3).map((addr) => (
                      <Badge key={addr.id} variant="outline" className="gap-1">
                        <MapPin className="w-3 h-3" />
                        {addr.city}
                      </Badge>
                    ))}
                    {addresses.length > 3 && (
                      <Badge variant="outline">+{addresses.length - 3} more</Badge>
                    )}
                  </div>
                </div>
                <SimulatedBadge feature="Map Preview" inline className="absolute bottom-2 right-2" size="sm" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Address</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this address? This action cannot be undone.
              {addressToDelete && addresses.find((a) => a.id === addressToDelete)?.isDefault && (
                <p className="text-destructive mt-2">
                  This is your default address. Another address will be set as default.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}