"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Truck, MapPin, Clock, CheckCircle, Navigation, Package, Calendar } from "lucide-react";
import { formatTime, formatDateTime } from "@/lib/utils";

type MockDeliveryStatus = "assigned" | "on-delivery" | "pending" | "completed" | "failed" | "cancelled";

interface MockDelivery {
  id: string;
  customer: string;
  address: string;
  status: MockDeliveryStatus;
  scheduledAt: string;
  completedAt?: string;
  stops: Array<{ address: string; contactName: string; contactPhone: string }>;
}

const mockDeliveries: MockDelivery[] = [
  {
    id: "DEL-2024-015",
    customer: "Maria Santos",
    address: "123 Epifanio delos Santos Ave, Quezon City",
    status: "assigned",
    scheduledAt: "2024-12-15T08:00:00Z",
    stops: [
      { address: "123 Epifanio delos Santos Ave, Quezon City", contactName: "Maria Santos", contactPhone: "+63 917 123 4567" },
    ],
  },
  {
    id: "DEL-2024-016",
    customer: "Construction Co.",
    address: "456 Ayala Ave, Makati",
    status: "pending",
    scheduledAt: "2024-12-15T10:00:00Z",
    stops: [
      { address: "456 Ayala Ave, Makati", contactName: "Juan Manager", contactPhone: "+63 918 234 5678" },
    ],
  },
  {
    id: "DEL-2024-014",
    customer: "Juan Dela Cruz",
    address: "789 Ortigas Ave, Pasig",
    status: "completed",
    scheduledAt: "2024-12-14T09:00:00Z",
    completedAt: "2024-12-14T11:30:00Z",
    stops: [
      { address: "789 Ortigas Ave, Pasig", contactName: "Juan Dela Cruz", contactPhone: "+63 919 345 6789" },
    ],
  },
];

export default function DriverDashboard() {
  const { currentUser } = useAuthStore();

  // Use mock data for now since store might be empty
  const assignedDeliveries = mockDeliveries.filter((d) => d.status === "assigned" || d.status === "on-delivery");
  const pendingDeliveries = mockDeliveries.filter((d) => d.status === "pending");
  const completedDeliveries = mockDeliveries.filter((d) => d.status === "completed");

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
      assigned: "default",
      "on-delivery": "default",
      pending: "warning",
      completed: "success",
      failed: "destructive",
      cancelled: "destructive",
    };
    return variants[status] || "default";
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      assigned: "Assigned",
      "on-delivery": "On Delivery",
      pending: "Pending",
      completed: "Completed",
      failed: "Failed",
      cancelled: "Cancelled",
    };
    return labels[status] || status;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {currentUser?.name?.split(" ")[0] || "Driver"}</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Simulated GPS" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Assigned Today</p>
                <p className="text-2xl font-bold text-foreground">{assignedDeliveries.length}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Truck className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-foreground">{pendingDeliveries.length}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center text-warning">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed This Week</p>
                <p className="text-2xl font-bold text-foreground">{completedDeliveries.length}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center text-success">
                <CheckCircle className="w-5 h-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Deliveries */}
      <div className="space-y-6">
        {(assignedDeliveries.length > 0 || pendingDeliveries.length > 0) && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Today&apos;s Deliveries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {assignedDeliveries.map((delivery) => (
                  <div
                    key={delivery.id}
                    className="border border-border rounded-lg p-4 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Package className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{delivery.id}</p>
                          <p className="text-sm text-muted-foreground">{delivery.customer}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={getStatusBadge(delivery.status)}>
                          {getStatusLabel(delivery.status)}
                        </Badge>
                        <Button size="sm" asChild variant="default">
                          <a href={`/driver/deliveries/${delivery.id}`}>
                            <Navigation className="w-4 h-4 mr-1" />
                            Start
                          </a>
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {delivery.address}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime(delivery.scheduledAt)}
                      </span>
                    </div>
                  </div>
                ))}
                {pendingDeliveries.map((delivery) => (
                  <div
                    key={delivery.id}
                    className="border border-border rounded-lg p-4 hover:bg-accent/50 transition-colors opacity-75"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                          <Package className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">{delivery.id}</p>
                          <p className="text-sm text-muted-foreground">{delivery.customer}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={getStatusBadge(delivery.status)}>
                          {getStatusLabel(delivery.status)}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {delivery.address}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime(delivery.scheduledAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Completed */}
        {completedDeliveries.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-success" />
                Recently Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {completedDeliveries.slice(0, 3).map((delivery) => (
                  <div
                    key={delivery.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-success" />
                      </div>
                      <div>
                        <p className="font-medium">{delivery.id}</p>
                        <p className="text-sm text-muted-foreground">{delivery.customer}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="success">{getStatusLabel(delivery.status)}</Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {delivery.completedAt ? formatDateTime(delivery.completedAt) : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-20 flex-col gap-2" asChild>
              <Link href="/driver/deliveries">
                <Truck className="w-6 h-6" />
                <span>All Deliveries</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" asChild>
              <Link href="/driver/history">
                <Calendar className="w-6 h-6" />
                <span>History</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}