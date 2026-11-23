"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SimulatedBadgeProps {
  /** The simulated feature being labeled */
  feature?: string;
  /** Alias for feature (used by some components) */
  label?: string;
  /** Additional context about what's simulated */
  description?: string;
  /** Size variant */
  size?: "sm" | "default" | "lg";
  /** Show as inline (with text) or as a standalone badge */
  inline?: boolean;
  /** Custom className */
  className?: string;
}

/**
 * SimulatedBadge - Required on ALL simulated features
 * Clearly distinguishes prototype functionality from production capabilities
 */
export function SimulatedBadge({
  feature,
  label,
  description,
  size = "default",
  inline = true,
  className,
}: SimulatedBadgeProps) {
  const displayFeature = feature || label;
  const badgeText = displayFeature ? `Simulated: ${displayFeature}` : "Simulated Feature";
  const fullDescription = description
    ? `This is a prototype simulation. ${description}`
    : "This is a prototype simulation. Not connected to real backend services.";

  if (inline) {
    return (
      <Badge
        variant="warning"
        size={size}
        className={cn("gap-1", className)}
        title={fullDescription}
      >
        <Info className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
        <span>{badgeText}</span>
      </Badge>
    );
  }

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <Badge variant="warning" size={size} title={fullDescription}>
        <AlertTriangle className="h-3 w-3 mr-1 flex-shrink-0" aria-hidden="true" />
        <span>Simulated</span>
      </Badge>
      {feature && <span className="text-xs text-muted-foreground">{feature}</span>}
    </div>
  );
}

/**
 * SimulatedBanner - For page-level simulated feature disclosure
 */
export function SimulatedBanner({
  features,
  className,
}: {
  features: string[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm animate-in slide-in-from-bottom-4 fade-in-0",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-lg">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-yellow-800">Prototype Mode</p>
            <p className="text-xs text-yellow-700 mt-1">
              The following features are simulated:
            </p>
            <ul className="text-xs text-yellow-700 mt-1.5 space-y-0.5 list-disc list-inside">
              {features.map((feature, i) => (
                <li key={i}>{feature}</li>
              ))}
            </ul>
            <p className="text-xs text-yellow-600 mt-2 italic">
              Not connected to real backend services.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * SimulatedToast - Toast notification for simulated actions
 */
export function SimulatedToast({
  action,
  className,
}: {
  action: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "fixed bottom-4 left-4 z-50 bg-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-lg animate-in slide-in-from-bottom-4 fade-in-0",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2">
        <Info className="h-5 w-5 text-yellow-600 flex-shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-yellow-800">Simulated Action</p>
          <p className="text-xs text-yellow-700">
            {action} - This is a prototype simulation.
          </p>
        </div>
      </div>
    </div>
  );
}