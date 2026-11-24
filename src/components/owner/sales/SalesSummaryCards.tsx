"use client";

import * as React from "react";
import { TrendingUp, CreditCard, DollarSign, Receipt, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSalesSummary } from "@/lib/store/usePOSStore";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const COLORS = ["#1E5F9E", "#A9BCD0", "#2B2B2B", "#16A34A", "#D97706"];

// Default date range: last 30 days (computed once at module load)
const DEFAULT_END_DATE = new Date().toISOString().split('T')[0];
const DEFAULT_START_DATE = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: { value: number; label: string };
  color?: string;
}

function StatCard({ title, value, icon, trend, color = "#1E5F9E" }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <span className="text-2xl" style={{ color }}>{icon}</span>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {trend && (
          <p className={cn("text-xs mt-1", trend.value >= 0 ? "text-green-600" : "text-red-600")}>
            {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)}% {trend.label}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function SalesSummaryCards() {
  // Memoize filters for stable reference (useShallow comparison)
  const filters = React.useMemo(
    () => ({ startDate: DEFAULT_START_DATE, endDate: DEFAULT_END_DATE }),
    []
  );
  const summary = useSalesSummary(filters);

  const stats = React.useMemo(() => [
    {
      title: "Total Sales",
      value: formatCurrency(summary.totalSalesValue),
      icon: <DollarSign className="h-5 w-5" />,
      color: "#1E5F9E",
    },
    {
      title: "Payments Collected",
      value: formatCurrency(summary.actualPaymentsCollected),
      icon: <CreditCard className="h-5 w-5" />,
      color: "#16A34A",
    },
    {
      title: "Outstanding Balance",
      value: formatCurrency(summary.outstandingBalance),
      icon: <Receipt className="h-5 w-5" />,
      color: "#D97706",
    },
    {
      title: "Transactions",
      value: summary.transactionCount.toLocaleString(),
      icon: <TrendingUp className="h-5 w-5" />,
      color: "#2B2B2B",
    },
  ], [summary.totalSalesValue, summary.actualPaymentsCollected, summary.outstandingBalance, summary.transactionCount]);

  // Payment method breakdown for mini chart - memoized to prevent re-renders
  const paymentData = React.useMemo(() =>
    Object.entries(summary.paymentMethodBreakdown)
      .filter(([, value]) => value > 0)
      .map(([method, value]) => ({ method, value }))
  , [summary.paymentMethodBreakdown]);

  // Bar chart data - memoized to prevent re-renders
  const barChartData = React.useMemo(() =>
    summary.topProducts.slice(0, 7).map((p, _i) => ({ name: p.name.slice(0, 12), value: p.revenue }))
  , [summary.topProducts]);

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Payment Method Breakdown */}
      {paymentData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Payment Method Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {paymentData.map((item, index) => (
                <div key={item.method} className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="capitalize font-medium w-32">{item.method.replace('-', ' ')}</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${summary.actualPaymentsCollected > 0 ? (item.value / summary.actualPaymentsCollected) * 100 : 0}%`,
                        backgroundColor: COLORS[index % COLORS.length]
                      }}
                    />
                  </div>
                  <span className="font-mono text-sm text-right w-24">
                    {formatCurrency(item.value)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Daily Sales Trend (Mini Chart) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Daily Sales Trend (Last 30 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={256}>
            <BarChart data={barChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatCurrency(v).replace('₱', '')} />
              <Tooltip
                formatter={(value: unknown) => [typeof value === 'number' ? formatCurrency(value) : '₱0', "Revenue"]}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
              />
              <Bar dataKey="value" fill="#1E5F9E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}