"use client";

import { useState, useEffect, useRef } from "react";
import { useHydrated } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import NextImage from "next/image";
import {
  Building2,
  Truck,
  CreditCard,
  Shield,
  Save,
  AlertTriangle,
  XCircle,
  Trash2,
  Image as ImageIcon,
  FileText,
  Settings as SettingsIcon,
  Zap,
  Database,
  ShoppingCart,
  Smartphone,
  DollarSign,
  Upload,
} from "lucide-react";
import { SimulatedFeaturesDialog } from "@/components/modals/simulated-features-dialog";

interface BusinessInfo {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  logo: string;
  website: string;
}

interface DeliveryConfig {
  enabled: boolean;
  defaultFee: number;
  freeDeliveryThreshold: number;
  serviceAreas: string[];
  maxDistance: number;
}

interface PaymentConfig {
  cash: boolean;
  gcash: boolean;
  maya: boolean;
  bankTransfer: boolean;
  cod: boolean;
  cop: boolean;
  card: boolean;
  check: boolean;
}

interface InventorySettings {
  lowStockThreshold: number;
  trackReservedStock: boolean;
  autoReserveOnOrder: boolean;
  allowNegativeStock: boolean;
  defaultUOM: string;
}

interface POSSettings {
  enableDiscounts: boolean;
  maxDiscountPercent: number;
  maxDiscountAmount: number;
  requireManagerApprovalOverLimit: boolean;
  enableSplitPayments: boolean;
  enableOfflineMode: boolean;
  autoPrintReceipt: boolean;
  receiptFooter: string;
}

interface OrderSettings {
  autoApproveOrders: boolean;
  orderExpiryHours: number;
  allowGuestCheckout: boolean;
  requirePhoneForGuest: boolean;
  enableOrderNotes: boolean;
}

interface SecuritySettings {
  sessionTimeout: number;
  maxFailedAttempts: number;
  lockoutDuration: number;
  require2FA: boolean;
  passwordMinLength: number;
  passwordRequireSpecial: boolean;
  passwordRequireNumber: boolean;
}

const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  name: "Rolando Construction Supply",
  tagline: "Your trusted construction partner",
  address: "123 Rizal Avenue, Manila, Philippines",
  phone: "+63 2 8123 4567",
  email: "info@rcs.com",
  taxId: "123-456-789-000",
  logo: "",
  website: "https://rcs.com",
};

const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  enabled: true,
  defaultFee: 200,
  freeDeliveryThreshold: 5000,
  serviceAreas: ["Manila", "Quezon City", "Makati", "Pasig", "Taguig"],
  maxDistance: 50,
};

const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  cash: true,
  gcash: true,
  maya: true,
  bankTransfer: true,
  cod: true,
  cop: true,
  card: false,
  check: false,
};

const DEFAULT_INVENTORY_SETTINGS: InventorySettings = {
  lowStockThreshold: 10,
  trackReservedStock: true,
  autoReserveOnOrder: true,
  allowNegativeStock: false,
  defaultUOM: "pcs",
};

const DEFAULT_POS_SETTINGS: POSSettings = {
  enableDiscounts: true,
  maxDiscountPercent: 10,
  maxDiscountAmount: 500,
  requireManagerApprovalOverLimit: true,
  enableSplitPayments: true,
  enableOfflineMode: true,
  autoPrintReceipt: false,
  receiptFooter: "Thank you for your business!\nThis is a prototype receipt. Not BIR-compliant.",
};

const DEFAULT_ORDER_SETTINGS: OrderSettings = {
  autoApproveOrders: false,
  orderExpiryHours: 48,
  allowGuestCheckout: true,
  requirePhoneForGuest: true,
  enableOrderNotes: true,
};

const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  sessionTimeout: 60,
  maxFailedAttempts: 5,
  lockoutDuration: 15,
  require2FA: false,
  passwordMinLength: 8,
  passwordRequireSpecial: true,
  passwordRequireNumber: true,
};

