"use client";

import { cn } from "@/lib/utils";

export function SkipLink({
  targets = ["main", "navigation", "content"],
  className
}: {
  targets?: string[];
  className?: string;
}) {
  return (
    <ul className={cn("sr-only focus-within:not-sr-only fixed top-0 left-0 z-[100] flex flex-col", className)}>
      {targets.map((target, _index) => (
        <li key={target}>
          <a
            href={`#${target}`}
            className={cn(
              "bg-primary text-primary-foreground px-4 py-2 text-sm font-medium",
              "focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100]",
              "focus:shadow-lg focus:ring-2 focus:ring-ring focus:ring-offset-2"
            )}
          >
            Skip to {target.charAt(0).toUpperCase() + target.slice(1)}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function MainContent({ children, id = "main" }: { children: React.ReactNode; id?: string }) {
  return (
    <main id={id} tabIndex={-1} className="focus:outline-none px-4 md:px-5 lg:px-6 pt-4">
      {children}
    </main>
  );
}

export function NavigationLandmark({ children, id = "navigation", ariaLabel }: { children: React.ReactNode; id?: string; ariaLabel?: string }) {
  return (
    <nav id={id} aria-label={ariaLabel} className="focus:outline-none">
      {children}
    </nav>
  );
}