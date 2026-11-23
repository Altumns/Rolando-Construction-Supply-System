"use client";

import * as React from "react";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartItems, useCartSubtotal, useCartTotalItems, useCartStoreHydrated, useCartActions } from "@/lib/store/useCartStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useSettingsStore, useSettingsStoreHydrated } from "@/lib/store/useSettingsStore";
import { useOrderStoreHydrated, useOrderActions } from "@/lib/store/useOrderStore";
import { useCustomerStore } from "@/lib/store/useCustomerStore";
import type { CustomerAddress } from "@/types/entities";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, generateId } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
  CreditCard,
  Truck,
  Package,
  User,
  MapPin,
  Loader2,
  AlertCircle,
  CheckCircle,
  Lock,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

// Payment method types
type PaymentMethod = "cod" | "gcash" | "maya" | "bank-transfer";

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: React.ReactNode; description: string }[] = [
  {
    value: "cod",
    label: "Cash on Delivery",
    icon: <CreditCard className="w-5 h-5" />,
    description: "Pay when your order arrives",
  },
  {
    value: "gcash",
    label: "GCash",
    icon: <span className="text-green-600 font-bold">GCash</span>,
    description: "Pay with your GCash wallet",
  },
  {
    value: "maya",
    label: "Maya",
    icon: <span className="text-green-600 font-bold">Maya</span>,
    description: "Pay with your Maya wallet",
  },
  {
    value: "bank-transfer",
    label: "Bank Transfer",
    icon: <Package className="w-5 h-5" />,
    description: "Transfer to our bank account",
  },
];

export default function ShopCheckout() {
  const router = useRouter();
  const hydrated = useCartStoreHydrated();
  const settingsHydrated = useSettingsStoreHydrated();
  const orderHydrated = useOrderStoreHydrated();
  const cartItems = useCartItems();
  const subtotal = useCartSubtotal();
  const totalItems = useCartTotalItems();
  const { clearCart, validateStock } = useCartActions();
  const { currentUser, isAuthenticated } = useAuthStore();
  const getCustomer = useCustomerStore((state) => state.getCustomer);
  const { baseFee: DELIVERY_FEE = 250, freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD = 5000 } = useSettingsStore((state) => state.deliveryConfig);
  const taxRate = useSettingsStore((state) => state.taxRate);
  const { createOrder } = useOrderActions();
  const { toast } = useToast();

  // Form state
  const [step, setStep] = useState<"auth" | "details" | "payment" | "review">("auth");
    const [isSubmitting, setIsSubmitting] = useState(false);

  // Auth state
  const [authMode, setAuthMode] = useState<"guest" | "login" | "register">("guest");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");

  // Checkout details
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [newAddress, setNewAddress] = useState<CustomerAddress>({
    id: "",
    label: "Home",
    recipientName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    province: "",
    postalCode: "",
    isDefault: false,
  });
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Reference numbers for digital payments
  const [gcashRef, setGcashRef] = useState("");
  const [mayaRef, setMayaRef] = useState("");
  const [bankRef, setBankRef] = useState("");

  // Computed values
  const customer = currentUser && isAuthenticated ? getCustomer(currentUser.id) : null;
  const savedAddresses = customer?.addresses || [];

  const discountAmount = 0;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * taxRate;
  const deliveryFee = deliveryMethod === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const totalAmount = taxableAmount + taxAmount + deliveryFee;

// Minimum delivery date (tomorrow) - computed once to avoid Date.now() in render
const minDeliveryDate = useMemo(() => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
}, []);

// Stock validation
  const stockValidation = useMemo(() => {
    return validateStock();
  }, [validateStock]);

  // Check if we can proceed
  const canProceed = useMemo(() => {
    if (step === "auth") {
      if (authMode === "guest") return true;
      if (authMode === "login") return email && password;
      if (authMode === "register") return registerName && registerPhone && email && password;
    }
    if (step === "details") {
      if (deliveryMethod === "delivery") {
        return (selectedAddressId || newAddress.addressLine1) && deliveryDate;
      }
      return true;
    }
    if (step === "payment") {
      if (paymentMethod === "gcash") return gcashRef.trim().length > 0;
      if (paymentMethod === "maya") return mayaRef.trim().length > 0;
      if (paymentMethod === "bank-transfer") return bankRef.trim().length > 0;
      return true;
    }
    if (step === "review") {
      return termsAccepted;
    }
    return false;
  }, [step, authMode, email, password, registerName, registerPhone, deliveryMethod, selectedAddressId, newAddress, deliveryDate, paymentMethod, gcashRef, mayaRef, bankRef, termsAccepted]);

  // Initialize step based on auth state