export default function SettingsPage() {
  const hydrated = useHydrated();
  const { can } = usePermissions();
  const [activeTab, setActiveTab] = useState("business");
  const [showSimulatedFeatures, setShowSimulatedFeatures] = useState(false);

  // Form states
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>(DEFAULT_BUSINESS_INFO);
  const [deliveryConfig, setDeliveryConfig] = useState<DeliveryConfig>(DEFAULT_DELIVERY_CONFIG);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [inventorySettings, setInventorySettings] = useState<InventorySettings>(DEFAULT_INVENTORY_SETTINGS);
  const [posSettings, setPosSettings] = useState<POSSettings>(DEFAULT_POS_SETTINGS);
  const [orderSettings, setOrderSettings] = useState<OrderSettings>(DEFAULT_ORDER_SETTINGS);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>(DEFAULT_SECURITY_SETTINGS);

  // Load from localStorage on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const saved = localStorage.getItem("rcs-settings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (parsed.businessInfo) setBusinessInfo(parsed.businessInfo);
        if (parsed.deliveryConfig) setDeliveryConfig(parsed.deliveryConfig);
        if (parsed.paymentConfig) setPaymentConfig(parsed.paymentConfig);
        if (parsed.inventorySettings) setInventorySettings(parsed.inventorySettings);
        if (parsed.posSettings) setPosSettings(parsed.posSettings);
        if (parsed.orderSettings) setOrderSettings(parsed.orderSettings);
        if (parsed.securitySettings) setSecuritySettings(parsed.securitySettings);
      } catch (e) {
        console.error("Failed to parse settings:", e);
      }
    }
  }, []);

  // Save to localStorage
  const saveSettings = (key: string, value: unknown) => {
    const saved = localStorage.getItem("rcs-settings");
    const parsed = saved ? JSON.parse(saved) : {};
    parsed[key] = value;
    localStorage.setItem("rcs-settings", JSON.stringify(parsed));
  };

  const handleBusinessSave = () => {
    saveSettings("businessInfo", businessInfo);
    alert("Business information saved (simulated)");
  };

  const handleDeliverySave = () => {
    saveSettings("deliveryConfig", deliveryConfig);
    alert("Delivery configuration saved (simulated)");
  };

  const handlePaymentSave = () => {
    saveSettings("paymentConfig", paymentConfig);
    alert("Payment methods saved (simulated)");
  };

  const handleInventorySave = () => {
    saveSettings("inventorySettings", inventorySettings);
    alert("Inventory settings saved (simulated)");
  };

  const handlePOSSave = () => {
    saveSettings("posSettings", posSettings);
    alert("POS settings saved (simulated)");
  };

  const handleOrderSave = () => {
    saveSettings("orderSettings", orderSettings);
    alert("Order settings saved (simulated)");
  };

  const handleSecuritySave = () => {
    saveSettings("securitySettings", securitySettings);
    alert("Security settings saved (simulated)");
  };

  const canView = can("manage_settings");

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground">Configure system settings and preferences</p>
          </div>
          <SimulatedBadge feature="Settings" />
        </div>
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="h-8 w-3/4 bg-muted animate-pulse rounded mb-4" />
            <div className="space-y-3">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-12 text-center">
            <SettingsIcon className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don&apos;t have permission to manage settings.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Configure system settings and preferences</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Settings" inline size="sm" />
          <Button variant="outline" onClick={() => setShowSimulatedFeatures(true)}>
            <AlertTriangle className="w-4 h-4 mr-2" />
            Simulated Features
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="business"><Building2 className="w-4 h-4 mr-2" />Business</TabsTrigger>
          <TabsTrigger value="delivery"><Truck className="w-4 h-4 mr-2" />Delivery</TabsTrigger>
          <TabsTrigger value="payments"><CreditCard className="w-4 h-4 mr-2" />Payments</TabsTrigger>
          <TabsTrigger value="inventory"><Database className="w-4 h-4 mr-2" />Inventory</TabsTrigger>
          <TabsTrigger value="pos"><Zap className="w-4 h-4 mr-2" />POS</TabsTrigger>
          <TabsTrigger value="orders"><FileText className="w-4 h-4 mr-2" />Orders</TabsTrigger>
          <TabsTrigger value="security"><Shield className="w-4 h-4 mr-2" />Security</TabsTrigger>
        </TabsList>

        {/* Business Info Tab */}
        <TabsContent value="business">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building2 className="w-5 h-5" /> Business Information</CardTitle>
              <CardDescription>Configure your business details displayed across the platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="business-name">Business Name *</Label>
                  <Input id="business-name" value={businessInfo.name} onChange={e => setBusinessInfo({...businessInfo, name: e.target.value})} />
                </div>
                <div>
                  <Label htmlFor="business-tagline">Tagline</Label>
                  <Input id="business-tagline" value={businessInfo.tagline} onChange={e => setBusinessInfo({...businessInfo, tagline: e.target.value})} placeholder="Your trusted construction partner" />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="business-address">Address</Label>
                  <Textarea id="business-address" value={businessInfo.address} onChange={e => setBusinessInfo({...businessInfo, address: e.target.value})} rows={3} />
                </div>
                <div>
                  <Label htmlFor="business-phone">Phone</Label>
                  <Input id="business-phone" value={businessInfo.phone} onChange={e => setBusinessInfo({...businessInfo, phone: e.target.value})} placeholder="+63 2 8123 4567" />
                </div>
                <div>
                  <Label htmlFor="business-email">Email</Label>
                  <Input id="business-email" type="email" value={businessInfo.email} onChange={e => setBusinessInfo({...businessInfo, email: e.target.value})} placeholder="info@rcs.com" />
                </div>
                <div>
                  <Label htmlFor="business-tax">Tax ID (BIR)</Label>
                  <Input id="business-tax" value={businessInfo.taxId} onChange={e => setBusinessInfo({...businessInfo, taxId: e.target.value})} placeholder="123-456-789-000" />
                </div>
                <div>
                  <Label htmlFor="business-website">Website</Label>
                  <Input id="business-website" value={businessInfo.website} onChange={e => setBusinessInfo({...businessInfo, website: e.target.value})} placeholder="https://rcs.com" />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="business-logo">Logo</Label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-muted/50">
                      {businessInfo.logo ? (
                        <NextImage src={businessInfo.logo} alt="Logo" width={80} height={80} className="w-full h-full object-cover rounded" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <Button variant="outline" onClick={() => alert("Logo upload simulated")}>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Logo
                    </Button>
                    {businessInfo.logo && (
                      <Button variant="ghost" size="icon" className="text-destructive" aria-label="Remove logo">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Recommended: 200x200px, PNG/JPG, max 500KB</p>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleBusinessSave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Business Info
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Delivery Tab */}
        <TabsContent value="delivery">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Truck className="w-5 h-5" /> Delivery Configuration</CardTitle>
              <CardDescription>Configure delivery fees, service areas, and options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Switch
                  id="delivery-enabled"
                  checked={deliveryConfig.enabled}
                  onCheckedChange={checked => setDeliveryConfig({...deliveryConfig, enabled: checked})}
                />
                <Label htmlFor="delivery-enabled" className="font-medium">Enable Delivery Service</Label>
              </div>

              <Separator />

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="delivery-fee">Default Delivery Fee (₱)</Label>
                  <Input id="delivery-fee" type="number" value={deliveryConfig.defaultFee} onChange={e => setDeliveryConfig({...deliveryConfig, defaultFee: parseInt(e.target.value) || 0})} min="0" />
                </div>
                <div>
                  <Label htmlFor="delivery-free-threshold">Free Delivery Threshold (₱)</Label>
                  <Input id="delivery-free-threshold" type="number" value={deliveryConfig.freeDeliveryThreshold} onChange={e => setDeliveryConfig({...deliveryConfig, freeDeliveryThreshold: parseInt(e.target.value) || 0})} min="0" />
                </div>
                <div>
                  <Label htmlFor="delivery-max-distance">Max Delivery Distance (km)</Label>
                  <Input id="delivery-max-distance" type="number" value={deliveryConfig.maxDistance} onChange={e => setDeliveryConfig({...deliveryConfig, maxDistance: parseInt(e.target.value) || 50})} min="1" max="200" />
                </div>
              </div>

              <div>
                <Label>Service Areas</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {deliveryConfig.serviceAreas.map((area, i) => (
                    <Badge key={i} variant="secondary" className="gap-1">
                      {area}
                      <button onClick={() => setDeliveryConfig({...deliveryConfig, serviceAreas: deliveryConfig.serviceAreas.filter((_, idx) => idx !== i)})} className="ml-1">
                        <XCircle className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                  <Input
                    placeholder="Add area..."
                    className="w-48"
                    onKeyDown={e => {
                      if (e.key === "Enter" && e.currentTarget.value.trim()) {
                        setDeliveryConfig({...deliveryConfig, serviceAreas: [...deliveryConfig.serviceAreas, e.currentTarget.value.trim()]});
                        e.currentTarget.value = "";
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleDeliverySave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Delivery Config
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CreditCard className="w-5 h-5" /> Payment Methods</CardTitle>
              <CardDescription>Enable/disable payment methods available to customers and POS</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {Object.entries({
                  cash: { label: "Cash", icon: <DollarSign className="w-4 h-4" /> },
                  gcash: { label: "GCash", icon: <Smartphone className="w-4 h-4" /> },
                  maya: { label: "Maya", icon: <Smartphone className="w-4 h-4" /> },
                  bankTransfer: { label: "Bank Transfer", icon: <Building2 className="w-4 h-4" /> },
                  cod: { label: "Cash on Delivery", icon: <Truck className="w-4 h-4" /> },
                  cop: { label: "Cash on Pickup", icon: <ShoppingCart className="w-4 h-4" /> },
                  card: { label: "Credit/Debit Card", icon: <CreditCard className="w-4 h-4" /> },
                  check: { label: "Check", icon: <FileText className="w-4 h-4" /> },
                }).map(([key, config]) => (
                  <Label key={key} className="flex items-center gap-3 p-4 border rounded-lg cursor-pointer hover:bg-accent transition-colors">
                    <Switch
                      checked={paymentConfig[key as keyof PaymentConfig]}
                      onCheckedChange={checked => setPaymentConfig({...paymentConfig, [key]: checked})}
                    />
                    <span className="flex items-center gap-2 flex-1">
                      {config.icon}
                      <span>{config.label}</span>
                    </span>
                    {["card", "check"].includes(key) && (
                      <SimulatedBadge feature={config.label} inline size="sm" />
                    )}
                  </Label>
                ))}
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handlePaymentSave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Payment Methods
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Inventory Tab */}
        <TabsContent value="inventory">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Database className="w-5 h-5" /> Inventory Settings</CardTitle>
              <CardDescription>Configure stock tracking, thresholds, and default units</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="inv-low-threshold">Default Low Stock Threshold</Label>
                  <Input id="inv-low-threshold" type="number" value={inventorySettings.lowStockThreshold} onChange={e => setInventorySettings({...inventorySettings, lowStockThreshold: parseInt(e.target.value) || 10})} min="1" />
                </div>
                <div>
                  <Label htmlFor="inv-default-uom">Default Unit of Measure</Label>
                  <Select value={inventorySettings.defaultUOM} onValueChange={v => setInventorySettings({...inventorySettings, defaultUOM: v})}>
                    <SelectTrigger id="inv-default-uom">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["pcs", "box", "pack", "bag", "kg", "g", "m", "cm", "liter", "ml", "set", "unit"].map(u => (
                        <SelectItem key={u} value={u}>{u}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={inventorySettings.trackReservedStock}
                    onCheckedChange={checked => setInventorySettings({...inventorySettings, trackReservedStock: checked})}
                  />
                  <span>Track Reserved Stock (for online orders)</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={inventorySettings.autoReserveOnOrder}
                    onCheckedChange={checked => setInventorySettings({...inventorySettings, autoReserveOnOrder: checked})}
                  />
                  <span>Auto-Reserve Stock on Order Submission</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={inventorySettings.allowNegativeStock}
                    onCheckedChange={checked => setInventorySettings({...inventorySettings, allowNegativeStock: checked})}
                  />
                  <span>Allow Negative Stock (for adjustments)</span>
                </Label>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleInventorySave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Inventory Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* POS Tab */}
        <TabsContent value="pos">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Zap className="w-5 h-5" /> POS Settings</CardTitle>
              <CardDescription>Configure POS behavior, discounts, and receipt options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="pos-max-discount-pct">Max Discount % (Assistant)</Label>
                  <Input id="pos-max-discount-pct" type="number" value={posSettings.maxDiscountPercent} onChange={e => setPosSettings({...posSettings, maxDiscountPercent: parseInt(e.target.value) || 0})} min="0" max="100" />
                </div>
                <div>
                  <Label htmlFor="pos-max-discount-amt">Max Discount Amount (₱)</Label>
                  <Input id="pos-max-discount-amt" type="number" value={posSettings.maxDiscountAmount} onChange={e => setPosSettings({...posSettings, maxDiscountAmount: parseInt(e.target.value) || 0})} min="0" />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={posSettings.enableDiscounts}
                    onCheckedChange={checked => setPosSettings({...posSettings, enableDiscounts: checked})}
                  />
                  <span>Enable Discounts</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={posSettings.requireManagerApprovalOverLimit}
                    onCheckedChange={checked => setPosSettings({...posSettings, requireManagerApprovalOverLimit: checked})}
                  />
                  <span>Require Manager Approval for Discounts Over Limit</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={posSettings.enableSplitPayments}
                    onCheckedChange={checked => setPosSettings({...posSettings, enableSplitPayments: checked})}
                  />
                  <span>Enable Split Payments</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={posSettings.enableOfflineMode}
                    onCheckedChange={checked => setPosSettings({...posSettings, enableOfflineMode: checked})}
                  />
                  <span>Enable Offline Mode <SimulatedBadge feature="Offline POS" inline size="sm" /></span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={posSettings.autoPrintReceipt}
                    onCheckedChange={checked => setPosSettings({...posSettings, autoPrintReceipt: checked})}
                  />
                  <span>Auto-Print Receipt After Sale</span>
                </Label>
              </div>

              <div>
                <Label htmlFor="pos-receipt-footer">Receipt Footer Text</Label>
                <Textarea id="pos-receipt-footer" value={posSettings.receiptFooter} onChange={e => setPosSettings({...posSettings, receiptFooter: e.target.value})} rows={4} />
                <p className="text-sm text-muted-foreground mt-1">Includes prototype disclaimer automatically</p>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handlePOSSave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save POS Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Orders Tab */}
        <TabsContent value="orders">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="w-5 h-5" /> Order Settings</CardTitle>
              <CardDescription>Configure online order workflow and customer options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="order-expiry">Order Expiry (hours)</Label>
                  <Input id="order-expiry" type="number" value={orderSettings.orderExpiryHours} onChange={e => setOrderSettings({...orderSettings, orderExpiryHours: parseInt(e.target.value) || 48})} min="1" max="168" />
                  <p className="text-sm text-muted-foreground mt-1">Orders auto-expire after this many hours if not approved</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={orderSettings.autoApproveOrders}
                    onCheckedChange={checked => setOrderSettings({...orderSettings, autoApproveOrders: checked})}
                  />
                  <span>Auto-Approve Orders (skip manual approval)</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={orderSettings.allowGuestCheckout}
                    onCheckedChange={checked => setOrderSettings({...orderSettings, allowGuestCheckout: checked})}
                  />
                  <span>Allow Guest Checkout</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={orderSettings.requirePhoneForGuest}
                    onCheckedChange={checked => setOrderSettings({...orderSettings, requirePhoneForGuest: checked})}
                  />
                  <span>Require Phone for Guest Checkout</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={orderSettings.enableOrderNotes}
                    onCheckedChange={checked => setOrderSettings({...orderSettings, enableOrderNotes: checked})}
                  />
                  <span>Enable Order Notes</span>
                </Label>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleOrderSave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Order Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Shield className="w-5 h-5" /> Security Settings</CardTitle>
              <CardDescription>Configure authentication, session, and password policies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="sec-session-timeout">Session Timeout (minutes)</Label>
                  <Input id="sec-session-timeout" type="number" value={securitySettings.sessionTimeout} onChange={e => setSecuritySettings({...securitySettings, sessionTimeout: parseInt(e.target.value) || 60})} min="5" max="1440" />
                </div>
                <div>
                  <Label htmlFor="sec-max-failed">Max Failed Login Attempts</Label>
                  <Input id="sec-max-failed" type="number" value={securitySettings.maxFailedAttempts} onChange={e => setSecuritySettings({...securitySettings, maxFailedAttempts: parseInt(e.target.value) || 5})} min="1" max="20" />
                </div>
                <div>
                  <Label htmlFor="sec-lockout">Lockout Duration (minutes)</Label>
                  <Input id="sec-lockout" type="number" value={securitySettings.lockoutDuration} onChange={e => setSecuritySettings({...securitySettings, lockoutDuration: parseInt(e.target.value) || 15})} min="1" max="1440" />
                </div>
                <div>
                  <Label htmlFor="sec-min-length">Min Password Length</Label>
                  <Input id="sec-min-length" type="number" value={securitySettings.passwordMinLength} onChange={e => setSecuritySettings({...securitySettings, passwordMinLength: parseInt(e.target.value) || 8})} min="4" max="64" />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={securitySettings.require2FA}
                    onCheckedChange={checked => setSecuritySettings({...securitySettings, require2FA: checked})}
                  />
                  <span>Require Two-Factor Authentication <SimulatedBadge feature="2FA" inline size="sm" /></span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={securitySettings.passwordRequireSpecial}
                    onCheckedChange={checked => setSecuritySettings({...securitySettings, passwordRequireSpecial: checked})}
                  />
                  <span>Require Special Characters in Password</span>
                </Label>
                <Label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={securitySettings.passwordRequireNumber}
                    onCheckedChange={checked => setSecuritySettings({...securitySettings, passwordRequireNumber: checked})}
                  />
                  <span>Require Numbers in Password</span>
                </Label>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleSecuritySave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Security Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Simulated Features Dialog */}
      <SimulatedFeaturesDialog open={showSimulatedFeatures} onOpenChange={setShowSimulatedFeatures} />
    </div>
  );
}