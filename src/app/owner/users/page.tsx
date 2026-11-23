"use client";

import { useState, useMemo, useEffect } from "react";
import { useAuthStore, useHydrated, useAllUsers } from "@/lib/store/useAuthStore";
import { usePermissions } from "@/lib/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { formatDate } from "@/lib/utils";
import {
  Users,
  Plus,
  Search,
  Edit,
  Trash2,
  UserPlus,
  UserMinus,
} from "lucide-react";
import { User, UserRole, Permission, UserFormData } from "@/types/entities";
import { ROLE_PERMISSIONS, ROLE_LABELS } from "@/lib/constants/roles";

// Permission categories for UI grouping
const PERMISSION_CATEGORIES: Record<string, Permission[]> = {
  products: [
    "view_products", "manage_products", "manage_categories", "view_prices",
    "change_prices", "view_stock", "manage_stock", "import_products", "export_products"
  ],
  inventory: [
    "record_stock_in", "record_stock_out", "conduct_stock_count", "view_stock_movements",
    "adjust_stock", "configure_low_stock_thresholds", "view_stock_alerts"
  ],
  suppliers: [
    "view_suppliers", "manage_suppliers", "view_purchase_orders", "create_purchase_orders",
    "manage_purchase_orders", "receive_purchase_orders", "view_supplier_payments", "manage_supplier_payments"
  ],
  pos: [
    "process_pos", "apply_discount_within_limit", "apply_discount_exceeds_limit",
    "manage_discounts", "view_pos_history", "manage_cash_register", "view_receipts",
    "reprint_receipts", "process_refunds", "approve_refunds", "request_refund", "force_offline_sync"
  ],
  sales: [
    "view_sales_history", "view_in_store_sales", "view_online_sales", "export_sales"
  ],
  customers: [
    "view_customers", "manage_customers", "view_customer_orders", "handle_customer_inquiries"
  ],
  online_orders: [
    "view_online_orders", "approve_online_orders", "reject_online_orders",
    "adjust_online_orders", "prepare_online_orders", "update_prep_status",
    "request_cancellation", "approve_cancellation"
  ],
  deliveries: [
    "view_deliveries", "manage_deliveries", "assign_deliveries", "update_delivery_status",
    "view_delivery_routes", "manage_trucks", "manage_drivers",
    "upload_proof_of_delivery", "report_failed_delivery", "view_delivery_history"
  ],
  financial: [
    "view_expenses", "submit_expenses", "approve_expenses", "view_cash_flow",
    "manage_financial", "view_financial_reports", "view_supplier_payments", "record_supplier_payments"
  ],
  reports: [
    "view_sales_reports", "view_product_sales_reports", "view_inventory_reports",
    "view_payment_reports", "view_delivery_reports", "view_supplier_reports",
    "view_expense_reports", "view_cash_flow_reports", "export_reports"
  ],
  notifications: [
    "view_notifications", "manage_notification_preferences"
  ],
  users: [
    "view_users", "create_users", "edit_users", "deactivate_users",
    "manage_permissions", "view_login_history", "view_activity_logs", "manage_security_settings"
  ],
  system: [
    "manage_settings", "manage_backups", "restore_backups", "view_system_logs",
    "manage_website_content", "manage_business_hours", "manage_delivery_config",
    "manage_payment_methods", "manage_inventory_settings", "manage_pos_settings", "manage_order_settings"
  ],
};

