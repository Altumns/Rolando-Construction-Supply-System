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
import { Truck, User, Calendar as CalendarIcon, AlertCircle, AlertTriangle, CheckCircle, Loader2, Wrench, Shield, FileText, Settings } from "lucide-react";
import { useDrivers, useDeliveryStore, useDeliveryStore as deliveryStore } from "@/lib/store/useDeliveryStore";
import { Truck as TruckType, Driver } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { cn } from "@/lib/utils";

interface TruckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  truck: TruckType | null;
  onSuccess?: () => void;
}

export function TruckDialog({
  open,
  onOpenChange,
  truck,
  onSuccess,
}: TruckDialogProps) {
  const { toast } = useToast();
  const activeDriversFilter = useMemo(() => ({ status: "active" as const }), []);
  const drivers = useDrivers(activeDriversFilter);
  const createTruck = useDeliveryStore((state) => state.createTruck);
  const updateTruck = useDeliveryStore((state) => state.updateTruck);

  const [formData, setFormData] = useState({
    plateNumber: "",
    name: "",
    model: "",
    capacity: 2000,
    driverId: "",
    status: "available" as TruckType["status"],
    insuranceExpiry: "",
    registrationExpiry: "",
    lastMaintenanceAt: "",
    nextMaintenanceAt: "",
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"details" | "maintenance" | "docs">("details");

  // Reset form when truck changes
  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: form initialization from props */
  useEffect(() => {
    if (truck) {
      setFormData({
        plateNumber: truck.plateNumber,
        name: truck.name,
        model: truck.model || "",
        capacity: truck.capacity,
        driverId: truck.driverId || "",
        status: truck.status,
        insuranceExpiry: truck.insuranceExpiry ? format(new Date(truck.insuranceExpiry), "yyyy-MM-dd") : "",
        registrationExpiry: truck.registrationExpiry ? format(new Date(truck.registrationExpiry), "yyyy-MM-dd") : "",
        lastMaintenanceAt: truck.lastMaintenanceAt ? format(new Date(truck.lastMaintenanceAt), "yyyy-MM-dd") : "",
        nextMaintenanceAt: truck.nextMaintenanceAt ? format(new Date(truck.nextMaintenanceAt), "yyyy-MM-dd") : "",
        notes: truck.notes || "",
      });
    } else {
      setFormData({
        plateNumber: "",
        name: "",
        model: "",
        capacity: 2000,
        driverId: "",
        status: "available",
        insuranceExpiry: "",
        registrationExpiry: "",
        lastMaintenanceAt: "",
        nextMaintenanceAt: "",
        notes: "",
      });
    }
    setErrors({});
  }, [truck, open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.plateNumber.trim()) {
      newErrors.plateNumber = "Plate number is required";
    } else if (!/^[A-Z]{3}-\d{4}$/.test(formData.plateNumber.trim().toUpperCase())) {
      newErrors.plateNumber = "Format: ABC-1234 (3 letters, hyphen, 4 digits)";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Truck name is required";
    }

    if (formData.capacity <= 0) {
      newErrors.capacity = "Capacity must be greater than 0";
    }

    if (formData.driverId) {
      const driver = drivers.find(d => d.id === formData.driverId);
      if (driver && driver.status !== "active") {
        newErrors.driver = "Selected driver is not active";
      }
    }

    // Check for duplicate plate number (excluding current truck)
    if (formData.plateNumber) {
      const allTrucks = deliveryStore.getState().getTrucks();
      const existingTruck = allTrucks.find(
        t => t.plateNumber.toUpperCase() === formData.plateNumber.trim().toUpperCase() && t.id !== truck?.id
      );
      if (existingTruck) {
        newErrors.plateNumber = "A truck with this plate number already exists";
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
        plateNumber: formData.plateNumber.trim().toUpperCase(),
        name: formData.name.trim(),
        model: formData.model.trim() || undefined,
        capacity: formData.capacity,
        driverId: formData.driverId || undefined,
        status: formData.status,
        insuranceExpiry: formData.insuranceExpiry ? new Date(formData.insuranceExpiry).toISOString() : undefined,
        registrationExpiry: formData.registrationExpiry ? new Date(formData.registrationExpiry).toISOString() : undefined,
        lastMaintenanceAt: formData.lastMaintenanceAt ? new Date(formData.lastMaintenanceAt).toISOString() : undefined,
        nextMaintenanceAt: formData.nextMaintenanceAt ? new Date(formData.nextMaintenanceAt).toISOString() : undefined,
        notes: formData.notes.trim() || undefined,
        isActive: true,
      };

      if (truck) {
        updateTruck(truck.id, payload);
        toast({
          title: "Truck updated",
          description: `${truck.plateNumber} has been updated successfully.`,
        });
      } else {
        createTruck(payload);
        toast({
          title: "Truck created",
          description: `${payload.plateNumber} has been added to the fleet.`,
        });
      }

      onOpenChange(false);
      onSuccess?.();
    } catch {
      toast({
        title: "Error",
        description: truck ? "Failed to update truck. Please try again." : "Failed to create truck. Please try again.",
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
            <Truck className="w-5 h-5" />
            {truck ? "Edit Truck" : "Add Truck"}
            <SimulatedBadge feature="Truck Management" size="sm" inline />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Tabs */}
          <div className="flex border-b border-border">
            {[
              { id: "details", label: "Details", icon: Truck },
              { id: "maintenance", label: "Maintenance", icon: Wrench },
              { id: "docs", label: "Documents", icon: FileText },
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
              {/* Plate Number */}
              <div className="space-y-2">
                <Label htmlFor="plateNumber" className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  Plate Number
                </Label>
                <Input
                  id="plateNumber"
                  placeholder="ABC-1234"
                  value={formData.plateNumber}
                  onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value })}
                  className={cn(errors.plateNumber && "border-destructive")}
                  disabled={isSubmitting}
                  maxLength={8}
                />
                {errors.plateNumber && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.plateNumber}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Format: ABC-1234 (3 letters, hyphen, 4 digits)</p>
              </div>

              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  Truck Name
                </Label>
                <Input
                  id="name"
                  placeholder="e.g., Truck 1, Delivery Van A"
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

              {/* Model */}
              <div className="space-y-2">
                <Label htmlFor="model" className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Model
                </Label>
                <Input
                  id="model"
                  placeholder="e.g., Isuzu NPR, Mitsubishi Canter"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>

              {/* Capacity */}
              <div className="space-y-2">
                <Label htmlFor="capacity" className="flex items-center gap-2">
                  <Wrench className="w-4 h-4" />
                  Capacity (kg)
                </Label>
                <Input
                  id="capacity"
                  type="number"
                  min="1"
                  step="100"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 0 })}
                  className={cn(errors.capacity && "border-destructive")}
                  disabled={isSubmitting}
                />
                {errors.capacity && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.capacity}
                  </p>
                )}
              </div>

              {/* Driver Assignment */}
              <div className="space-y-2">
                <Label htmlFor="driver" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Assigned Driver
                </Label>
                <Select
                  value={formData.driverId}
                  onValueChange={(value) => setFormData({ ...formData, driverId: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="driver" className={cn(errors.driver && "border-destructive")}>
                    <SelectValue placeholder="Select a driver (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No driver assigned</SelectItem>
                    {drivers.length === 0 ? (
                      <SelectItem value="" disabled className="text-muted-foreground text-center py-4">
                        No active drivers available
                      </SelectItem>
                    ) : (
                      drivers.map((driver: Driver) => (
                        <SelectItem key={driver.id} value={driver.id} className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <span className="font-medium">{driver.name}</span>
                            <span className="text-xs text-muted-foreground">License: {driver.licenseNumber}</span>
                          </div>
                          <Badge
                            variant={driver.status === "active" ? "success" : "secondary"}
                            className="ml-auto"
                          >
                            {driver.status}
                          </Badge>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {errors.driver && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.driver}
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
                  onValueChange={(value) => setFormData({ ...formData, status: value as TruckType["status"] })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available" className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Available</span>
                    </SelectItem>
                    <SelectItem value="on-delivery" className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                      <span>On Delivery</span>
                    </SelectItem>
                    <SelectItem value="maintenance" className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-yellow-600" />
                      <span>Maintenance</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Maintenance Tab */}
          {activeTab === "maintenance" && (
            <div className="space-y-4">
              {/* Last Maintenance */}
              <div className="space-y-2">
                <Label htmlFor="lastMaintenance" className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4" />
                  Last Maintenance Date
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start", !formData.lastMaintenanceAt && "text-muted-foreground")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {formData.lastMaintenanceAt ? format(new Date(formData.lastMaintenanceAt), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.lastMaintenanceAt ? new Date(formData.lastMaintenanceAt) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setFormData({ ...formData, lastMaintenanceAt: format(date, "yyyy-MM-dd") });
                        } else {
                          setFormData({ ...formData, lastMaintenanceAt: "" });
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Next Maintenance */}
              <div className="space-y-2">
                <Label htmlFor="nextMaintenance" className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Next Maintenance Due
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start", !formData.nextMaintenanceAt && "text-muted-foreground")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {formData.nextMaintenanceAt ? format(new Date(formData.nextMaintenanceAt), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.nextMaintenanceAt ? new Date(formData.nextMaintenanceAt) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setFormData({ ...formData, nextMaintenanceAt: format(date, "yyyy-MM-dd") });
                        } else {
                          setFormData({ ...formData, nextMaintenanceAt: "" });
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium">Maintenance Tracking</p>
                    <p className="mt-1">
                      Set next maintenance date to receive alerts. The system will notify you when maintenance is due.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Documents Tab */}
          {activeTab === "docs" && (
            <div className="space-y-4">
              {/* Insurance Expiry */}
              <div className="space-y-2">
                <Label htmlFor="insurance" className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Insurance Expiry
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start", !formData.insuranceExpiry && "text-muted-foreground")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {formData.insuranceExpiry ? format(new Date(formData.insuranceExpiry), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.insuranceExpiry ? new Date(formData.insuranceExpiry) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setFormData({ ...formData, insuranceExpiry: format(date, "yyyy-MM-dd") });
                        } else {
                          setFormData({ ...formData, insuranceExpiry: "" });
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Registration Expiry */}
              <div className="space-y-2">
                <Label htmlFor="registration" className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Registration Expiry
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start", !formData.registrationExpiry && "text-muted-foreground")}
                      disabled={isSubmitting}
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {formData.registrationExpiry ? format(new Date(formData.registrationExpiry), "MMM d, yyyy") : "Select Date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.registrationExpiry ? new Date(formData.registrationExpiry) : undefined}
                      onSelect={(date) => {
                        if (date instanceof Date) {
                          setFormData({ ...formData, registrationExpiry: format(date, "yyyy-MM-dd") });
                        } else {
                          setFormData({ ...formData, registrationExpiry: "" });
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes" className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Notes
                </Label>
                <textarea
                  id="notes"
                  placeholder="Additional notes about this truck..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full min-h-[80px] p-2 border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          {/* Simulated Badge Notice */}
          <SimulatedBadge
            feature="Truck Management"
            description="Truck CRUD operations, maintenance tracking, and document expiry alerts are simulated. In production, this would integrate with fleet management systems and government databases."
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
                {truck ? "Saving..." : "Creating..."}
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                {truck ? "Save Changes" : "Create Truck"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}