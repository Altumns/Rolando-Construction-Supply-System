"use client";

import { useCallback } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import type { UserRole } from "@/lib/constants/roles";

/**
 * Hook for role switching and role-related utilities.
 * In prototype, allows switching between simulated users.
 */
export function useRole() {
  const {
    currentUser,
    currentRole,
    isAuthenticated,
    users,
    setRole,
    switchRole,
    login,
    logout,
  } = useAuthStore();

  const availableRoles = useCallback((): UserRole[] => {
    const roles = new Set<UserRole>();
    users.forEach((u) => {
      if (u.status === "active") roles.add(u.role);
    });
    return Array.from(roles);
  }, [users]);

  const getUsersByRole = useCallback(
    (role: UserRole) => users.filter((u) => u.role === role && u.status === "active"),
    [users]
  );

  const canSwitchTo = useCallback(
    (role: UserRole) => {
      return users.some((u) => u.role === role && u.status === "active");
    },
    [users]
  );

  return {
    currentUser,
    currentRole,
    isAuthenticated,
    availableRoles: availableRoles(),
    users,
    getUsersByRole,
    canSwitchTo,
    setRole,
    switchRole,
    login,
    logout,
  };
}