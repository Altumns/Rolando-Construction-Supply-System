"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useAuthStore, useHydrated } from "@/lib/store/useAuthStore";
import { useCustomerStore, useCustomerStoreHydrated } from "@/lib/store/useCustomerStore";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Shield,
  Bell,
  CreditCard,
  Save,
  Loader2,
} from "lucide-react";

export default function ShopProfile() {
  const router = useRouter();
  const hydrated = useHydrated();
  const customerHydrated = useCustomerStoreHydrated();
  const { currentUser, isAuthenticated, login, logout } = useAuthStore();
  const { updateCustomer, findByEmail, findByPhone } = useCustomerStore();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<string>("profile");
  const [isLoading, setIsLoading] = useState(false);

  // Profile form state
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    phone: "",
  });

  // Security form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Notification preferences
  const [notificationPrefs, setNotificationPrefs] = useState({
    email: true,
    sms: true,
    push: false,
    orderUpdates: true,
    promotions: false,
  });

  // Load customer data when authenticated
  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: initialize form from auth state */
  useEffect(() => {
    if (hydrated && customerHydrated && isAuthenticated && currentUser) {
      setProfileData({
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone || "",
      });

      // Try to get customer record for notification preferences
      const customer = useCustomerStore.getState().findByEmail(currentUser.email);
      if (customer) {
        setNotificationPrefs({
          email: customer.notificationPreferences.email,
          sms: customer.notificationPreferences.sms,
          push: customer.notificationPreferences.push,
          orderUpdates: customer.notificationPreferences.orderUpdates,
          promotions: customer.notificationPreferences.promotions,
        });
      }
    }
  }, [hydrated, customerHydrated, isAuthenticated, currentUser]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Validate profile form
  const validateProfile = () => {
    const errors: Record<string, string> = {};
    if (!profileData.name.trim()) {
      errors.name = "Name is required";
    } else if (profileData.name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters";
    }
    if (!profileData.email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) {
      errors.email = "Please enter a valid email address";
    }
    if (!profileData.phone) {
      errors.phone = "Phone number is required";
    } else if (!/^\+?63\s?9\d{9}$/.test(profileData.phone.replace(/\s/g, ""))) {
      errors.phone = "Please enter a valid Philippine mobile number (+63 9XX XXX XXXX)";
    }
    return errors;
  };

  // Validate password form
  const validatePassword = () => {
    const errors: Record<string, string> = {};
    if (!currentPassword) {
      errors.currentPassword = "Current password is required";
    }
    if (!newPassword) {
      errors.newPassword = "New password is required";
    } else if (newPassword.length < 8) {
      errors.newPassword = "Password must be at least 8 characters";
    } else if (!/[A-Z]/.test(newPassword)) {
      errors.newPassword = "Password must contain at least one uppercase letter";
    } else if (!/[a-z]/.test(newPassword)) {
      errors.newPassword = "Password must contain at least one lowercase letter";
    } else if (!/[0-9]/.test(newPassword)) {
      errors.newPassword = "Password must contain at least one number";
    }
    if (newPassword !== confirmNewPassword) {
      errors.confirmNewPassword = "Passwords do not match";
    }
    return errors;
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const errors = validateProfile();
    if (Object.keys(errors).length > 0) {
      toast({
        title: "Validation Error",
        description: Object.values(errors).join(", "),
        variant: "destructive",
      });
      return;
    }

    // Check for duplicate email/phone
    if (profileData.email !== currentUser.email) {
      const existing = findByEmail(profileData.email);
      if (existing && existing.id !== currentUser.id) {
        toast({
          title: "Email Already Exists",
          description: "This email is already registered to another account.",
          variant: "destructive",
        });
        return;
      }
    }

    if (profileData.phone !== currentUser.phone) {
      const existing = findByPhone(profileData.phone);
      if (existing && existing.id !== currentUser.id) {
        toast({
          title: "Phone Already Exists",
          description: "This phone number is already registered to another account.",
          variant: "destructive",
        });
        return;
      }
    }

    setIsLoading(true);
    try {
      // Update user in auth store
      const updatedUser = updateCustomer(currentUser.id, {
        name: profileData.name.trim(),
        email: profileData.email.trim().toLowerCase(),
        phone: profileData.phone.trim(),
      });

      if (updatedUser) {
        login(updatedUser.email, currentUser.role);
        toast({
          title: "Profile Updated",
          description: "Your profile has been successfully updated.",
        });
      } else {
        toast({
          title: "Update Failed",
          description: "Failed to update profile. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update profile.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors = validatePassword();
    if (Object.keys(errors).length > 0) {
      toast({
        title: "Validation Error",
        description: Object.values(errors).join(", "),
        variant: "destructive",
      });
      return;
    }

    // In a real app, we'd verify current password against hash
    // For prototype, we'll just simulate success if current password is provided
    setIsLoading(true);
    try {
      // Simulate password change
      await new Promise((resolve) => setTimeout(resolve, 1000));

      toast({
        title: "Password Changed",
        description: "Your password has been successfully updated.",
      });

      // Clear form
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch {
      toast({
        title: "Change Failed",
        description: "Failed to change password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNotificationPrefsChange = (key: string, value: boolean) => {
    setNotificationPrefs((prev) => ({ ...prev, [key]: value }));
    // In real app, would save to customer store
    toast({
      title: "Preferences Updated",
      description: "Notification preferences will be saved with your next profile update.",
    });
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      return;
    }
    if (!confirm("This will permanently delete all your data including order history and addresses. Continue?")) {
      return;
    }

    setIsLoading(true);
    try {
      // Simulate account deletion
      await new Promise((resolve) => setTimeout(resolve, 1000));
      logout();
      toast({
        title: "Account Deleted",
        description: "Your account has been permanently deleted.",
      });
      router.push("/shop");
    } catch {
      toast({
        title: "Deletion Failed",
        description: "Failed to delete account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!hydrated || !customerHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <User className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Please Sign In</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          You need to be logged in to view and manage your profile.
        </p>
        <Button asChild size="lg" className="gap-2">
          <a href="/shop/account/login?callbackUrl=/shop/account/profile">
            Sign In
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">My Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your personal information and preferences</p>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Customer Profile" inline size="sm" />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">
            <User className="w-4 h-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security">
            <Lock className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="w-4 h-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="danger">
            <Shield className="w-4 h-4 mr-2" />
            Danger Zone
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Personal Information</CardTitle>
              <CardDescription>Update your basic profile information</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-xl">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Juan Dela Cruz"
                      className="pl-10"
                      disabled={isLoading}
                      autoComplete="name"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="pl-10"
                      disabled={isLoading}
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+63 9XX XXX XXXX"
                      className="pl-10"
                      disabled={isLoading}
                      autoComplete="tel"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Format: +63 9XX XXX XXXX</p>
                </div>

                <div className="pt-4 border-t flex justify-end">
                  <Button type="submit" disabled={isLoading} className="gap-2">
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Account Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account Information</CardTitle>
              <CardDescription>Your account details and statistics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Role</p>
                  <p className="font-medium capitalize">{currentUser?.role || "Customer"}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Member Since</p>
                  <p className="font-medium">{currentUser?.createdAt ? new Date(currentUser.createdAt).toLocaleDateString("en-PH") : "—"}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Last Login</p>
                  <p className="font-medium">{currentUser?.lastLoginAt ? new Date(currentUser.lastLoginAt).toLocaleDateString("en-PH") : "—"}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Login Count</p>
                  <p className="font-medium">{currentUser?.loginCount || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Change Password</CardTitle>
              <CardDescription>Update your password to keep your account secure</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-xl">
                <div className="space-y-1.5">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="currentPassword"
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 pr-10"
                      disabled={isLoading}
                      autoComplete="current-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                    >
                      {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="newPassword">New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 pr-10"
                      disabled={isLoading}
                      autoComplete="new-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                    >
                      {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Must be 8+ characters with uppercase, lowercase, and number
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="confirmNewPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 pr-10"
                      disabled={isLoading}
                      autoComplete="new-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </Button>
                  </div>
                </div>

                <div className="pt-4 border-t flex justify-end">
                  <Button type="submit" disabled={isLoading} className="gap-2">
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        Update Password
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Security Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Security Features</CardTitle>
              <CardDescription>Available security options for your account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-medium">Two-Factor Authentication</p>
                    <p className="text-sm text-muted-foreground">Add an extra layer of security (simulated)</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" disabled>Enable (Simulated)</Button>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-medium">Session Timeout</p>
                    <p className="text-sm text-muted-foreground">Automatic logout after inactivity (simulated)</p>
                  </div>
                </div>
                <span className="text-sm text-muted-foreground">30 minutes</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="font-medium">Failed Login Attempts</p>
                    <p className="text-sm text-muted-foreground">Account locks after 5 failed attempts (simulated)</p>
                  </div>
                </div>
                <span className="text-sm text-muted-foreground">0 attempts</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notification Preferences</CardTitle>
              <CardDescription>Choose how you&apos;d like to be notified</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Delivery Channels</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-muted/50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.email}
                      onChange={(e) => handleNotificationPrefsChange("email", e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Email Notifications</p>
                      <p className="text-sm text-muted-foreground">Receive updates via email (simulated)</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-muted/50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.sms}
                      onChange={(e) => handleNotificationPrefsChange("sms", e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">SMS Notifications</p>
                      <p className="text-sm text-muted-foreground">Receive updates via SMS (simulated)</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-muted/50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.push}
                      onChange={(e) => handleNotificationPrefsChange("push", e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Push Notifications</p>
                      <p className="text-sm text-muted-foreground">Receive browser push notifications (simulated)</p>
                    </div>
                  </label>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Notification Categories</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-muted/50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.orderUpdates}
                      onChange={(e) => handleNotificationPrefsChange("orderUpdates", e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Order Updates</p>
                      <p className="text-sm text-muted-foreground">Status changes, shipping, delivery notifications</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-muted/50 rounded-lg">
                    <input
                      type="checkbox"
                      checked={notificationPrefs.promotions}
                      onChange={(e) => handleNotificationPrefsChange("promotions", e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Promotions & Offers</p>
                      <p className="text-sm text-muted-foreground">Special deals, new products, sales events</p>
                    </div>
                  </label>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Quiet Hours</h4>
                <p className="text-sm text-muted-foreground">
                  Notifications will be silenced during these hours (simulated)
                </p>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <Label htmlFor="quiet-start">Start</Label>
                    <Input id="quiet-start" type="time" defaultValue="22:00" disabled />
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="quiet-end">End</Label>
                    <Input id="quiet-end" type="time" defaultValue="07:00" disabled />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <p className="font-medium mb-1">Simulated Notifications</p>
                  <p>All notification features in this prototype are simulated. No actual emails, SMS, or push notifications will be sent.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Danger Zone Tab */}
        <TabsContent value="danger" className="space-y-6">
          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="text-lg text-destructive flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>Irreversible actions that permanently affect your account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-lg">
                <h4 className="font-medium text-destructive mb-2">Delete Account</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Permanently delete your account and all associated data. This action cannot be undone.
                  All your order history, addresses, wishlist, and preferences will be permanently removed.
                </p>
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={isLoading}
                  className="gap-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4" />
                      Delete My Account
                    </>
                  )}
                </Button>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-2">What happens when you delete your account?</h4>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>All personal information will be permanently deleted</li>
                  <li>Order history and receipts will be removed</li>
                  <li>Saved addresses and payment methods will be deleted</li>
                  <li>Wishlist and preferences will be cleared</li>
                  <li>You will be logged out immediately</li>
                  <li>This action cannot be reversed</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}