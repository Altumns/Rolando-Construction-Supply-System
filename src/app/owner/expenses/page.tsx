"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useFinancialStore, useExpenses, useFinancialStoreHydrated } from "@/lib/store/useFinancialStore";
import { Expense, ExpenseStatus, ExpenseCategory, PaymentMethod } from "@/types/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { EXPENSE_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants/statuses";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useToast } from "@/components/ui/use-toast";
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  CheckCircle,
  XCircle,
  DollarSign,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "rent", label: "Rent" },
  { value: "utilities", label: "Utilities" },
  { value: "salaries", label: "Salaries" },
  { value: "fuel", label: "Fuel" },
  { value: "maintenance", label: "Maintenance" },
  { value: "insurance", label: "Insurance" },
  { value: "taxes", label: "Taxes" },
  { value: "marketing", label: "Marketing" },
  { value: "office-supplies", label: "Office Supplies" },
  { value: "delivery", label: "Delivery" },
  { value: "communication", label: "Communication" },
  { value: "professional-fees", label: "Professional Fees" },
  { value: "miscellaneous", label: "Miscellaneous" },
];

const STATUS_COLORS: Record<ExpenseStatus, string> = {
  draft: "bg-gray-100 text-gray-800",
  submitted: "bg-blue-100 text-blue-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  paid: "bg-purple-100 text-purple-800",
};

interface ExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
  mode: "create" | "edit" | "view";
  onSubmit: (data: Partial<Expense>) => void;
}

