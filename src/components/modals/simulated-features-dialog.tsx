"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import {
  AlertTriangle,
  CheckCircle,
  WifiOff,
  Database,
  Mail,
  Smartphone,
  MapPin,
  CreditCard,
  Camera,
  Lock,
  Cloud,
  RefreshCw,
  Eye,
  ExternalLink,
  Shield,
  Building2,
  Bell,
  Globe,
  FileText,
} from "lucide-react";

interface SimulatedFeature {
  id: string;
  name: string;
  description: string;
  category: string;
  realBackendNeeded: string[];
  status: "simulated" | "partial" | "real";
  icon: React.ReactNode;
}

const SIMULATED_FEATURES: SimulatedFeature[] = [
  // Authentication & Users
  {
    id: "auth",
    name: "Authentication",
    description: "User login, registration, password reset, session management",
    category: "Authentication",
    realBackendNeeded: ["User database", "Password hashing (bcrypt)", "JWT/OAuth tokens", "Email verification", "Rate limiting"],
    status: "simulated",
    icon: <Lock className="w-4 h-4" />,
  },
  {
    id: "2fa",
    name: "Two-Factor Authentication",
    description: "TOTP-based 2FA with QR code setup and backup codes",
    category: "Authentication",
    realBackendNeeded: ["TOTP secret storage", "QR code generation", "Backup code generation", "Rate limiting"],
    status: "simulated",
    icon: <Shield className="w-4 h-4" />,
  },
  {
    id: "role-switching",
    name: "Role Switching",
    description: "Instant role switching for demo/testing without logout",
    category: "Authentication",
    realBackendNeeded: ["Session management", "Permission validation"],
    status: "simulated",
    icon: <RefreshCw className="w-4 h-4" />,
  },

  // Database & Persistence
  {
    id: "localstorage",
    name: "localStorage Persistence",
    description: "All app data persisted in browser localStorage",
    category: "Data Persistence",
    realBackendNeeded: ["PostgreSQL/MySQL database", "ORM (Prisma/Drizzle)", "Migrations", "Connection pooling"],
    status: "simulated",
    icon: <Database className="w-4 h-4" />,
  },
  {
    id: "indexeddb",
    name: "IndexedDB (Photos/Offline)",
    description: "Proof-of-delivery photos and offline POS queue stored in IndexedDB",
    category: "Data Persistence",
    realBackendNeeded: ["Object storage (S3/R2)", "CDN for image delivery", "Background sync workers"],
    status: "simulated",
    icon: <Cloud className="w-4 h-4" />,
  },

  // Payments
  {
    id: "gcash",
    name: "GCash Integration",
    description: "QR code generation, payment verification, webhooks",
    category: "Payments",
    realBackendNeeded: ["GCash Merchant API", "Webhook endpoints", "Payment status polling", "Refund API"],
    status: "simulated",
    icon: <Smartphone className="w-4 h-4" />,
  },
  {
    id: "maya",
    name: "Maya Integration",
    description: "Payment links, QR codes, transaction status",
    category: "Payments",
    realBackendNeeded: ["Maya Business API", "Webhook handling", "Settlement reports"],
    status: "simulated",
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    id: "bank-transfer",
    name: "Bank Transfer Verification",
    description: "Manual verification of bank transfer payments",
    category: "Payments",
    realBackendNeeded: ["Bank API integration", "Statement parsing", "Auto-reconciliation"],
    status: "simulated",
    icon: <Building2 className="w-4 h-4" />,
  },

  // Communications
  {
    id: "email",
    name: "Email Notifications",
    description: "Order confirmations, delivery updates, marketing emails",
    category: "Communications",
    realBackendNeeded: ["SendGrid/Resend/Postmark", "Email templates", "Unsubscribe handling", "Bounce/complaint handling"],
    status: "simulated",
    icon: <Mail className="w-4 h-4" />,
  },
  {
    id: "sms",
    name: "SMS Notifications",
    description: "Delivery alerts, OTP codes, promotional messages",
    category: "Communications",
    realBackendNeeded: ["Twilio/Vonage/Plivo", "SMS templates", "Opt-in management", "Delivery receipts"],
    status: "simulated",
    icon: <Smartphone className="w-4 h-4" />,
  },
  {
    id: "push",
    name: "Push Notifications",
    description: "Browser/app push notifications for real-time updates",
    category: "Communications",
    realBackendNeeded: ["Firebase/OneSignal", "Service workers", "VAPID keys", "Permission management"],
    status: "simulated",
    icon: <Bell className="w-4 h-4" />,
  },

  // GPS & Maps
  {
    id: "gps",
    name: "GPS Tracking",
    description: "Real-time driver location updates every 15s with interpolation",
    category: "Location Services",
    realBackendNeeded: ["GPS hardware/phone SDK", "WebSocket server", "Geofencing", "Route optimization API"],
    status: "simulated",
    icon: <MapPin className="w-4 h-4" />,
  },
  {
    id: "maps",
    name: "Map Display (OpenStreetMap)",
    description: "Free map tiles with simulated routes and markers",
    category: "Location Services",
    realBackendNeeded: ["Mapbox/Google Maps API (for routing)", "Directions API", "Traffic data"],
    status: "partial",
    icon: <Globe className="w-4 h-4" />,
  },

  // Documents & Reports
  {
    id: "bir-receipts",
    name: "BIR-Compliant Receipts",
    description: "Official receipts with BIR accreditation, QR codes, VAT breakdown",
    category: "Documents",
    realBackendNeeded: ["BIR accreditation", "POS registry", "Digital signature", "Cloud backup for 10 years"],
    status: "simulated",
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: "pdf-reports",
    name: "PDF Report Generation",
    description: "Client-side PDF generation with jsPDF",
    category: "Documents",
    realBackendNeeded: ["Server-side PDF (puppeteer/wkhtmltopdf)", "Report scheduling", "Email delivery"],
    status: "simulated",
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: "excel-import",
    name: "Excel Import/Export",
    description: "Client-side xlsx parsing and generation",
    category: "Documents",
    realBackendNeeded: ["Server-side validation", "Batch processing", "Error reporting", "Audit trail"],
    status: "simulated",
    icon: <Database className="w-4 h-4" />,
  },

  // Media
  {
    id: "camera",
    name: "Camera/Photo Upload",
    description: "Proof-of-delivery photos stored in IndexedDB",
    category: "Media",
    realBackendNeeded: ["Image optimization", "CDN delivery", "EXIF stripping", "Moderation", "Backup"],
    status: "simulated",
    icon: <Camera className="w-4 h-4" />,
  },

  // System
  {
    id: "backup",
    name: "Backup & Restore",
    description: "JSON export/import of all app data",
    category: "System",
    realBackendNeeded: ["Automated scheduled backups", "Incremental backups", "Point-in-time recovery", "Cross-region replication"],
    status: "simulated",
    icon: <Database className="w-4 h-4" />,
  },
  {
    id: "offline-pos",
    name: "Offline POS",
    description: "Full offline transaction queue with conflict resolution",
    category: "System",
    realBackendNeeded: ["Service workers", "Background sync API", "Conflict resolution server", "Idempotency keys"],
    status: "simulated",
    icon: <WifiOff className="w-4 h-4" />,
  },
  {
    id: "real-time",
    name: "Real-time Updates",
    description: "Simulated via polling and localStorage events",
    category: "System",
    realBackendNeeded: ["WebSocket server", "Server-sent events", "Redis pub/sub", "Presence system"],
    status: "simulated",
    icon: <RefreshCw className="w-4 h-4" />,
  },
];

