"use client";

import { useState, useMemo } from "react";
import { useCashFlowSummary, useFinancialStoreHydrated } from "@/lib/store/useFinancialStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  CreditCard,
  Download,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { usePermissions } from "@/lib/hooks/usePermissions";

const DATE_RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this-week", label: "This Week" },
  { value: "last-week", label: "Last Week" },
  { value: "this-month", label: "This Month" },
  { value: "last-month", label: "Last Month" },
  { value: "this-year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const PAYMENT_METHOD_COLORS = {
  cash: "#16A34A",
  gcash: "#00A9E0",
  maya: "#0066FF",
  "bank-transfer": "#6366F1",
  cod: "#F59E0B",
  cop: "#F59E0B",
  card: "#8B5CF6",
  check: "#6B7280",
  other: "#9CA3AF",
};

const INCOME_CATEGORY_COLORS = {
  "POS Sales": "#16A34A",
  "Online Orders": "#00A9E0",
  "Supplier Payment": "#6366F1",
  "Other": "#6B7280",
};

const EXPENSE_CATEGORY_COLORS = {
  Rent: "#EF4444",
  Utilities: "#F97316",
  Salaries: "#8B5CF6",
  Fuel: "#F59E0B",
  Maintenance: "#EC4899",
  Insurance: "#06B6D4",
  Taxes: "#84CC16",
  Marketing: "#F43F5E",
  "Office Supplies": "#10B981",
  Delivery: "#6366F1",
  Communication: "#14B8A6",
  "Professional Fees": "#A855F7",
  Miscellaneous: "#6B7280",
  "Supplier Payment": "#EF4444",
  Refund: "#F97316",
  Other: "#9CA3AF",
};