const ROLE_OPTIONS = [
  { value: "owner", label: "Owner" },
  { value: "assistant", label: "Part-Time Assistant" },
  { value: "driver", label: "Driver" },
  { value: "customer", label: "Customer" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

type FormData = UserFormData;

function UserRow({ user, onEdit, onDelete, onToggleStatus, currentUserId }: {
  user: User;
  onEdit: (user: User) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string, status: "active" | "inactive") => void;
  currentUserId: string;
}) {
  const isCurrentUser = user.id === currentUserId;
  const isOwner = user.role === "owner";

  return (
    <TableRow className="hover:bg-accent transition-colors">
      <TableCell className="font-mono text-sm">{user.id}</TableCell>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-sm font-medium text-primary">
              {user.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </span>
          </div>
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant={user.role === "owner" ? "default" : user.role === "assistant" ? "secondary" : user.role === "driver" ? "outline" : "success"}>
          {ROLE_LABELS[user.role] || user.role}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge variant={user.status === "active" ? "success" : "secondary"}>
          {user.status}
        </Badge>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <div className="flex flex-wrap gap-1">
          {user.permissions.slice(0, 3).map(p => (
            <Badge key={p} variant="outline" className="text-xs">{p}</Badge>
          ))}
          {user.permissions.length > 3 && (
            <Badge variant="outline" className="text-xs">+{user.permissions.length - 3} more</Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="hidden lg:table-cell">{formatDate(user.lastLoginAt)}</TableCell>
      <TableCell className="hidden lg:table-cell">{user.loginCount}</TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => onEdit(user)} className="h-7 w-7" aria-label={`Edit ${user.name}`}>
            <Edit className="w-4 h-4" />
          </Button>
          {!isCurrentUser && !isOwner && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onToggleStatus(user.id, user.status === "active" ? "inactive" : "active")}
              className="h-7 w-7"
              aria-label={user.status === "active" ? `Deactivate ${user.name}` : `Activate ${user.name}`}
            >
              {user.status === "active" ? <UserMinus className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </Button>
          )}
          {!isCurrentUser && !isOwner && (
            <Button variant="ghost" size="icon" onClick={() => onDelete(user.id)} className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" aria-label={`Delete ${user.name}`}>
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

function UserFormDialog({
  open,
  onOpenChange,
  user,
  onSubmit,
  isEditing
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: Partial<User> | null;
  onSubmit: (data: UserFormData) => void;
  isEditing: boolean;
}) {
  const [formData, setFormData] = useState<UserFormData>({
    name: "",
    email: "",
    phone: "",
    role: "assistant",
    permissions: [],
    status: "active",
    password: "",
    confirmPassword: "",
    twoFactorEnabled: false,
    sessionTimeout: 30,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        role: user.role || "assistant",
        permissions: user.permissions || [],
        status: (user.status === "active" || user.status === "inactive") ? user.status : "active",
        password: "",
        confirmPassword: "",
        twoFactorEnabled: user.twoFactorEnabled || false,
        sessionTimeout: user.sessionTimeout || 30,
      });
    } else {
      setFormData({
        name: "",
        email: "",
        phone: "",
        role: "assistant",
        permissions: [],
        status: "active",
        password: "",
        confirmPassword: "",
        twoFactorEnabled: false,
        sessionTimeout: 30,
      });
    }
    setErrors({});
  }, [user, open]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email format";
    if (!isEditing && !formData.password) newErrors.password = "Password is required";
    if (!isEditing && formData.password && formData.password.length < 3) newErrors.password = "Password must be at least 3 characters";
    if (!isEditing && formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
      onOpenChange(false);
    }
  };

  const handleChange = (field: keyof FormData, value: string | number | boolean | Permission[] | undefined) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: "" }));
  };

  const rolePermissions = ROLE_PERMISSIONS[formData.role] || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit User" : "Create New User"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input id="name" value={formData.name} onChange={e => handleChange("name", e.target.value)} placeholder="Juan Dela Cruz" />
                {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
              </div>

              <div>
                <Label htmlFor="email">Email *</Label>
                <Input id="email" type="email" value={formData.email} onChange={e => handleChange("email", e.target.value)} placeholder="user@rcs.com" />
                {errors.email && <p className="text-sm text-destructive mt-1">{errors.email}</p>}
              </div>

              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={formData.phone} onChange={e => handleChange("phone", e.target.value)} placeholder="+63 9XX XXX XXXX" />
              </div>

              <div>
                <Label htmlFor="role">Role *</Label>
                <Select value={formData.role} onValueChange={v => handleChange("role", v as UserRole)}>
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={v => handleChange("status", v as "active" | "inactive")}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="password">{isEditing ? "New Password (leave blank to keep current)" : "Password *"}</Label>
                <Input id="password" type="password" value={formData.password} onChange={e => handleChange("password", e.target.value)} placeholder="••••••••" />
                {errors.password && <p className="text-sm text-destructive mt-1">{errors.password}</p>}
              </div>

              {!isEditing && (
                <div className="md:col-span-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input id="confirmPassword" type="password" value={formData.confirmPassword} onChange={e => handleChange("confirmPassword", e.target.value)} placeholder="••••••••" />
                  {errors.confirmPassword && <p className="text-sm text-destructive mt-1">{errors.confirmPassword}</p>}
                </div>
              )}

              <div className="md:col-span-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="twoFactorEnabled"
                    checked={formData.twoFactorEnabled}
                    onCheckedChange={checked => handleChange("twoFactorEnabled", checked)}
                  />
                  <Label htmlFor="twoFactorEnabled">Two-Factor Authentication <SimulatedBadge feature="2FA" inline size="sm" /></Label>
                </div>
              </div>

              <div>
                <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                <Input id="sessionTimeout" type="number" value={formData.sessionTimeout} onChange={e => handleChange("sessionTimeout", parseInt(e.target.value) || 30)} min="5" max="1440" className="w-32" />
              </div>
            </div>

            <Separator />

            <div>
              <h4 className="font-medium mb-3">Permissions</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Role defaults: {rolePermissions.length} permissions. Customize below.
              </p>
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {Object.entries(PERMISSION_CATEGORIES).map(([category, permissions]) => (
                  <div key={category} className="border rounded-lg p-3">
                    <h5 className="font-medium text-sm mb-2 capitalize">{category.replace("_", " ")}</h5>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {permissions.map(perm => (
                        <Label key={perm} className="flex items-center gap-2 cursor-pointer text-sm">
                          <Checkbox
                            checked={formData.permissions?.includes(perm) || rolePermissions.includes(perm)}
                            onCheckedChange={checked => {
                              const current = formData.permissions || [];
                              if (checked) {
                                handleChange("permissions", [...current, perm]);
                              } else {
                                handleChange("permissions", current.filter((p: Permission): boolean => p !== perm));
                              }
                            }}
                          />
                          <span>{perm.replace(/_/g, " ")}</span>
                        </Label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{isEditing ? "Update User" : "Create User"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PermissionManagementDialog({
  open,
  onOpenChange,
  user,
  onSubmit
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSubmit: (permissions: Permission[]) => void;
}) {
  const [permissions, setPermissions] = useState<Permission[]>([]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPermissions(user.permissions);
    }
  }, [user]);

  const handleToggle = (permission: Permission) => {
    setPermissions(prev => prev.includes(permission)
      ? prev.filter(p => p !== permission)
      : [...prev, permission]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Permissions for {user?.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {Object.entries(PERMISSION_CATEGORIES).map(([category, perms]) => (
            <div key={category} className="border rounded-lg p-3">
              <h5 className="font-medium text-sm mb-2 capitalize">{category.replace("_", " ")}</h5>
              <div className="grid gap-2 sm:grid-cols-2">
                {perms.map(perm => (
                  <Label key={perm} className="flex items-center gap-2 cursor-pointer text-sm">
                    <Checkbox
                      checked={permissions.includes(perm)}
                      onCheckedChange={_checked => handleToggle(perm)}
                    />
                    <span>{perm.replace(/_/g, " ")}</span>
                  </Label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onSubmit(permissions); onOpenChange(false); }}>Save Permissions</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function UsersPage() {
  const hydrated = useHydrated();
  const users = useAllUsers();
  const { currentUser } = useAuthStore();
  const { can } = usePermissions();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [permissionUser, setPermissionUser] = useState<User | null>(null);

  const canView = can("view_users");
  const canManage = can("create_users") || can("edit_users");

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!user.name.toLowerCase().includes(query) && !user.email.toLowerCase().includes(query)) {
          return false;
        }
      }
      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      if (statusFilter !== "all" && user.status !== statusFilter) return false;
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setEditDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      useAuthStore.getState().deleteUser(id);
    }
  };

  const handleToggleStatus = (id: string, status: "active" | "inactive") => {
    useAuthStore.getState().updateUser(id, { status });
  };

  const handleSubmit = (data: UserFormData) => {
    // Remove form-only fields first
    const { password, ...formData } = data;
    const updates: Partial<User> = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      role: formData.role,
      permissions: formData.permissions,
      status: formData.status,
      twoFactorEnabled: formData.twoFactorEnabled,
      sessionTimeout: formData.sessionTimeout ?? 30,
    };
    if (password) updates.passwordHash = password;

    if (editingUser) {
      useAuthStore.getState().updateUser(editingUser.id, updates);
    } else {
      useAuthStore.getState().createUser(updates as Omit<User, "id" | "createdAt" | "updatedAt" | "loginCount" | "lastLoginAt">);
    }
  };

  const handlePermissionSubmit = (perms: Permission[]) => {
    if (permissionUser) {
      useAuthStore.getState().updateUser(permissionUser.id, { permissions: perms });
    }
  };

  const _handleOpenPermissionDialog = (user: User) => {
    setPermissionUser(user);
    setPermissionDialogOpen(true);
  };

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">User Management</h1>
            <p className="text-muted-foreground">Manage user accounts and permissions</p>
          </div>
          <SimulatedBadge feature="User Management" />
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
            <Users className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don&apos;t have permission to manage users.</p>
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
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Manage user accounts and permissions</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="User Management" inline size="sm" />
          {canManage && (
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add User
                </Button>
              </DialogTrigger>
              <UserFormDialog
                open={editDialogOpen && !editingUser}
                onOpenChange={setEditDialogOpen}
                user={null}
                onSubmit={handleSubmit}
                isEditing={false}
              />
            </Dialog>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[250px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {ROLE_OPTIONS.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="border-border/50">
        <CardHeader className="pb-0">
          <CardTitle className="flex items-center justify-between">
            <span>Users ({filteredUsers.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredUsers.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Permissions</TableHead>
                    <TableHead className="hidden lg:table-cell">Last Login</TableHead>
                    <TableHead className="hidden lg:table-cell">Logins</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map(user => (
                    <UserRow
                      key={user.id}
                      user={user}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onToggleStatus={handleToggleStatus}
                      currentUserId={currentUser?.id || ""}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <Users className="w-12 h-12 mb-2 opacity-50" />
              <p>No users found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      {canManage && (
        <Dialog open={editDialogOpen && !!editingUser} onOpenChange={setEditDialogOpen}>
          <UserFormDialog
            open={editDialogOpen && !!editingUser}
            onOpenChange={setEditDialogOpen}
            user={editingUser}
            onSubmit={handleSubmit}
            isEditing={true}
          />
        </Dialog>
      )}

      {/* Permission Management Dialog */}
      {canManage && (
        <Dialog open={permissionDialogOpen} onOpenChange={setPermissionDialogOpen}>
          <PermissionManagementDialog
            open={permissionDialogOpen}
            onOpenChange={setPermissionDialogOpen}
            user={permissionUser}
            onSubmit={handlePermissionSubmit}
          />
        </Dialog>
      )}
    </div>
  );
}