const CATEGORIES = [
  "All",
  "Authentication",
  "Data Persistence",
  "Payments",
  "Communications",
  "Location Services",
  "Documents",
  "Media",
  "System",
];

export function SimulatedFeaturesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [filter, setFilter] = useState("All");

  const filteredFeatures = filter === "All"
    ? SIMULATED_FEATURES
    : SIMULATED_FEATURES.filter(f => f.category === filter);

  const statusColors = {
    simulated: "bg-red-100 text-red-800 border-red-200",
    partial: "bg-amber-100 text-amber-800 border-amber-200",
    real: "bg-green-100 text-green-800 border-green-200",
  };

  const statusLabels = {
    simulated: "Fully Simulated",
    partial: "Partial (UI only)",
    real: "Real Implementation",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Simulated vs Real Features
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-4">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div className="text-sm text-muted-foreground">
              <strong>This is a prototype.</strong> All features marked as &quot;Simulated&quot; would require real backend infrastructure to work in production.
              Click each feature to see what&apos;s needed for a real implementation.
            </div>
          </div>

          <Separator />

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(cat => (
              <Button
                key={cat}
                variant={filter === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>

          {/* Features List */}
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {filteredFeatures.map(feature => (
              <div
                key={feature.id}
                className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
                    {feature.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{feature.name}</h4>
                      <Badge variant="outline" className={statusColors[feature.status]}>
                        {statusLabels[feature.status]}
                      </Badge>
                      <SimulatedBadge feature={feature.name} inline size="sm" />
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{feature.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">Category: {feature.category}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" aria-label="View feature details">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Expandable details */}
                <div className="mt-3 pt-3 border-t text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ExternalLink className="w-3 h-3" />
                    <span>Real backend would need:</span>
                  </div>
                  <ul className="ml-6 mt-2 space-y-1 list-disc">
                    {feature.realBackendNeeded.map((item, i) => (
                      <li key={i} className="text-muted-foreground">{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          {filteredFeatures.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No features in this category
            </div>
          )}

          <Separator />

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span><strong>Green:</strong> Real implementation (OpenStreetMap tiles)</span>
            <span className="w-px h-6 bg-border mx-2" />
            <span className="text-amber-600"><strong>Amber:</strong> Partial - UI exists but needs backend</span>
            <span className="w-px h-6 bg-border mx-2" />
            <span className="text-red-600"><strong>Red:</strong> Fully simulated - no real backend</span>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}