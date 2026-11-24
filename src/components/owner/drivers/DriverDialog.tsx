"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { Truck, User, Calendar as CalendarIcon, AlertCircle, CheckCircle, Loader2, AlertTriangle, Wrench, Shield, FileText, MapPin, Phone, Mail, IdCard, XCircle } from "lucide-react";
import { useTrucks, useDeliveryStore } from "@/lib/store/useDeliveryStore";
import { useDeliveryStore as deliveryStore } from "@/lib/store/useDeliveryStore";
import { Truck as TruckType, Driver } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { cn } from "@/lib/utils";

interface DriverDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver: Driver | null;
  onSuccess?: () => void;
}

export function DriverDialog({
  open,
  onOpenChange,
  driver,
  onSuccess,
}: DriverDialogProps) {
  const { toast } = useToast();
  const availableTrucksFilter = useMemo(() => ({ status: "available" as const }), []);
  const trucks = useTrucks(availableTrucksFilter);
  const createDriver = useDeliveryStore((state) => state.createDriver);
  const updateDriver = useDeliveryStore((state) => state.updateDriver);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    licenseNumber: "",
    licenseExpiry: "",
    address: "",
    assignedTruckId: "",
    status: "active" as Driver["status"],
    hireDate: format(new Date(), "yyyy-MM-dd"),
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelationship: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"details" | "license" | "emergency">("details");

  // Reset form when driver changes
  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: form initialization from props */
  useEffect(() => {
    if (driver) {
      setFormData({
        name: driver.name,
        phone: driver.phone,
        email: driver.email || "",
        licenseNumber: driver.licenseNumber,
        licenseExpiry: format(new Date(driver.licenseExpiry), "yyyy-MM-dd"),
        address: driver.address,
        assignedTruckId: driver.assignedTruckId || "",
        status: driver.status,
        hireDate: format(new Date(driver.hireDate), "yyyy-MM-dd"),
        emergencyContactName: driver.emergencyContact?.name || "",
        emergencyContactPhone: driver.emergencyContact?.phone || "",
        emergencyContactRelationship: driver.emergencyContact?.relationship || "",
      });
    } else {
      setFormData({
        name: "",
        phone: "",
        email: "",
        licenseNumber: "",
        licenseExpiry: format(new Date(new Date().setFullYear(new Date().getFullYear() + 3)), "yyyy-MM-dd"),
        address: "",
        assignedTruckId: "",
        status: "active",
        hireDate: format(new Date(), "yyyy-MM-dd"),
        emergencyContactName: "",
        emergencyContactPhone: "",
        emergencyContactRelationship: "",
      });
    }
    setErrors({});
  }, [driver, open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Driver name is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^(\+63|0)9\d{9}$/.test(formData.phone.trim().replace(/\s/g, ""))) {
      newErrors.phone = "Invalid Philippine phone format (e.g., +63 919 123 4567)";
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email address";
    }

    if (!formData.licenseNumber.trim()) {
      newErrors.licenseNumber = "License number is required";
    }

    if (!formData.licenseExpiry) {
      newErrors.licenseExpiry = "License expiry date is required";
    } else if (new Date(formData.licenseExpiry) <= new Date()) {
      newErrors.licenseExpiry = "License expiry must be in the future";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    if (!formData.hireDate) {
      newErrors.hireDate = "Hire date is required";
    }

    if (formData.assignedTruckId) {
      const truck = trucks.find(t => t.id === formData.assignedTruckId);
      if (truck && truck.status !== "available") {
        newErrors.assignedTruck = "Selected truck is not available";
      }
    }

    // Check for duplicate license number (excluding current driver)
    if (formData.licenseNumber) {
      const allDrivers = deliveryStore.getState().getDrivers();
      const existingDriver = allDrivers.find(
        (d: Driver) => d.licenseNumber === formData.licenseNumber.trim() && d.id !== driver?.id
      );
      if (existingDriver) {
        newErrors.licenseNumber = "A driver with this license number already exists";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        licenseNumber: formData.licenseNumber.trim(),
        licenseExpiry: new Date(formData.licenseExpiry).toISOString(),
        address: formData.address.trim(),
        assignedTruckId: formData.assignedTruckId || undefined,
        status: formData.status,
        hireDate: new Date(formData.hireDate).toISOString(),
        isGpsActive: false,
        emergencyContact: formData.emergencyContactName ? {
          name: formData.emergencyContactName.trim(),
          phone: formData.emergencyContactPhone.trim(),
          relationship: formData.emergencyContactRelationship.trim(),
        } : undefined,
      };

      if (driver) {
        updateDriver(driver.id, payload);
        toast({
          title: "Driver updated",
          description: `${driver.name} has been updated successfully.`,
        });
      } else {
        createDriver(payload);
        toast({
          title: "Driver created",
          description: `${payload.name} has been added to the team.`,
        });
      }

      onOpenChange(false);
      onSuccess?.();
    } catch {
      toast({
        title: "Error",
        description: driver ? "Failed to update driver. Please try again." : "Failed to create driver. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            {driver ? "Edit Driver" : "Add Driver"}
            <SimulatedBadge feature="Driver Management" size="sm" inline />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Tabs */}
          <div className="flex border-b border-border">
            {[
              { id: "details", label: "Details", icon: User },
              { id: "license", label: "License & Truck", icon: IdCard },
              { id: "emergency", label: "Emergency Contact", icon: AlertTriangle },
            ].map((tab) => (
              <Button
                key={tab.id}
                variant="ghost"
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                disabled={isSubmitting}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </Button>
            ))}
          </div>

          {/* Details Tab */}
          {activeTab === "details" && (
            <div className="space-y-4">
              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Full Name
                </Label>
                <Input
                  id="name"
                  placeholder="e.g., Juan Dela Cruz"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={cn(errors.name && "border-destructive")}
                  disabled={isSubmitting}
                />
                {errors.name && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.name}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Phone Number
                </Label>
                <Input
                  id="phone"
                  placeholder="+63 919 123 4567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={cn(errors.phone && "border-destructive")}
                  disabled={isSubmitting}
                />
                {errors.phone && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.phone}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Philippine format: +63 9XX XXX XXXX or 09XX XXX XXXX</p>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email (Optional)
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="driver@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={cn(errors.email && "border-destructive")}
                  disabled={isSubmitting}
                />
                {errors.email && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Address */}
              <div className="space-y-2">
                <Label htmlFor="address" className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Address
                </Label>
                <Input
                  id="address"
                  placeholder="e.g., 123 Main St, Quezon City"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className={cn(errors.address && "border-destructive")}
                  disabled={isSubmitting}
                />
                {errors.address && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.address}
                  </p>
                )}
              </div>

              {/* Hire Date */}
              <div className="space-y-2">
                <Label htmlFor="hireDate" className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4" />
                  Hire Date
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start", !formData.hireDate && "text-muted-foreground", errors.hireDate && "border-destructive")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {formData.hireDate ? format(new Date(formData.hireDate), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.hireDate ? new Date(formData.hireDate) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setFormData({ ...formData, hireDate: format(date, "yyyy-MM-dd") });
                        } else {
                          setFormData({ ...formData, hireDate: "" });
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {errors.hireDate && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.hireDate}
                  </p>
                )}
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label htmlFor="status" className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Status
                </Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value as Driver["status"] })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active" className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Active</span>
                    </SelectItem>
                    <SelectItem value="inactive" className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span>Inactive</span>
                    </SelectItem>
                    <SelectItem value="on-delivery" className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                      <span>On Delivery</span>
                    </SelectItem>
                    <SelectItem value="on-break" className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-yellow-600" />
                      <span>On Break</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* License & Truck Tab */}
          {activeTab === "license" && (
            <div className="space-y-4">
              {/* License Number */}
              <div className="space-y-2">
                <Label htmlFor="licenseNumber" className="flex items-center gap-2">
                  <IdCard className="w-4 h-4" />
                  License Number
                </Label>
                <Input
                  id="licenseNumber"
                  placeholder="e.g., N12-34-567890"
                  value={formData.licenseNumber}
                  onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                  className={cn(errors.licenseNumber && "border-destructive")}
                  disabled={isSubmitting}
                />
                {errors.licenseNumber && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.licenseNumber}
                  </p>
                )}
              </div>

              {/* License Expiry */}
              <div className="space-y-2">
                <Label htmlFor="licenseExpiry" className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  License Expiry
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start", !formData.licenseExpiry && "text-muted-foreground", errors.licenseExpiry && "border-destructive")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {formData.licenseExpiry ? format(new Date(formData.licenseExpiry), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.licenseExpiry ? new Date(formData.licenseExpiry) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setFormData({ ...formData, licenseExpiry: format(date, "yyyy-MM-dd") });
                        } else {
                          setFormData({ ...formData, licenseExpiry: "" });
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {errors.licenseExpiry && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.licenseExpiry}
                  </p>
                )}
              </div>

              {/* Truck Assignment */}
              <div className="space-y-2">
                <Label htmlFor="assignedTruck" className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  Assigned Truck
                </Label>
                <Select
                  value={formData.assignedTruckId}
                  onValueChange={(value) => setFormData({ ...formData, assignedTruckId: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="assignedTruck" className={cn(errors.assignedTruck && "border-destructive")}>
                    <SelectValue placeholder="Select a truck (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No truck assigned</SelectItem>
                    {trucks.length === 0 ? (
                      <SelectItem value="" disabled className="text-muted-foreground text-center py-4">
                        No available trucks
                      </SelectItem>
                    ) : (
                      trucks.map((truck: TruckType) => (
                        <SelectItem key={truck.id} value={truck.id} className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <span className="font-medium">{truck.plateNumber}</span>
                            <span className="text-xs text-muted-foreground">{truck.name} - {truck.model}</span>
                          </div>
                          <Badge
                            variant={truck.status === "available" ? "success" : "warning"}
                            className="ml-auto"
                          >
                            {truck.status}
                          </Badge>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {errors.assignedTruck && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.assignedTruck}
                  </p>
                )}
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium">Truck Assignment</p>
                    <p className="mt-1">
                      Only available trucks can be assigned. A driver can only be assigned to one truck at a time.
                      When a truck is assigned, it will be marked as &quot;On Delivery&quot; status.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Emergency Contact Tab */}
          {activeTab === "emergency" && (
            <div className="space-y-4">
              {/* Emergency Contact Name */}
              <div className="space-y-2">
                <Label htmlFor="emergencyContactName" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Contact Name
                </Label>
                <Input
                  id="emergencyContactName"
                  placeholder="e.g., Maria Dela Cruz"
                  value={formData.emergencyContactName}
                  onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              {/* Emergency Contact Phone */}
              <div className="space-y-2">
                <Label htmlFor="emergencyContactPhone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Contact Phone
                </Label>
                <Input
                  id="emergencyContactPhone"
                  placeholder="+63 919 123 4567"
                  value={formData.emergencyContactPhone}
                  onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              {/* Emergency Contact Relationship */}
              <div className="space-y-2">
                <Label htmlFor="emergencyContactRelationship" className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Relationship
                </Label>
                <Input
                  id="emergencyContactRelationship"
                  placeholder="e.g., Spouse, Parent, Sibling"
                  value={formData.emergencyContactRelationship}
                  onChange={(e) => setFormData({ ...formData, emergencyContactRelationship: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <FileText className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">Emergency Contact Info</p>
                    <p className="mt-1">
                      This information is used in case of accidents or emergencies during deliveries.
                      It is kept confidential and only accessible to authorized personnel.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Simulated Badge Notice */}
          <SimulatedBadge
            feature="Driver Management"
            description="Driver CRUD operations, license tracking, truck assignments, and emergency contacts are simulated. In production, this would integrate with HR systems, LTO databases, and fleet management platforms."
            size="sm"
            inline={false}
          />
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {driver ? "Saving..." : "Creating..."}
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                {driver ? "Save Changes" : "Create Driver"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}