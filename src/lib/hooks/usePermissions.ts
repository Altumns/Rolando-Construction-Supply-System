"use client";

import { useMemo } from "react";
import { useAuthStore, useCurrentUser, useCurrentRole, useIsAuthenticated, useCanAccess } from "@/lib/store/useAuthStore";
import type { Permission } from "@/lib/constants/roles";

/**
 * Hook for checking permissions at both page level and action level.
 * Returns functions to check permissions and enforce access.
 * Uses synchronous getState() access to avoid hook order violations.
 */
export function usePermissions() {
  const currentUser = useCurrentUser();
  const currentRole = useCurrentRole();
  const isAuthenticated = useIsAuthenticated();
  const canAccess = useCanAccess;

  const permissions = useMemo(
    () => (currentUser?.role === "owner" ? ["*"] : currentUser?.permissions ?? []),
    [currentUser]
  );

  // Use synchronous getState() access to avoid calling hooks inside regular functions
  const can = (permission: Permission): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === "owner") return true;
    return useAuthStore.getState().hasPermission(permission);
  };

  const canAccessPage = (path: string): boolean => {
    if (!currentRole) return false;
    return canAccess(path);
  };

  const requirePermission = (permission: Permission): boolean => {
    return can(permission);
  };

  const requirePageAccess = (path: string): boolean => {
    return canAccessPage(path);
  };

  return {
    // State
    currentUser,
    currentRole,
    permissions,
    isAuthenticated,

    // Page-level access
    canAccess: canAccessPage,
    requirePageAccess,

    // Action-level access
    can,
    requirePermission,

    // Role checks
    isOwner: currentRole === "owner",
    isAssistant: currentRole === "assistant",
    isDriver: currentRole === "driver",
    isCustomer: currentRole === "customer",

    // Helper for conditional rendering
    hasAnyPermission: (perms: Permission[]) => perms.some((p) => can(p)),
    hasAllPermissions: (perms: Permission[]) => perms.every((p) => can(p)),
  };
}

/**
 * Hook for page-level guard - redirects if no access
 * Use in layout.tsx or page.tsx to protect entire pages
 */
export function usePageGuard(allowedRoles?: ("owner" | "assistant" | "driver" | "customer")[]) {
  const { currentRole, isAuthenticated } = useAuthStore();

  const hasAccess = useMemo(() => {
    if (!isAuthenticated || !currentRole) return false;
    if (allowedRoles && allowedRoles.length > 0) {
      return allowedRoles.includes(currentRole);
    }
    return true;
  }, [isAuthenticated, currentRole, allowedRoles]);

  return { hasAccess, currentRole, isAuthenticated };
}