"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addMonths, subMonths, addDays, isSameDay, isSameMonth, isBefore, isAfter } from "date-fns";

interface CalendarProps {
  mode?: "single" | "range" | "multiple";
  selected?: Date | undefined | { from: Date | undefined; to: Date | undefined };
  onSelect?: (date: Date | { from: Date | undefined; to: Date | undefined }) => void;
  initialFocus?: boolean;
  disabled?: Date[];
  className?: string;
  fromDate?: Date;
  toDate?: Date;
}

export function Calendar({
  mode = "single",
  selected,
  onSelect,
  initialFocus,
  disabled = [],
  className,
  fromDate,
  toDate,
}: CalendarProps) {
  const [mounted, setMounted] = React.useState(false);
  const [currentMonth, setCurrentMonth] = React.useState<Date>(() => {
    // Only run on client side to avoid SSR issues
    if (typeof window !== "undefined") {
      return new Date();
    }
    return new Date("2024-01-01"); // fallback for SSR
  });
  const [rangeStart, setRangeStart] = React.useState<Date | undefined>(
    mode === "range" && selected && typeof selected === "object" && "from" in selected ? selected.from : undefined
  );
  const [rangeEnd, setRangeEnd] = React.useState<Date | undefined>(
    mode === "range" && selected && typeof selected === "object" && "from" in selected ? selected.to : undefined
  );

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDisabled = (date: Date) => {
    if (fromDate && isBefore(date, startOfDay(fromDate))) return true;
    if (toDate && isAfter(date, endOfDay(toDate))) return true;
    return disabled.some((d) => isSameDay(d, date));
  };

  const isSelected = (date: Date) => {
    if (mode === "single" && selected instanceof Date) {
      return isSameDay(date, selected);
    }
    if (mode === "range" && rangeStart && rangeEnd) {
      return !isBefore(date, rangeStart) && !isAfter(date, rangeEnd);
    }
    if (mode === "range" && rangeStart) {
      return isSameDay(date, rangeStart);
    }
    return false;
  };

  const isInRange = (date: Date) => {
    if (mode === "range" && rangeStart && rangeEnd) {
      return isAfter(date, rangeStart) && isBefore(date, rangeEnd);
    }
    return false;
  };

  const handleDayClick = (date: Date) => {
    if (isDisabled(date)) return;

    if (mode === "single") {
      onSelect?.(date);
    } else if (mode === "range") {
      if (!rangeStart || (rangeStart && rangeEnd)) {
        setRangeStart(date);
        setRangeEnd(undefined);
        onSelect?.({ from: date, to: undefined });
      } else if (isBefore(date, rangeStart)) {
        setRangeEnd(rangeStart);
        setRangeStart(date);
        onSelect?.({ from: date, to: rangeStart });
      } else {
        setRangeEnd(date);
        onSelect?.({ from: rangeStart, to: date });
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, date: Date) => {
    if (isDisabled(date)) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleDayClick(date);
    }
  };

  const daysInMonth = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    const days: Date[] = [];
    let current = start;
    while (current <= end) {
      days.push(current);
      current = addDays(current, 1);
    }
    return days;
  }, [currentMonth]);

  const today = React.useMemo(() => {
    if (typeof window !== "undefined") {
      return new Date();
    }
    return new Date("2024-01-01");
  }, []);
  const monthName = format(currentMonth, "MMMM yyyy");

  // Don't render anything during SSR to avoid hydration mismatches
  if (!mounted) {
    return (
      <div className={cn("rounded-md border border-border bg-card p-3", className)} aria-hidden="true">
        <div className="h-8 mb-3" />
        <div className="grid grid-cols-7 gap-1 mb-1">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground py-1">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Calendar days" aria-hidden="true">
          {[...Array(42)].map((_, i) => (
            <div key={i} className="h-9 w-9" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("rounded-md border border-border bg-card p-3", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          className="h-8 w-8 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors flex items-center justify-center"
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-medium text-sm">{monthName}</span>
        <button
          type="button"
          className="h-8 w-8 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors flex items-center justify-center"
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <div key={day} className="text-center text-xs font-medium text-muted-foreground py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Calendar days">
        {daysInMonth.map((day) => {
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const selectedState = isSelected(day);
          const inRange = isInRange(day);
          const disabled = isDisabled(day);

          return (
            <div
              key={day.toISOString()}
              role="gridcell"
              className={cn(
                "h-9 w-9 flex items-center justify-center text-sm font-medium rounded-md",
                !isCurrentMonth && "text-muted-foreground/50",
                selectedState && "bg-primary text-primary-foreground",
                inRange && "bg-primary/20",
                disabled && "text-muted-foreground/30 cursor-not-allowed opacity-50",
                !disabled && "cursor-pointer hover:bg-accent"
              )}
              onClick={() => !disabled && handleDayClick(day)}
              onKeyDown={(e) => !disabled && handleKeyDown(e, day)}
              tabIndex={!disabled && initialFocus && isSameDay(day, today) ? 0 : -1}
              aria-selected={selectedState}
              aria-disabled={disabled}
              aria-label={format(day, "EEEE, MMMM d, yyyy")}
            >
              {format(day, "d")}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}