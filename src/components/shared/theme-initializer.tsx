"use client";

import { useLayoutEffect } from "react";

/**
 * ThemeInitializer - Runs synchronously in useLayoutEffect to set the theme class
 * on the HTML element before browser paint to prevent flash of wrong theme.
 * useLayoutEffect runs synchronously after DOM mutations but before paint.
 */
export function ThemeInitializer({ storageKey = "rcs-theme", defaultTheme = "dark" }: {
  storageKey?: string;
  defaultTheme?: "light" | "dark";
}) {
  // This runs synchronously before the browser paints
  useLayoutEffect(() => {
    try {
      const theme = localStorage.getItem(storageKey);
      if (!theme) {
        // Check system preference as fallback
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        // Don't set localStorage here - let the ThemeProvider handle persistence
        // Just apply the theme class for initial render
        document.documentElement.classList.remove("light", "dark");
        document.documentElement.classList.add(prefersDark ? "dark" : "light");
        document.documentElement.setAttribute("data-theme", prefersDark ? "dark" : "light");
      } else {
        document.documentElement.classList.remove("light", "dark");
        document.documentElement.classList.add(theme);
        document.documentElement.setAttribute("data-theme", theme);
      }
    } catch {
      // Fallback to default theme
      document.documentElement.classList.add(defaultTheme);
      document.documentElement.setAttribute("data-theme", defaultTheme);
    }
  }, [storageKey, defaultTheme]);

  // This component renders nothing - it only runs the layout effect
  return null;
}