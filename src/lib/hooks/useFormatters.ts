"use client";

import { useCallback } from "react";
import { formatCurrency, formatNumber, formatDate, formatDateTime, formatTime } from "@/lib/utils";

/**
 * Hook for consistent formatting across the application.
 * Provides currency (PHP), number, date, and time formatting.
 */
export function useFormatters() {
  const currency = useCallback(
    (amount: number, options?: { showZeroCents?: boolean; compact?: boolean }): string => {
      if (options?.compact && Math.abs(amount) >= 1000) {
        if (Math.abs(amount) >= 1_000_000) {
          return `₱${(amount / 1_000_000).toFixed(1)}M`;
        }
        return `₱${(amount / 1000).toFixed(1)}K`;
      }
      const formatted = formatCurrency(amount);
      if (!options?.showZeroCents) {
        return formatted.replace(/\.00$/, "");
      }
      return formatted;
    },
    []
  );

  const number = useCallback(
    (num: number): string => formatNumber(num),
    []
  );

  const date = useCallback(
    (date: Date | string, options?: Intl.DateTimeFormatOptions): string => formatDate(date, options),
    []
  );

  const dateTime = useCallback(
    (date: Date | string): string => formatDateTime(date),
    []
  );

  const time = useCallback(
    (date: Date | string): string => formatTime(date),
    []
  );

  const relativeTime = useCallback((date: Date | string): string => {
    const d = typeof date === "string" ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(d);
  }, []);

  return {
    currency,
    number,
    date,
    dateTime,
    time,
    relativeTime,
  };
}