"use client";

import * as React from "react";
import { useTheme } from "./theme-provider";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, size = "icon", showLabel = false }: {
  className?: string;
  size?: "icon" | "sm" | "default" | "lg";
  showLabel?: boolean;
}) {
  const { theme: _theme, toggleTheme, resolvedTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={toggleTheme}
      aria-label={`Switch to ${resolvedTheme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${resolvedTheme === "light" ? "dark" : "light"} mode`}
      className={cn("relative", className)}
    >
      <span className="sr-only">
        {resolvedTheme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      </span>
      {/* Sun icon - visible in dark mode */}
      <Sun
        className={cn(
          "h-5 w-5 transition-all duration-200",
          resolvedTheme === "dark" ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
        )}
        aria-hidden="true"
      />
      {/* Moon icon - visible in light mode */}
      <Moon
        className={cn(
          "absolute h-5 w-5 transition-all duration-200",
          resolvedTheme === "light" ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"
        )}
        aria-hidden="true"
      />
      {showLabel && (
        <span className="ml-2 hidden sm:inline-block text-sm font-medium">
          {resolvedTheme === "light" ? "Light" : "Dark"}
        </span>
      )}
    </Button>
  );
}