function ExpenseDialog({ open, onOpenChange, expense, mode, onSubmit }: ExpenseDialogProps) {
  const { currentUser } = useAuthStore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    category: "miscellaneous" as ExpenseCategory,
    amount: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
    isRecurring: false,
    recurringFrequency: "monthly",
    recurringDayOfMonth: 1,
  });

  const initializedRef = useRef(false);

  // Reset form when dialog opens/closes or expense changes
  useEffect(() => {
    if (!open || initializedRef.current) return;
    initializedRef.current = true;

    if (expense && (mode === "edit" || mode === "view")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        name: expense.name,
        category: expense.category,
        amount: expense.amount.toString(),
        date: expense.date,
        description: expense.description || "",
        isRecurring: expense.isRecurring,
        recurringFrequency: expense.recurringConfig?.frequency || "monthly",
        recurringDayOfMonth: expense.recurringConfig?.dayOfMonth || 1,
      });
    } else {
      setFormData({
        name: "",
        category: "miscellaneous" as ExpenseCategory,
        amount: "",
        date: new Date().toISOString().split("T")[0],
        description: "",
        isRecurring: false,
        recurringFrequency: "monthly",
        recurringDayOfMonth: 1,
      });
    }
  }, [open, expense, mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.amount || !formData.date) {
      toast({ title: "Missing fields", description: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const data: Partial<Expense> = {
        name: formData.name,
        category: formData.category,
        amount: parseFloat(formData.amount),
        date: formData.date,
        description: formData.description,
        isRecurring: formData.isRecurring,
        recurringConfig: formData.isRecurring
          ? {
              frequency: formData.recurringFrequency as "daily" | "weekly" | "monthly" | "quarterly" | "yearly",
              dayOfMonth: formData.recurringDayOfMonth,
            }
          : undefined,
      };

      if (mode === "create") {
        data.submittedBy = currentUser?.id || "";
        data.submittedByName = currentUser?.name || "";
        data.status = "submitted";
      }

      onSubmit(data);
      onOpenChange(false);
      toast({ title: "Success", description: `Expense ${mode === "create" ? "submitted" : "updated"} successfully` });
    } catch {
      toast({ title: "Error", description: "Failed to save expense", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string | number | boolean | ExpenseCategory | "daily" | "weekly" | "monthly" | "quarterly" | "yearly") => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (mode === "view" && expense) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Expense Details</DialogTitle>
            <DialogDescription>View expense information</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Name</Label>
                <p className="font-medium">{expense.name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Category</Label>
                <p className="capitalize">{expense.category.replace("-", " ")}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Amount</Label>
                <p className="font-medium">{formatCurrency(expense.amount)}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Date</Label>
                <p>{formatDate(expense.date)}</p>
              </div>
              <div className="col-span-2">
                <Label className="text-muted-foreground">Description</Label>
                <p>{expense.description || "—"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Status</Label>
                <Badge className={STATUS_COLORS[expense.status]}>{EXPENSE_STATUS_LABELS[expense.status]}</Badge>
              </div>
              <div>
                <Label className="text-muted-foreground">Submitted By</Label>
                <p>{expense.submittedByName}</p>
              </div>
              {expense.approvedBy && (
                <div>
                  <Label className="text-muted-foreground">Approved By</Label>
                  <p>{expense.approvedByName || expense.approvedBy}</p>
                </div>
              )}
              {expense.paidAt && (
                <div>
                  <Label className="text-muted-foreground">Paid At</Label>
                  <p>{formatDate(expense.paidAt!)}</p>
                </div>
              )}
              {expense.paymentMethod && (
                <div>
                  <Label className="text-muted-foreground">Payment Method</Label>
                  <p>{PAYMENT_METHOD_LABELS[expense.paymentMethod]}</p>
                </div>
              )}
              {expense.paymentReference && (
                <div>
                  <Label className="text-muted-foreground">Reference</Label>
                  <p>{expense.paymentReference}</p>
                </div>
              )}
              {expense.rejectionReason && (
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Rejection Reason</Label>
                  <p className="text-destructive">{expense.rejectionReason}</p>
                </div>
              )}
              {expense.isRecurring && (
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Recurring</Label>
                  <p>Yes - {expense.recurringConfig?.frequency} (day {expense.recurringConfig?.dayOfMonth})</p>
                </div>
              )}
              {expense.receiptKeys.length > 0 && (
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Receipts</Label>
                  <p>{expense.receiptKeys.length} file(s) attached (simulated)</p>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{mode === "create" ? "Submit New Expense" : "Edit Expense"}</DialogTitle>
            <DialogDescription>
              {mode === "create"
                ? "Fill in the expense details. Owner approval required for amounts over the limit."
                : "Update the expense details"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">Expense Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="e.g., Office Rent - January"
                  disabled={mode === "view"}
                />
              </div>
              <div>
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.category} onValueChange={(v: string) => handleChange("category", v as ExpenseCategory)} disabled={mode === "view"}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Amount (₱) *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.amount}
                  onChange={(e) => handleChange("amount", e.target.value)}
                  placeholder="0.00"
                  disabled={mode === "view"}
                />
              </div>
              <div>
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleChange("date", e.target.value)}
                  disabled={mode === "view"}
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Optional description"
                  rows={3}
                  disabled={mode === "view"}
                />
              </div>
              <div className="col-span-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isRecurring"
                    checked={formData.isRecurring}
                    onChange={(e) => handleChange("isRecurring", e.target.checked)}
                    disabled={mode === "view"}
                  />
                  <Label htmlFor="isRecurring" className="cursor-pointer mb-0">
                    Recurring Expense
                  </Label>
                </div>
              </div>
              {formData.isRecurring && (
                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="recurringFrequency">Frequency</Label>
                    <Select
                      value={formData.recurringFrequency}
                      onValueChange={(v) => handleChange("recurringFrequency", v)}
                      disabled={mode === "view"}
                    >
                      <SelectTrigger id="recurringFrequency">
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="recurringDayOfMonth">Day of Month</Label>
                    <Input
                      id="recurringDayOfMonth"
                      type="number"
                      min="1"
                      max="31"
                      value={formData.recurringDayOfMonth}
                      onChange={(e) => handleChange("recurringDayOfMonth", parseInt(e.target.value))}
                      disabled={mode === "view"}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : (mode === "create" ? "Submit Expense" : "Save Changes")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExpenseActionDialog({
  open,
  onOpenChange,
  expense,
  action,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: Expense | null;
  action: "approve" | "reject" | "pay";
  onConfirm: (data?: { paymentMethod?: string; reference?: string; reason?: string }) => void;
}) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reason, setReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [reference, setReference] = useState("");

  const actionLabels = { approve: "Approve", reject: "Reject", pay: "Mark as Paid" };
  const actionDescriptions = {
    approve: `Approve "${expense?.name}" for ${expense ? formatCurrency(expense.amount) : ""}?`,
    reject: `Reject "${expense?.name}"? This will notify the submitter.`,
    pay: `Mark "${expense?.name}" as paid?`,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (action === "reject" && !reason.trim()) {
      toast({ title: "Reason required", description: "Please provide a rejection reason", variant: "destructive" });
      return;
    }
    if (action === "pay" && !paymentMethod) {
      toast({ title: "Payment method required", description: "Please select a payment method", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      onConfirm({ paymentMethod, reference, reason });
      onOpenChange(false);
      toast({ title: "Success", description: `Expense ${actionLabels[action].toLowerCase()}d successfully` });
    } catch {
      toast({ title: "Error", description: `Failed to ${actionLabels[action].toLowerCase()} expense`, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!expense) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{actionLabels[action]} Expense</DialogTitle>
            <DialogDescription>{actionDescriptions[action]}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {action === "reject" && (
              <div>
                <Label htmlFor="rejectionReason">Rejection Reason *</Label>
                <Textarea
                  id="rejectionReason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason for rejection"
                  rows={3}
                />
              </div>
            )}
            {action === "pay" && (
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <Label htmlFor="paymentMethod">Payment Method *</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger id="paymentMethod">
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="reference">Reference Number</Label>
                  <Input
                    id="reference"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Optional reference"
                  />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              variant={action === "reject" ? "destructive" : "default"}
            >
              {isSubmitting ? "Processing..." : actionLabels[action]}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function OwnerExpenses() {
  const { can } = usePermissions();
  const { currentUser } = useAuthStore();
  const { toast } = useToast();
  const hydrated = useFinancialStoreHydrated();

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortField, setSortField] = useState<keyof Expense>("date");
  const [sortDirection] = useState<"asc" | "desc">("desc");

  // Dialogs
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    action: "approve" | "reject" | "pay";
    expense: Expense | null;
  }>({ open: false, action: "approve", expense: null });

  // Get all expenses with filters
  const expenses = useExpenses({
    status: statusFilter !== "all" ? statusFilter : undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    startDate: dateFrom || undefined,
    endDate: dateTo || undefined,
  });

  // Apply search and sorting
  const filteredExpenses = useMemo(() => {
    let result = [...expenses];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (e) =>
          e.name.toLowerCase().includes(term) ||
          e.description?.toLowerCase().includes(term) ||
          e.submittedByName.toLowerCase().includes(term)
      );
    }

    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (aVal === undefined || bVal === undefined) return 0;
      const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [expenses, searchTerm, sortField, sortDirection]);

  // Stats
  const stats = useMemo(() => {
    const allExpenses = expenses;
    return {
      total: allExpenses.length,
      pending: allExpenses.filter((e) => e.status === "submitted").length,
      approved: allExpenses.filter((e) => e.status === "approved").length,
      paid: allExpenses.filter((e) => e.status === "paid").length,
      rejected: allExpenses.filter((e) => e.status === "rejected").length,
      totalAmount: allExpenses.reduce((sum, e) => sum + e.amount, 0),
      pendingAmount: allExpenses.filter((e) => e.status === "submitted").reduce((sum, e) => sum + e.amount, 0),
    };
  }, [expenses]);

  // Actions
  const handleCreate = (data: Partial<Expense>) => {
    useFinancialStore.getState().createExpense(data as Omit<Expense, "id" | "createdAt" | "updatedAt">);
  };

  const handleUpdate = (data: Partial<Expense>) => {
    if (selectedExpense) {
      useFinancialStore.getState().updateExpense(selectedExpense.id, data);
    }
  };

  const handleAction = (expense: Expense, action: "approve" | "reject" | "pay") => {
    setActionDialog({ open: true, action, expense });
  };

  const handleActionConfirm = (data?: { paymentMethod?: string; reference?: string; reason?: string }) => {
    const { expense, action } = actionDialog;
    if (!expense) return;

    switch (action) {
      case "approve":
        useFinancialStore.getState().approveExpense(expense.id, currentUser?.id || "", currentUser?.name || "Owner");
        break;
      case "reject":
        useFinancialStore.getState().rejectExpense(expense.id, currentUser?.id || "", data?.reason || "");
        break;
      case "pay":
        useFinancialStore.getState().payExpense(expense.id, data?.paymentMethod as PaymentMethod, data?.reference, currentUser?.id || "", currentUser?.name || "Owner");
        break;
    }
  };

  const handleDelete = (expense: Expense) => {
    if (confirm(`Delete "${expense.name}"? This cannot be undone.`)) {
      const success = useFinancialStore.getState().deleteExpense(expense.id);
      if (success) {
        toast({ title: "Deleted", description: "Expense deleted successfully" });
      } else {
        toast({ title: "Cannot delete", description: "Only draft expenses can be deleted", variant: "destructive" });
      }
    }
  };

  const getStatusBadge = (status: ExpenseStatus) => (
    <Badge className={STATUS_COLORS[status]}>{EXPENSE_STATUS_LABELS[status]}</Badge>
  );

  const canApprove = can("approve_expenses");
  const canSubmit = can("submit_expenses");

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Expenses</h1>
            <p className="text-muted-foreground">Manage business expenses</p>
          </div>
          <SimulatedBadge label="Expense Management" />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-20 bg-muted rounded-lg" />
            </div>
          ))}
        </div>
        <div className="animate-pulse">
          <div className="h-64 bg-muted rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">Manage business expenses, approvals, and payments</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge label="Expense Management" />
          {canSubmit && (
            <Button onClick={() => setCreateDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Submit Expense
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Total Expenses</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Pending Approval</p>
          <p className="text-2xl font-bold text-blue-600">{stats.pending}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Approved</p>
          <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Paid</p>
          <p className="text-2xl font-bold text-purple-600">{stats.paid}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Total Amount</p>
          <p className="text-2xl font-bold">{formatCurrency(stats.totalAmount)}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Pending Amount</p>
          <p className="text-2xl font-bold text-blue-600">{formatCurrency(stats.pendingAmount)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v: string) => setStatusFilter(v as ExpenseStatus | "all")}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={(v: string) => setCategoryFilter(v as ExpenseCategory | "all")}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {EXPENSE_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            placeholder="From"
            className="w-[150px]"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            placeholder="To"
            className="w-[150px]"
          />
          <Button variant="outline" onClick={() => {
            setSearchTerm("");
            setStatusFilter("all");
            setCategoryFilter("all");
            setDateFrom("");
            setDateTo("");
          }} className="gap-2">
            <Filter className="w-4 h-4" />
            Clear
          </Button>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-card border border-border rounded-lg">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]"></TableHead>
                <TableHead onClick={() => setSortField("name")} className="cursor-pointer select-none flex items-center gap-1">
                  Name {sortField === "name" && (sortDirection === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                </TableHead>
                <TableHead onClick={() => setSortField("category")} className="cursor-pointer select-none flex items-center gap-1 hidden md:table-cell">
                  Category {sortField === "category" && (sortDirection === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                </TableHead>
                <TableHead onClick={() => setSortField("amount")} className="cursor-pointer select-none flex items-center gap-1 text-right">
                  Amount {sortField === "amount" && (sortDirection === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                </TableHead>
                <TableHead onClick={() => setSortField("date")} className="cursor-pointer select-none flex items-center gap-1">
                  Date {sortField === "date" && (sortDirection === "asc" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
                </TableHead>
                <TableHead className="hidden lg:table-cell">Submitted By</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[120px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredExpenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    No expenses found. {canSubmit && <Button variant="link" onClick={() => setCreateDialogOpen(true)} className="p-0">Submit your first expense</Button>}
                  </TableCell>
                </TableRow>
              ) : (
                filteredExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => { setSelectedExpense(expense); setViewDialogOpen(true); }} className="h-8 w-8 p-0">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                    <TableCell className="font-medium">{expense.name}</TableCell>
                    <TableCell className="hidden md:table-cell capitalize">{expense.category.replace("-", " ")}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(expense.amount)}</TableCell>
                    <TableCell>{formatDate(expense.date)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{expense.submittedByName}</TableCell>
                    <TableCell>{getStatusBadge(expense.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* View */}
                        <Button variant="ghost" size="icon" onClick={() => { setSelectedExpense(expense); setViewDialogOpen(true); }} className="h-8 w-8" title="View">
                          <Eye className="w-4 h-4" />
                        </Button>
                        {/* Edit - only for draft/submitted by current user or owner */}
                        {(expense.status === "draft" || (expense.status === "submitted" && expense.submittedBy === currentUser?.id)) && canSubmit && (
                          <Button variant="ghost" size="icon" onClick={() => { setSelectedExpense(expense); setEditDialogOpen(true); }} className="h-8 w-8" title="Edit">
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        {/* Approve - for submitted expenses */}
                        {canApprove && expense.status === "submitted" && (
                          <Button variant="ghost" size="icon" onClick={() => handleAction(expense, "approve")} className="h-8 w-8 text-green-600 hover:text-green-700" title="Approve">
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                        )}
                        {/* Reject - for submitted expenses */}
                        {canApprove && expense.status === "submitted" && (
                          <Button variant="ghost" size="icon" onClick={() => handleAction(expense, "reject")} className="h-8 w-8 text-red-600 hover:text-red-700" title="Reject">
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}
                        {/* Pay - for approved expenses */}
                        {canApprove && expense.status === "approved" && (
                          <Button variant="ghost" size="icon" onClick={() => handleAction(expense, "pay")} className="h-8 w-8 text-purple-600 hover:text-purple-700" title="Mark as Paid">
                            <DollarSign className="w-4 h-4" />
                          </Button>
                        )}
                        {/* Delete - only for draft expenses by current user or owner */}
                        {(expense.status === "draft" && (expense.submittedBy === currentUser?.id || can("manage_financial"))) && (
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(expense)} className="h-8 w-8 text-red-600 hover:text-red-700" title="Delete">
                            <FileText className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Dialogs */}
      <ExpenseDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        mode="create"
        onSubmit={handleCreate}
      />
      <ExpenseDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        expense={selectedExpense}
        mode="edit"
        onSubmit={handleUpdate}
      />
      <ExpenseDialog
        open={viewDialogOpen}
        onOpenChange={setViewDialogOpen}
        expense={selectedExpense}
        mode="view"
        onSubmit={() => {}}
      />
      <ExpenseActionDialog
        open={actionDialog.open}
        onOpenChange={(open) => setActionDialog({ ...actionDialog, open })}
        expense={actionDialog.expense}
        action={actionDialog.action}
        onConfirm={handleActionConfirm}
      />
    </div>
  );
}