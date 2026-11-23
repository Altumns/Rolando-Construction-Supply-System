"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { User, UserRole, Permission } from "@/types/entities";
import { ROLE_PERMISSIONS } from "@/lib/constants/roles";
import { generateId } from "@/lib/utils";

// Simulated user data for prototype
const SIMULATED_USERS: User[] = [
  {
    id: "user-owner-1",
    name: "Rolando Santos",
    email: "owner@rcs.com",
    phone: "+63 917 123 4567",
    role: "owner",
    permissions: ROLE_PERMISSIONS.owner,
    status: "active",
    lastLoginAt: new Date().toISOString(),
    loginCount: 42,
    twoFactorEnabled: false,
    sessionTimeout: 60,
    failedLoginAttempts: 0,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-assistant-1",
    name: "Maria Dela Cruz",
    email: "assistant@rcs.com",
    phone: "+63 918 234 5678",
    role: "assistant",
    permissions: ROLE_PERMISSIONS.assistant,
    status: "active",
    lastLoginAt: new Date(Date.now() - 86400000).toISOString(),
    loginCount: 15,
    twoFactorEnabled: false,
    sessionTimeout: 30,
    failedLoginAttempts: 0,
    createdAt: "2024-02-01T08:00:00Z",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-driver-1",
    name: "Juan Reyes",
    email: "driver1@rcs.com",
    phone: "+63 919 345 6789",
    role: "driver",
    permissions: ROLE_PERMISSIONS.driver,
    status: "active",
    lastLoginAt: new Date(Date.now() - 3600000).toISOString(),
    loginCount: 8,
    twoFactorEnabled: false,
    sessionTimeout: 120,
    failedLoginAttempts: 0,
    createdAt: "2024-03-01T08:00:00Z",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-driver-2",
    name: "Pedro Garcia",
    email: "driver2@rcs.com",
    phone: "+63 920 456 7890",
    role: "driver",
    permissions: ROLE_PERMISSIONS.driver,
    status: "active",
    lastLoginAt: new Date(Date.now() - 7200000).toISOString(),
    loginCount: 5,
    twoFactorEnabled: false,
    sessionTimeout: 120,
    failedLoginAttempts: 0,
    createdAt: "2024-03-15T08:00:00Z",
    updatedAt: new Date().toISOString(),
  },
];

interface AuthState {
  // State
  currentUser: User | null;
  currentRole: UserRole | null;
  isAuthenticated: boolean;
  users: User[];
  hydrated: boolean;

  // Actions
  setRole: (role: UserRole) => void;
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchRole: (role: UserRole) => void;

  // User management (Owner only)
  createUser: (userData: Omit<User, "id" | "createdAt" | "updatedAt" | "loginCount" | "lastLoginAt">) => User;
  updateUser: (id: string, updates: Partial<User>) => User | null;
  deactivateUser: (id: string) => boolean;
  deleteUser: (id: string) => boolean;
  getUser: (id: string) => User | undefined;
  getUsersByRole: (role: UserRole) => User[];

  // Permissions
  hasPermission: (permission: Permission) => boolean;
  getPermissions: () => Permission[];
  canAccess: (path: string) => boolean;

  // Session
  updateLastLogin: (userId: string) => void;
  incrementFailedAttempts: (userId: string) => void;
  resetFailedAttempts: (userId: string) => void;
  lockUser: (userId: string, durationMinutes: number) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentUser: null,
      currentRole: null,
      isAuthenticated: false,
      users: SIMULATED_USERS,
      hydrated: false,

      // Set current role (for prototype role switching)
      setRole: (role: UserRole) => {
        const user = get().users.find((u) => u.role === role && u.status === "active");
        if (user) {
          set({ currentUser: user, currentRole: role, isAuthenticated: true });
        }
      },

      // Set current user directly
      setUser: (user: User | null) => {
        if (user) {
          set({ currentUser: user, currentRole: user.role, isAuthenticated: true });
        } else {
          set({ currentUser: null, currentRole: null, isAuthenticated: false });
        }
      },

      // Simulated login
      login: async (email: string, password: string) => {
        // Simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 500));

        const user = get().users.find(
          (u) => u.email === email && u.status === "active"
        );

        if (!user) {
          return { success: false, error: "Invalid credentials" };
        }

        // In prototype, any password works for demo
        if (password.length < 3) {
          get().incrementFailedAttempts(user.id);
          return { success: false, error: "Password too short (demo: min 3 chars)" };
        }

        // Reset failed attempts on success
        get().resetFailedAttempts(user.id);
        get().updateLastLogin(user.id);

        set({ currentUser: user, currentRole: user.role, isAuthenticated: true });
        return { success: true };
      },