/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (hydrated && isAuthenticated) {
      setStep("details");
      // Pre-fill from customer profile
      if (customer) {
        setEmail(customer.email || "");
        setNewAddress((prev) => ({
          ...prev,
          name: customer.name,
          phone: customer.phone,
        }));
      }
    }
  }, [hydrated, isAuthenticated, customer]);
/* eslint-enable react-hooks/set-state-in-effect */

// Set minimum delivery date to tomorrow
/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minDate = tomorrow.toISOString().split("T")[0];
    if (!deliveryDate || deliveryDate < minDate) {
      setDeliveryDate(minDate);
    }
  }, [deliveryDate]);
/* eslint-enable react-hooks/set-state-in-effect */

  const handleNext = async () => {
    if (step === "auth") {
      if (authMode === "guest") {
        setStep("details");
      } else if (authMode === "login") {
        // Simulated login - in real app would call auth API
        toast({ title: "Login Successful", description: "Welcome back!" });
        setStep("details");
      } else if (authMode === "register") {
        // Simulated registration
        toast({ title: "Account Created", description: "Welcome to RCS!" });
        setStep("details");
      }
    } else if (step === "details") {
      setStep("payment");
    } else if (step === "payment") {
      setStep("review");
    }
  };

  const handleBack = () => {
    if (step === "details") setStep("auth");
    else if (step === "payment") setStep("details");
    else if (step === "review") setStep("payment");
  };

  const handleSubmitOrder = async () => {
    if (!stockValidation.valid) {
      toast({
        title: "Stock Issue",
        description: stockValidation.errors.join(". "),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Build order items
      const orderItems = cartItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        variationId: item.variationId,
        variationName: item.variationName,
        sku: item.variationSku,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      }));

      // Build shipping address
      const displayAddress = selectedAddress || (newAddress.addressLine1 ? newAddress : null);
      const shippingAddress = displayAddress
        ? {
            id: displayAddress.id || generateId("addr"),
            label: displayAddress.label,
            recipientName: displayAddress.recipientName,
            phone: displayAddress.phone,
            addressLine1: displayAddress.addressLine1,
            addressLine2: displayAddress.addressLine2,
            city: displayAddress.city,
            province: displayAddress.province,
            postalCode: displayAddress.postalCode,
            isDefault: displayAddress.isDefault,
            deliveryInstructions: notes,
          }
        : undefined;

      if (!shippingAddress) {
        throw new Error("Delivery address is required");
      }

      // Create order using Order Store (handles stock reservation internally)
      const order = createOrder({
        customerId: currentUser && isAuthenticated ? currentUser.id : undefined,
        guestEmail: !isAuthenticated ? email : undefined,
        guestPhone: !isAuthenticated ? registerPhone || newAddress.phone : undefined,
        items: orderItems,
        shippingAddress,
        billingAddress: shippingAddress,
        paymentMethod,
        paymentReference: paymentMethod === "gcash" ? gcashRef : paymentMethod === "maya" ? mayaRef : paymentMethod === "bank-transfer" ? bankRef : undefined,
        deliveryDate,
        deliveryTimeSlot,
        notes,
      });

      if (!order) {
        throw new Error("Failed to create order. Stock may be insufficient.");
      }

      // Clear cart
      clearCart();

      toast({
        title: "Order Placed Successfully!",
        description: `Your order ${order.orderNumber} has been confirmed. A confirmation has been sent to ${email || "your phone"}.`,
      });

      // Redirect to order confirmation
      router.push(`/shop/account/orders?order=${order.orderNumber}`);
    } catch {
      toast({
        title: "Order Failed",
        description: "Failed to place order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSelectedAddress = () => {
    if (selectedAddressId) {
      return savedAddresses.find((a: CustomerAddress) => a.id === selectedAddressId);
    }
    return null;
  };

  const selectedAddress = getSelectedAddress();
  const displayAddress = selectedAddress || (newAddress.addressLine1 ? newAddress : null);

  if (!hydrated || !settingsHydrated || !orderHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <ShoppingCart className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Your Cart is Empty</h1>
        <p className="text-muted-foreground mb-8">Add some products before checking out.</p>
        <Button asChild size="lg" className="gap-2">
          <Link href="/shop/products">
            <ArrowLeft className="w-4 h-4" />
            Continue Shopping
          </Link>
        </Button>
      </div>
    );
  }

  // Progress Steps
  const steps = [
    { id: "auth", label: "Account", icon: User },
    { id: "details", label: "Delivery", icon: Truck },
    { id: "payment", label: "Payment", icon: CreditCard },
    { id: "review", label: "Review", icon: CheckCircle },
  ];

  const currentStepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Checkout</h1>
          <p className="text-muted-foreground mt-1">
            {totalItems} item{totalItems !== 1 ? "s" : ""} • {formatCurrency(totalAmount)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Checkout" inline size="sm" />
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="hidden lg:flex items-center justify-between">
        {steps.map((s, i) => (
          <React.Fragment key={s.id}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all",
                  i < currentStepIndex
                    ? "bg-primary text-primary-foreground"
                    : i === currentStepIndex
                    ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {i < currentStepIndex ? <CheckCircle className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
              </div>
              <span className={cn("text-xs mt-1 font-medium", i <= currentStepIndex ? "text-foreground" : "text-muted-foreground")}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-1 mx-2",
                  i < currentStepIndex ? "bg-primary" : "bg-border"
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Mobile Progress */}
      <div className="lg:hidden flex items-center justify-between text-sm">
        {steps.map((s, i) => (
          <div key={s.id} className="flex flex-col items-center gap-1">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium",
                i < currentStepIndex ? "bg-primary text-primary-foreground" : i === currentStepIndex ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
              )}
            >
              {i < currentStepIndex ? <CheckCircle className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
            </div>
            <span className={cn("text-xs", i <= currentStepIndex ? "font-medium" : "text-muted-foreground")}>
              {s.label}
            </span>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Form Steps */}
        <div className="lg:col-span-2 space-y-4">
          {/* Step 1: Account */}
          {step === "auth" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Account</CardTitle>
                <CardDescription>
                  {isAuthenticated
                    ? "You're logged in. Continue as " + (currentUser?.name || "Customer")
                    : "Choose how you'd like to proceed"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isAuthenticated ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      {(["guest", "login", "register"] as const).map((mode) => (
                        <Button
                          key={mode}
                          variant={authMode === mode ? "default" : "outline"}
                          className="h-24 flex-col gap-2"
                          onClick={() => setAuthMode(mode)}
                        >
                          {mode === "guest" && <User className="w-6 h-6" />}
                          {mode === "login" && <Lock className="w-6 h-6" />}
                          {mode === "register" && <User className="w-6 h-6" />}
                          <span className="font-medium capitalize">{mode}</span>
                          <span className="text-xs text-muted-foreground">
                            {mode === "guest" && "Quick checkout"}
                            {mode === "login" && "Existing account"}
                            {mode === "register" && "Create account"}
                          </span>
                        </Button>
                      ))}
                    </div>

                    {authMode === "login" && (
                      <div className="space-y-3 pt-4 border-t">
                        <h4 className="font-medium">Sign In</h4>
                        <div className="grid gap-3">
                          <div>
                            <Label htmlFor="login-email">Email</Label>
                            <Input
                              id="login-email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                            />
                          </div>
                          <div>
                            <Label htmlFor="login-password">Password</Label>
                            <Input
                              id="login-password"
                              type="password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {authMode === "register" && (
                      <div className="space-y-3 pt-4 border-t">
                        <h4 className="font-medium">Create Account</h4>
                        <div className="grid gap-3">
                          <div>
                            <Label htmlFor="reg-name">Full Name</Label>
                            <Input
                              id="reg-name"
                              value={registerName}
                              onChange={(e) => setRegisterName(e.target.value)}
                              placeholder="Juan Dela Cruz"
                            />
                          </div>
                          <div>
                            <Label htmlFor="reg-phone">Phone Number</Label>
                            <Input
                              id="reg-phone"
                              type="tel"
                              value={registerPhone}
                              onChange={(e) => setRegisterPhone(e.target.value)}
                              placeholder="+63 9XX XXX XXXX"
                            />
                          </div>
                          <div>
                            <Label htmlFor="reg-email">Email</Label>
                            <Input
                              id="reg-email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                            />
                          </div>
                          <div>
                            <Label htmlFor="reg-password">Password</Label>
                            <Input
                              id="reg-password"
                              type="password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{currentUser?.name}</p>
                        <p className="text-sm text-muted-foreground">{currentUser?.email}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setAuthMode("guest")}>
                      Continue as Guest
                    </Button>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button onClick={handleNext} disabled={!canProceed} className="w-full sm:w-auto">
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Delivery Details */}
          {step === "details" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Delivery Details</CardTitle>
                <CardDescription>Where and when should we deliver your order?</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Delivery Method */}
                <div>
                  <h4 className="font-medium mb-3">Delivery Method</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant={deliveryMethod === "delivery" ? "default" : "outline"}
                      className="h-24 flex-col gap-2 text-left"
                      onClick={() => setDeliveryMethod("delivery")}
                    >
                      <Truck className="w-6 h-6" />
                      <span className="font-medium">Delivery</span>
                      <span className="text-xs text-muted-foreground">
                        {subtotal >= FREE_DELIVERY_THRESHOLD ? "Free" : formatCurrency(DELIVERY_FEE)}
                      </span>
                    </Button>
                    <Button
                      variant={deliveryMethod === "pickup" ? "default" : "outline"}
                      className="h-24 flex-col gap-2 text-left"
                      onClick={() => setDeliveryMethod("pickup")}
                    >
                      <Package className="w-6 h-6" />
                      <span className="font-medium">Pickup</span>
                      <span className="text-xs text-muted-foreground">Free</span>
                    </Button>
                  </div>
                </div>

                {/* Address Selection (Delivery only) */}
                {deliveryMethod === "delivery" && (
                  <div className="space-y-4">
                    <h4 className="font-medium">Delivery Address</h4>

                    {savedAddresses.length > 0 && (
                      <div className="space-y-2">
                        <Label className="block text-sm font-medium mb-2">Saved Addresses</Label>
                        <RadioGroup value={selectedAddressId} onValueChange={setSelectedAddressId}>
                          {savedAddresses.map((addr: CustomerAddress) => (
                            <div
                              key={addr.id}
                              className={cn(
                                "relative border rounded-lg p-4 cursor-pointer transition-colors",
                                selectedAddressId === addr.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                              )}
                            >
                              <RadioGroupItem value={addr.id} className="absolute inset-0 opacity-0" />
                              <div className="flex items-start gap-3">
                                <MapPin className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                                <div className="flex-1">
                                  <p className="font-medium">{addr.recipientName}</p>
                                  <p className="text-sm text-muted-foreground">{addr.phone}</p>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {addr.addressLine1}
                                    {addr.addressLine2 && `, ${addr.addressLine2}`}
                                    {`, ${addr.city}, ${addr.province} ${addr.postalCode}`}
                                  </p>
                                  {addr.isDefault && (
                                    <Badge variant="secondary" className="mt-2 text-xs">Default</Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                          <div
                            className={cn(
                              "relative border-2 border-dashed rounded-lg p-4 cursor-pointer transition-colors",
                              !selectedAddressId && newAddress.addressLine1 ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                            )}
                          >
                            <RadioGroupItem value="new" className="absolute inset-0 opacity-0" />
                            <div className="flex items-center gap-3 text-center py-4">
                              <span className="flex-1 text-muted-foreground">+ Add New Address</span>
                            </div>
                          </div>
                        </RadioGroup>
                      </div>
                    )}

                    {/* New Address Form */}
                    {!selectedAddressId || selectedAddressId === "new" || savedAddresses.length === 0 ? (
                      <div className="space-y-3 pt-4 border-t">
                        <h4 className="font-medium">New Delivery Address</h4>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <Label htmlFor="addr-name">Recipient Name *</Label>
                            <Input
                              id="addr-name"
                              value={newAddress.recipientName}
                              onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })}
                              placeholder="Juan Dela Cruz"
                            />
                          </div>
                          <div>
                            <Label htmlFor="addr-phone">Phone Number *</Label>
                            <Input
                              id="addr-phone"
                              type="tel"
                              value={newAddress.phone}
                              onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                              placeholder="+63 9XX XXX XXXX"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Label htmlFor="addr-line1">Address Line 1 *</Label>
                            <Input
                              id="addr-line1"
                              value={newAddress.addressLine1}
                              onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
                              placeholder="Unit 123, Building Name"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Label htmlFor="addr-line2">Address Line 2</Label>
                            <Input
                              id="addr-line2"
                              value={newAddress.addressLine2}
                              onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
                              placeholder="Barangay, Subdivision (Optional)"
                            />
                          </div>
                          <div>
                            <Label htmlFor="addr-city">City / Municipality *</Label>
                            <Input
                              id="addr-city"
                              value={newAddress.city}
                              onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                              placeholder="Quezon City"
                            />
                          </div>
                          <div>
                            <Label htmlFor="addr-province">Province *</Label>
                            <Select value={newAddress.province} onValueChange={(v) => setNewAddress({ ...newAddress, province: v })}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select Province" />
                              </SelectTrigger>
                              <SelectContent>
                                {["Metro Manila", "Cavite", "Laguna", "Batangas", "Rizal", "Bulacan", "Pampanga", "Bataan", "Zambales", "Tarlac", "Nueva Ecija", "Pangasinan", "La Union", "Ilocos Sur", "Ilocos Norte", "Cagayan", "Isabela", "Nueva Vizcaya", "Quirino", "Aurora", "Quezon", "Batangas", "Rizal"].map((p) => (
                                  <SelectItem key={p} value={p}>{p}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="addr-postal">Postal Code *</Label>
                            <Input
                              id="addr-postal"
                              value={newAddress.postalCode}
                              onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                              placeholder="1100"
                              maxLength={4}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Label className="flex items-center gap-2">
                              <Checkbox
                                checked={newAddress.isDefault}
                                onCheckedChange={(c: boolean) => setNewAddress({ ...newAddress, isDefault: c })}
                              />
                              <span className="text-sm">Set as default address</span>
                            </Label>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Delivery Schedule */}
                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-medium">Delivery Schedule</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="delivery-date">Preferred Delivery Date *</Label>
                      <Input
                        id="delivery-date"
                        type="date"
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        min={minDeliveryDate}
                      />
                    </div>
                    <div>
                      <Label htmlFor="delivery-time">Time Slot</Label>
                      <Select value={deliveryTimeSlot} onValueChange={setDeliveryTimeSlot}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select time slot" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">8:00 AM - 12:00 PM</SelectItem>
                          <SelectItem value="afternoon">1:00 PM - 5:00 PM</SelectItem>
                          <SelectItem value="anytime">Anytime (8 AM - 5 PM)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Order Notes */}
                <div>
                  <Label htmlFor="notes">Order Notes (Optional)</Label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Special instructions, gate code, landmark, etc."
                    className="w-full h-24 p-3 border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-ring resize-none"
                    rows={4}
                  />
                </div>

                {/* Navigation */}
                <div className="flex justify-between pt-4 border-t">
                  <Button variant="outline" onClick={handleBack}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button onClick={handleNext} disabled={!canProceed}>
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Payment */}
          {step === "payment" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payment Method</CardTitle>
                <CardDescription>How would you like to pay?</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <RadioGroup value={paymentMethod} onValueChange={(value: string) => setPaymentMethod(value as PaymentMethod)}>
                  {PAYMENT_METHODS.map((method) => (
                    <div
                      key={method.value}
                      className={cn(
                        "relative border rounded-lg p-4 cursor-pointer transition-colors",
                        paymentMethod === method.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                      )}
                    >
                      <RadioGroupItem value={method.value} className="absolute inset-0 opacity-0" />
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                          {method.icon}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{method.label}</p>
                          <p className="text-sm text-muted-foreground">{method.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </RadioGroup>

                {/* Reference Number Fields */}
                {(paymentMethod === "gcash" || paymentMethod === "maya" || paymentMethod === "bank-transfer") && (
                  <div className="space-y-3 pt-4 border-t">
                    <h4 className="font-medium">Reference Number</h4>
                    <p className="text-sm text-muted-foreground">
                      Please enter the transaction reference number from your payment app
                    </p>
                    <Input
                      placeholder={
                        paymentMethod === "gcash"
                          ? "GCash Reference Number"
                          : paymentMethod === "maya"
                          ? "Maya Reference Number"
                          : "Bank Transfer Reference Number"
                      }
                      value={
                        paymentMethod === "gcash"
                          ? gcashRef
                          : paymentMethod === "maya"
                          ? mayaRef
                          : bankRef
                      }
                      onChange={(e) => {
                        if (paymentMethod === "gcash") setGcashRef(e.target.value);
                        else if (paymentMethod === "maya") setMayaRef(e.target.value);
                        else setBankRef(e.target.value);
                      }}
                    />
                  </div>
                )}

                {/* Navigation */}
                <div className="flex justify-between pt-4 border-t">
                  <Button variant="outline" onClick={handleBack}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button onClick={handleNext} disabled={!canProceed}>
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 4: Review */}
          {step === "review" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Review Order</CardTitle>
                <CardDescription>Please review your order before placing it</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Order Items */}
                <div className="space-y-3">
                  <h4 className="font-medium">Order Items</h4>
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                      <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                        <Package className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium line-clamp-1">{item.productName}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.variationName || "Default"} • Qty: {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium text-foreground">{formatCurrency(item.unitPrice * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                {/* Delivery Info */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Truck className="w-4 h-4" />
                      Delivery
                    </h4>
                    <p className="text-sm capitalize">{deliveryMethod}</p>
                    {deliveryMethod === "delivery" && displayAddress && (
                      <div className="mt-2 text-sm text-muted-foreground">
                        <p>{displayAddress.recipientName}</p>
                        <p>{displayAddress.phone}</p>
                        <p>
                          {displayAddress.addressLine1}
                          {displayAddress.addressLine2 && `, ${displayAddress.addressLine2}`}
                          {`, ${displayAddress.city}, ${displayAddress.province} ${displayAddress.postalCode}`}
                        </p>
                      </div>
                    )}
                    {deliveryMethod === "delivery" && deliveryDate && (
                      <p className="text-sm text-muted-foreground mt-2">
                        {new Date(deliveryDate).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                        {deliveryTimeSlot && ` • ${deliveryTimeSlot.replace("morning", "8 AM - 12 PM").replace("afternoon", "1 PM - 5 PM").replace("anytime", "Anytime")}`}
                      </p>
                    )}
                  </div>

                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Payment
                    </h4>
                    <p className="text-sm capitalize">
                      {PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.label || paymentMethod}
                    </p>
                    {(paymentMethod === "gcash" && gcashRef) && (
                      <p className="text-sm text-muted-foreground mt-1">Ref: {gcashRef}</p>
                    )}
                    {(paymentMethod === "maya" && mayaRef) && (
                      <p className="text-sm text-muted-foreground mt-1">Ref: {mayaRef}</p>
                    )}
                    {(paymentMethod === "bank-transfer" && bankRef) && (
                      <p className="text-sm text-muted-foreground mt-1">Ref: {bankRef}</p>
                    )}
                  </div>
                </div>

                {/* Terms */}
                <div className="flex items-start gap-3 pt-4 border-t">
                  <Checkbox
                    checked={termsAccepted}
                    onCheckedChange={(checked: boolean) => setTermsAccepted(checked)}
                    id="terms"
                  />
                  <Label htmlFor="terms" className="text-sm text-muted-foreground mt-1">
                    I agree to the <a href="#" className="text-primary hover:underline">Terms of Service</a> and <a href="#" className="text-primary hover:underline">Privacy Policy</a>. I understand this is a prototype order.
                  </Label>
                </div>

                {/* Stock Reservation Notice */}
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-amber-800">
                      <p className="font-medium mb-1">Stock Reservation</p>
                      <p>Upon placing your order, stock will be reserved for your items. If the order is not confirmed within 24 hours, the reservation will be released.</p>
                    </div>
                  </div>
                </div>

                {/* Navigation */}
                <div className="flex justify-between pt-4 border-t">
                  <Button variant="outline" onClick={handleBack}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    onClick={handleSubmitOrder}
                    disabled={!canProceed || isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Placing Order...
                      </>
                    ) : (
                      <>
                        Place Order
                        <CheckCircle className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal ({cartItems.length} items)</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">VAT (12%)</span>
                  <span className="font-medium">{formatCurrency(taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Delivery
                    {deliveryMethod === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD && (
                      <span className="ml-1 text-xs text-muted-foreground">(Free over ₱{FREE_DELIVERY_THRESHOLD.toLocaleString()})</span>
                    )}
                  </span>
                  <span className="font-medium">{deliveryFee > 0 ? formatCurrency(deliveryFee) : "Free"}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-xl font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              {deliveryMethod === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    Add {formatCurrency(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery!
                  </p>
                </div>
              )}

              <div className="text-xs text-center text-muted-foreground pt-4 border-t">
                <p>This is a prototype checkout. No real payment will be processed.</p>
                <p className="mt-1">Stock will be reserved upon order submission.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}