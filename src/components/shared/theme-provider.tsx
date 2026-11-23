"use client";

import * as React from "react";
import { createContext, useContext, useEffect, useState, useCallback } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  resolvedTheme: Theme;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getInitialTheme(storageKey: string, defaultTheme: Theme): Theme {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem(storageKey) as Theme | null;
    if (stored) return stored;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  }
  return defaultTheme;
}

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  storageKey = "rcs-theme",
}: {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}) {
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme(storageKey, defaultTheme));
  const [resolvedTheme, setResolvedTheme] = useState<Theme>(() => getInitialTheme(storageKey, defaultTheme));
  const [mounted, setMounted] = useState(false);

  // Mark as mounted after initial render
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  // Apply theme to document
  useEffect(() => {
    if (!mounted) return;

    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolvedTheme);
    root.setAttribute("data-theme", resolvedTheme);
  }, [resolvedTheme, mounted]);

  // Listen for system theme changes (only if user hasn't set a preference)
  useEffect(() => {
    if (!mounted) return;

    const stored = localStorage.getItem(storageKey);
    if (stored) return; // User has explicit preference, don't auto-switch

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => {
      const newTheme = e.matches ? "dark" : "light";
      setTheme(newTheme);
      setResolvedTheme(newTheme);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [mounted, storageKey]);

  const setThemeValue = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    setResolvedTheme(newTheme);
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, newTheme);
    }
  }, [storageKey]);

  const toggleTheme = useCallback(() => {
    setThemeValue(theme === "light" ? "dark" : "light");
  }, [theme, setThemeValue]);

  // Don't render children until mounted to avoid flash
  if (!mounted) {
    return (
      <ThemeContext.Provider value={{
        theme: defaultTheme,
        setTheme: () => {},
        toggleTheme: () => {},
        resolvedTheme: defaultTheme,
      }}>
        {children}
      </ThemeContext.Provider>
    );
  }

  return (
    <ThemeContext.Provider value={{
      theme,
      setTheme: setThemeValue,
      toggleTheme,
      resolvedTheme,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}