function StatCard({ title, value, icon: Icon, trend, trendLabel, color = "text-foreground", className }: {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend?: { value: string; isPositive: boolean };
  trendLabel?: string;
  color?: string;
  className?: string;
}) {
  return (
    <Card className={cn("border-border/50", className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className={cn("text-3xl font-bold mt-1", color)}>{value}</p>
            {trend && (
              <div className="flex items-center gap-1 mt-2 text-sm">
                {trend.isPositive ? (
                  <TrendingUp className="w-4 h-4 text-green-600" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-600" />
                )}
                <span className={cn("font-medium", trend.isPositive ? "text-green-600" : "text-red-600")}>
                  {trend.value}
                </span>
                {trendLabel && <span className="text-muted-foreground">{trendLabel}</span>}
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            {Icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DailyBreakdownTable({ data }: { data: { date: string; income: number; expense: number; balance: number }[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Daily Breakdown
        </CardTitle>
        <SimulatedBadge feature="Cash Flow" inline size="sm" />
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-40">Date</TableHead>
                <TableHead className="text-right">Income</TableHead>
                <TableHead className="text-right">Expense</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="text-right font-medium">Running Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No data for selected period
                  </TableCell>
                </TableRow>
              ) : (
                [...data].reverse().map((day) => (
                  <TableRow key={day.date}>
                    <TableCell>{formatDate(day.date)}</TableCell>
                    <TableCell className="text-right text-green-600 font-medium">{formatCurrency(day.income)}</TableCell>
                    <TableCell className="text-right text-red-600 font-medium">{formatCurrency(day.expense)}</TableCell>
                    <TableCell className={cn("text-right font-medium", day.income - day.expense >= 0 ? "text-green-600" : "text-red-600")}>
                      {formatCurrency(day.income - day.expense)}
                    </TableCell>
                    <TableCell className="text-right font-bold text-foreground">{formatCurrency(day.balance)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryBreakdownTable({
  title,
  data,
  total,
  colors,
  isIncome
}: {
  title: string;
  data: Record<string, number>;
  total: number;
  colors: Record<string, string>;
  isIncome: boolean;
}) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          {isIncome ? <TrendingUp className="w-5 h-5 text-green-600" /> : <TrendingDown className="w-5 h-5 text-red-600" />}
          {title} (Total: {formatCurrency(total)})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {entries.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No data</p>
          ) : (
            entries.map(([category, amount]) => (
              <div key={category} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: colors[category] || "#6B7280" }}
                />
                <div className="flex-1 font-medium">{category}</div>
                <div className={cn("font-medium tabular-nums", isIncome ? "text-green-600" : "text-red-600")}>
                  {formatCurrency(amount)}
                </div>
                <div className="text-sm text-muted-foreground w-16 text-right">
                  {total > 0 ? `${((amount / total) * 100).toFixed(1)}%` : "0%"}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function PaymentMethodBreakdown({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Payment Method Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {entries.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No data</p>
          ) : (
            entries.map(([method, amount]) => (
              <div key={method} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: PAYMENT_METHOD_COLORS[method as keyof typeof PAYMENT_METHOD_COLORS] || "#6B7280" }}
                />
                <div className="flex-1 font-medium capitalize">{method.replace("-", " ")}</div>
                <div className="font-medium tabular-nums text-foreground">{formatCurrency(amount)}</div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CashFlowChart({ data }: { data: { date: string; income: number; expense: number; balance: number }[] }) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Cash Flow Trend</CardTitle>
        </CardHeader>
        <CardContent className="h-64 flex items-center justify-center">
          <p className="text-muted-foreground">No data for selected period</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg">Cash Flow Trend</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatDate(value, { month: "short", day: "numeric" })}
                className="text-xs"
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`}
                className="text-xs"
                tickLine={false}
                axisLine={false}
                width={60}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
                labelFormatter={(value) => formatDate(value as string, { month: "short", day: "numeric", year: "numeric" })}
              />
              <Line
                type="monotone"
                dataKey="income"
                stroke="#16A34A"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6 }}
                name="Income"
              />
              <Line
                type="monotone"
                dataKey="expense"
                stroke="#EF4444"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6 }}
                name="Expense"
              />
              <Line
                type="monotone"
                dataKey="balance"
                stroke="#1E5F9E"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={{ r: 6 }}
                name="Balance"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryPieChart({ title, data, colors }: { title: string; data: Record<string, number>; colors: Record<string, string> }) {
  const entries = Object.entries(data).filter(([, v]) => v > 0);

  if (entries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="h-64 flex items-center justify-center">
          <p className="text-muted-foreground">No data</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = entries.map(([name, value]) => ({ name, value, fill: colors[name] || "#6B7280" }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                nameKey="name"
                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(1)}%`}
                labelLine={false}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {entries.map(([name]) => (
            <div key={name} className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: colors[name] || "#6B7280" }} />
              <span className="text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function CashFlowPage() {
  const hydrated = useFinancialStoreHydrated();
  const { can } = usePermissions();
  const [dateRange, setDateRange] = useState("this-month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [showCustomDialog, setShowCustomDialog] = useState(false);

  // Calculate period based on dateRange
  const getPeriod = useMemo(() => {
    const now = new Date();
    let end = new Date(now);
    end.setHours(23, 59, 59, 999);

    let start = new Date(now);

    switch (dateRange) {
      case "today":
        start.setHours(0, 0, 0, 0);
        break;
      case "yesterday":
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        end.setDate(end.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        break;
      case "this-week":
        start.setDate(start.getDate() - start.getDay());
        start.setHours(0, 0, 0, 0);
        break;
      case "last-week":
        start.setDate(start.getDate() - start.getDay() - 7);
        start.setHours(0, 0, 0, 0);
        end.setDate(end.getDate() - end.getDay() - 1);
        end.setHours(23, 59, 59, 999);
        break;
      case "this-month":
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
      case "last-month":
        start.setMonth(start.getMonth() - 1);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        end.setMonth(end.getMonth() - 1);
        end.setDate(0);
        end.setHours(23, 59, 59, 999);
        break;
      case "this-year":
        start.setMonth(0, 1);
        start.setHours(0, 0, 0, 0);
        break;
      case "custom":
        if (customStart && customEnd) {
          start = new Date(customStart);
          start.setHours(0, 0, 0, 0);
          end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
        } else {
          start.setDate(1);
          start.setHours(0, 0, 0, 0);
        }
        break;
    }

    return {
      start: start.toISOString().split("T")[0],
      end: end.toISOString().split("T")[0],
    };
  }, [dateRange, customStart, customEnd]);

  const getCashFlowSummary = useCashFlowSummary();

  const summary = useMemo(() => getCashFlowSummary(getPeriod.start, getPeriod.end), [getCashFlowSummary, getPeriod.start, getPeriod.end]);

  // Calculate previous period for trend comparison
  const previousPeriod = useMemo(() => {
    const start = new Date(getPeriod.start);
    const end = new Date(getPeriod.end);
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - diffDays);

    return {
      start: prevStart.toISOString().split("T")[0],
      end: prevEnd.toISOString().split("T")[0],
    };
  }, [getPeriod]);

  const previousSummary = useMemo(() => getCashFlowSummary(previousPeriod.start, previousPeriod.end), [getCashFlowSummary, previousPeriod.start, previousPeriod.end]);

  const incomeTrend = useMemo(() => {
    if (previousSummary.totalIncome === 0) return { value: "N/A", isPositive: true };
    const change = ((summary.totalIncome - previousSummary.totalIncome) / previousSummary.totalIncome) * 100;
    return { value: `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`, isPositive: change >= 0 };
  }, [summary.totalIncome, previousSummary.totalIncome]);

  const expenseTrend = useMemo(() => {
    if (previousSummary.totalExpense === 0) return { value: "N/A", isPositive: true };
    const change = ((summary.totalExpense - previousSummary.totalExpense) / previousSummary.totalExpense) * 100;
    return { value: `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`, isPositive: change <= 0 }; // Lower expenses is positive
  }, [summary.totalExpense, previousSummary.totalExpense]);

  const netTrend = useMemo(() => {
    if (previousSummary.netCashFlow === 0) return { value: "N/A", isPositive: true };
    const change = ((summary.netCashFlow - previousSummary.netCashFlow) / Math.abs(previousSummary.netCashFlow)) * 100;
    return { value: `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`, isPositive: change >= 0 };
  }, [summary.netCashFlow, previousSummary.netCashFlow]);

  const handleCustomRange = () => {
    if (customStart && customEnd) {
      setDateRange("custom");
      setShowCustomDialog(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Cash Flow</h1>
            <p className="text-muted-foreground">Track cash inflows and outflows</p>
          </div>
          <SimulatedBadge label="Cash Flow" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1,2,3,4].map(i => (
            <Card key={i} className="border-border/50">
              <CardContent className="p-6">
                <div className="h-8 w-3/4 bg-muted animate-pulse rounded" />
                <div className="h-12 w-1/2 bg-muted animate-pulse rounded mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const canView = can("view_cash_flow");

  if (!canView) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-8 h-8 text-destructive" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don&apos;t have permission to view cash flow reports.</p>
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
          <h1 className="text-3xl font-bold">Cash Flow</h1>
          <p className="text-muted-foreground">Track cash inflows, outflows, and running balance</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Financial Reports" inline size="sm" />
          <Button variant="outline" className="gap-2" onClick={() => alert("Export to Excel/PDF - Simulated")}>
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Date Range Selector */}
      <Card className="border-border/50">
        <CardContent className="p-4 pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <Label className="text-sm font-medium">Period:</Label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {dateRange === "custom" && (
              <>
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-[160px]"
                    max={customEnd || new Date().toISOString().split("T")[0]}
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-[160px]"
                    min={customStart}
                    max={new Date().toISOString().split("T")[0]}
                  />
                </div>
              </>
            )}

            {dateRange !== "custom" && (
              <Button variant="outline" onClick={() => { setCustomStart(""); setCustomEnd(""); setShowCustomDialog(true); }}>
                <Calendar className="w-4 h-4 mr-2" />
                Custom Range
              </Button>
            )}

            <div className="flex-1" />
            <div className="text-sm text-muted-foreground">
              {formatDate(getPeriod.start, { month: "short", day: "numeric", year: "numeric" })} -
              {formatDate(getPeriod.end, { month: "short", day: "numeric", year: "numeric" })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Custom Range Dialog */}
      <Dialog open={showCustomDialog} onOpenChange={setShowCustomDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Custom Date Range</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="custom-start">Start Date</Label>
              <Input
                id="custom-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                max={customEnd || new Date().toISOString().split("T")[0]}
              />
            </div>
            <div>
              <Label htmlFor="custom-end">End Date</Label>
              <Input
                id="custom-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                min={customStart}
                max={new Date().toISOString().split("T")[0]}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCustomDialog(false)}>Cancel</Button>
            <Button onClick={handleCustomRange}>Apply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Income"
          value={formatCurrency(summary.totalIncome)}
          icon={<TrendingUp className="w-6 h-6" />}
          trend={incomeTrend}
          trendLabel="vs previous period"
          color="text-green-600"
        />
        <StatCard
          title="Total Expense"
          value={formatCurrency(summary.totalExpense)}
          icon={<TrendingDown className="w-6 h-6" />}
          trend={expenseTrend}
          trendLabel="vs previous period"
          color="text-red-600"
        />
        <StatCard
          title="Net Cash Flow"
          value={formatCurrency(summary.netCashFlow)}
          icon={<DollarSign className="w-6 h-6" />}
          trend={netTrend}
          trendLabel="vs previous period"
          color={cn("font-bold", summary.netCashFlow >= 0 ? "text-green-600" : "text-red-600")}
        />
        <StatCard
          title="Closing Balance"
          value={formatCurrency(summary.closingBalance)}
          icon={<CreditCard className="w-6 h-6" />}
          color="text-blue-600"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <CashFlowChart data={summary.dailyBreakdown} />

        <div className="grid gap-6">
          <CategoryPieChart
            title="Income by Category"
            data={summary.incomeByCategory}
            colors={INCOME_CATEGORY_COLORS}
          />
          <CategoryPieChart
            title="Expense by Category"
            data={summary.expenseByCategory}
            colors={EXPENSE_CATEGORY_COLORS}
          />
        </div>
      </div>

      {/* Breakdown Tables */}
      <Tabs defaultValue="daily" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="daily">Daily Breakdown</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="methods">Payment Methods</TabsTrigger>
        </TabsList>

        <TabsContent value="daily">
          <DailyBreakdownTable data={summary.dailyBreakdown} />
        </TabsContent>

        <TabsContent value="categories">
          <div className="grid gap-6 lg:grid-cols-2">
            <CategoryBreakdownTable
              title="Income Categories"
              data={summary.incomeByCategory}
              total={summary.totalIncome}
              colors={INCOME_CATEGORY_COLORS}
              isIncome={true}
            />
            <CategoryBreakdownTable
              title="Expense Categories"
              data={summary.expenseByCategory}
              total={summary.totalExpense}
              colors={EXPENSE_CATEGORY_COLORS}
              isIncome={false}
            />
          </div>
        </TabsContent>

        <TabsContent value="methods">
          <PaymentMethodBreakdown data={summary.incomeByMethod} />
        </TabsContent>
      </Tabs>
    </div>
  );
}