      // Logout
      logout: () => {
        set({ currentUser: null, currentRole: null, isAuthenticated: false });
      },

      // Switch role (prototype feature)
      switchRole: (role: UserRole) => {
        get().setRole(role);
      },

      // User management
      createUser: (userData) => {
        const newUser: User = {
          ...userData,
          id: generateId("user"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          loginCount: 0,
          lastLoginAt: undefined,
        };
        set((state) => ({ users: [...state.users, newUser] }));
        return newUser;
      },

      updateUser: (id, updates) => {
        let updatedUser: User | null = null;
        set((state) => {
          const index = state.users.findIndex((u) => u.id === id);
          if (index === -1) return state;
          updatedUser = { ...state.users[index], ...updates, updatedAt: new Date().toISOString() };
          const newUsers = [...state.users];
          newUsers[index] = updatedUser!;
          return { users: newUsers };
        });
        return updatedUser;
      },

      deactivateUser: (id) => {
        const user = get().users.find((u) => u.id === id);
        if (!user) return false;
        if (user.role === "owner") return false; // Cannot deactivate owner

        get().updateUser(id, { status: "inactive" });
        return true;
      },

      deleteUser: (id) => {
        const user = get().users.find((u) => u.id === id);
        if (!user) return false;
        if (user.role === "owner") return false; // Cannot delete owner

        set((state) => ({ users: state.users.filter((u) => u.id !== id) }));
        return true;
      },

      getUser: (id) => get().users.find((u) => u.id === id),

      getUsersByRole: (role) => get().users.filter((u) => u.role === role),

      // Permissions
      hasPermission: (permission) => {
        const { currentUser } = get();
        if (!currentUser) return false;
        if (currentUser.role === "owner") return true; // Owner has all
        return currentUser.permissions.includes(permission);
      },

      getPermissions: () => {
        const { currentUser } = get();
        if (!currentUser) return [];
        if (currentUser.role === "owner") return ROLE_PERMISSIONS.owner;
        return currentUser.permissions;
      },

      canAccess: (path) => {
        const { currentRole } = get();
        if (!currentRole) return false;

        // Define path access rules
        if (path.startsWith("/owner/")) return currentRole === "owner";
        if (path.startsWith("/assistant/")) return ["owner", "assistant"].includes(currentRole);
        if (path.startsWith("/driver/")) return ["owner", "driver"].includes(currentRole);
        if (path.startsWith("/shop/")) return true; // Public
        if (path.startsWith("/auth/")) return true; // Auth pages
        return false;
      },

      // Session management
      updateLastLogin: (userId) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId
              ? { ...u, lastLoginAt: new Date().toISOString(), loginCount: u.loginCount + 1, updatedAt: new Date().toISOString() }
              : u
          ),
        }));
      },

      incrementFailedAttempts: (userId) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId
              ? { ...u, failedLoginAttempts: u.failedLoginAttempts + 1, updatedAt: new Date().toISOString() }
              : u
          ),
        }));
      },

      resetFailedAttempts: (userId) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId
              ? { ...u, failedLoginAttempts: 0, lockedUntil: undefined, updatedAt: new Date().toISOString() }
              : u
          ),
        }));
      },

      lockUser: (userId, durationMinutes) => {
        const lockedUntil = new Date(Date.now() + durationMinutes * 60000).toISOString();
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId ? { ...u, lockedUntil, updatedAt: new Date().toISOString() } : u
          ),
        }));
      },
    }),
    {
      name: "rcs-auth-storage",
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
            clear: () => {},
            key: () => null,
            length: 0,
          } as Storage;
        }
        return localStorage;
      }),
      partialize: (state) => ({
        currentUser: state.currentUser,
        currentRole: state.currentRole,
        isAuthenticated: state.isAuthenticated,
        users: state.users,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
        }
      },
      skipHydration: true,
    }
  )
);

// Selectors for common use cases
export const useCurrentUser = () => useAuthStore(useShallow((state) => state.currentUser));
export const useCurrentRole = () => useAuthStore(useShallow((state) => state.currentRole));
export const useIsAuthenticated = () => useAuthStore(useShallow((state) => state.isAuthenticated));
export const useHydrated = () => useAuthStore(useShallow((state) => state.hydrated));
export const useHasPermission = (permission: Permission) => useAuthStore(useShallow((state) => state.hasPermission(permission)));

// useCanAccess uses getState() for synchronous access (canAccess is a pure function reading currentRole)
export const useCanAccess = (path: string) => useAuthStore.getState().canAccess(path);
export const useAllUsers = () => useAuthStore((state) => state.users);