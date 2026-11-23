"use client";

import * as React from "react";
import { Download, ChevronDown, ChevronUp, Minus, Plus, RotateCcw, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { formatDateTime } from "@/lib/utils";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface CashTransactionTableProps {
  registerId: string;
  className?: string;
  onExport?: () => void;
}

type TransactionType = "addition" | "withdrawal" | "sale" | "refund";

const TRANSACTION_TYPES: { value: TransactionType; label: string; icon: React.ReactNode; color: string }[] = [
  { value: "addition", label: "Addition", icon: <Plus className="h-3 w-3" />, color: "text-green-600" },
  { value: "withdrawal", label: "Withdrawal", icon: <Minus className="h-3 w-3" />, color: "text-amber-600" },
  { value: "sale", label: "Sale", icon: <CreditCard className="h-3 w-3" />, color: "text-blue-600" },
  { value: "refund", label: "Refund", icon: <RotateCcw className="h-3 w-3" />, color: "text-destructive" },
];

export function CashTransactionTable({ registerId, className, onExport }: CashTransactionTableProps) {
  const { getRegisterHistory } = useCashRegisterStore();

  const [filters, setFilters] = React.useState({
    startDate: "",
    endDate: "",
    type: "" as TransactionType | "",
  });
  const [sortConfig, setSortConfig] = React.useState<{ key: string; direction: "asc" | "desc" }>({
    key: "createdAt",
    direction: "desc",
  });

  const transactions = getRegisterHistory(registerId, {
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    type: filters.type || undefined,
  });

  const sortedTransactions = [...transactions].sort((a, b) => {
    const aVal = a[sortConfig.key as keyof typeof a];
    const bVal = b[sortConfig.key as keyof typeof b];
    if (aVal === undefined && bVal === undefined) return 0;
    if (aVal === undefined || aVal === null) return sortConfig.direction === "asc" ? 1 : -1;
    if (bVal === undefined || bVal === null) return sortConfig.direction === "asc" ? -1 : 1;
    const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortConfig.direction === "asc" ? comparison : -comparison;
  });

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const getTypeConfig = (type: TransactionType) => {
    return TRANSACTION_TYPES.find((t) => t.value === type) || TRANSACTION_TYPES[0];
  };

  const handleExport = () => {
    // Create CSV
    const headers = ["Date", "Type", "Amount", "Description", "Reference", "Performed By"];
    const rows = sortedTransactions.map((t) => [
      formatDateTime(t.createdAt),
      getTypeConfig(t.type).label,
      t.amount.toString(),
      t.description,
      t.referenceId || "",
      t.performedByName,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cash-transactions-${registerId}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 p-4 bg-card border border-border rounded-lg">
        <div className="flex-1">
          <Label className="text-sm font-medium">Date Range</Label>
          <div className="flex gap-2 mt-1">
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-40 text-sm"
            />
            <span className="self-center text-muted-foreground">to</span>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="w-40 text-sm"
            />
          </div>
        </div>
        <div className="w-full sm:w-48">
          <Label className="text-sm font-medium">Type</Label>
          <Select value={filters.type} onValueChange={(v) => setFilters((prev) => ({ ...prev, type: v as TransactionType }))}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Types</SelectItem>
              {TRANSACTION_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  <span className={cn("mr-2", t.color)}>{t.icon}</span>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport} className="gap-1">
              <Download className="h-4 w-4" />
              Export PDF
            </Button>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <Table>
        <TableCaption className="text-sm font-medium text-muted-foreground">
          {transactions.length} transaction{transactions.length !== 1 ? "s" : ""}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-left font-medium"
                onClick={() => handleSort("createdAt")}
              >
                Date
                {sortConfig.key === "createdAt" && (
                  <span className="ml-1">{sortConfig.direction === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}</span>
                )}
              </Button>
            </TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-right font-medium"
                onClick={() => handleSort("amount")}
              >
                Amount
                {sortConfig.key === "amount" && (
                  <span className="ml-1">{sortConfig.direction === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}</span>
                )}
              </Button>
            </TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Reference</TableHead>
            <TableHead>Performed By</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedTransactions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                No transactions found
              </TableCell>
            </TableRow>
          ) : (
            sortedTransactions.map((transaction) => {
              const typeConfig = getTypeConfig(transaction.type);
              const isCashFlow = transaction.type === "addition" || transaction.type === "withdrawal" || transaction.type === "refund";
              const _isSale = transaction.type === "sale";

              return (
                <TableRow key={transaction.id}>
                  <TableCell className="text-sm whitespace-nowrap">{formatDateTime(transaction.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="gap-1">
                      <span className={cn(typeConfig.color)}>{typeConfig.icon}</span>
                      {typeConfig.label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    <span className={cn(
                      "font-medium",
                      isCashFlow && transaction.type === "addition" ? "text-green-600" :
                      isCashFlow && transaction.type === "withdrawal" ? "text-amber-600" :
                      isCashFlow && transaction.type === "refund" ? "text-destructive" :
                      "text-blue-600"
                    )}>
                      {transaction.type === "withdrawal" || transaction.type === "refund" ? "-" : "+"}
                      <CurrencyDisplay amount={transaction.amount} showSymbol={true} smartDecimals={true} />
                    </span>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{transaction.description}</TableCell>
                  <TableCell className="text-sm">
                    {transaction.referenceId && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {transaction.referenceType ? `${transaction.referenceType}: ` : ""}
                        {transaction.referenceId.slice(0, 12)}...
                      </span>
                    )}
                    {!transaction.referenceId && <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-sm">{transaction.performedByName}</TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {transactions.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Showing {sortedTransactions.length} of {transactions.length} transactions</span>
          <Button variant="ghost" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" />
            Export All
          </Button>
        </div>
      )}

      <SimulatedBadge feature="Transaction History" inline={true} size="sm" className="mx-auto" />
    </div>
  );
}

export default CashTransactionTable;