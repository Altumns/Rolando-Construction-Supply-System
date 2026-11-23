"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = React.HTMLAttributes<HTMLElement>;

const Pagination = React.forwardRef<HTMLElement, PaginationProps>(
  ({ className, children, ...props }, ref) => (
    <nav
      ref={ref}
      aria-label="Pagination"
      className={cn("flex items-center gap-1", className)}
      {...props}
    >
      <ul className="flex items-center gap-1">{children}</ul>
    </nav>
  )
);
Pagination.displayName = "Pagination";

type PaginationContentProps = React.HTMLAttributes<HTMLUListElement>;

const PaginationContent = React.forwardRef<HTMLUListElement, PaginationContentProps>(
  ({ className, children, ...props }, ref) => (
    <ul ref={ref} className={cn("flex items-center gap-1", className)} {...props}>
      {children}
    </ul>
  )
);
PaginationContent.displayName = "PaginationContent";

type PaginationItemProps = React.HTMLAttributes<HTMLLIElement>;

const PaginationItem = React.forwardRef<HTMLLIElement, PaginationItemProps>(
  ({ className, children, ...props }, ref) => (
    <li ref={ref} className={cn("", className)} {...props}>
      {children}
    </li>
  )
);
PaginationItem.displayName = "PaginationItem";

interface PaginationLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  isActive?: boolean;
}

const PaginationLink = React.forwardRef<HTMLAnchorElement, PaginationLinkProps>(
  ({ className, isActive, children, ...props }, ref) => (
    <a
      ref={ref}
      className={cn(
        "flex h-9 w-9 items-center justify-center text-sm font-medium rounded-md transition-colors",
        isActive
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      aria-current={isActive ? "page" : undefined}
      {...props}
    >
      {children}
    </a>
  )
);
PaginationLink.displayName = "PaginationLink";

type PaginationPreviousProps = React.AnchorHTMLAttributes<HTMLAnchorElement>;

const PaginationPrevious = React.forwardRef<HTMLAnchorElement, PaginationPreviousProps>(
  ({ className, children, ...props }, ref) => (
    <a
      ref={ref}
      className={cn(
        "flex h-9 w-9 items-center justify-center text-sm font-medium rounded-md transition-colors text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      aria-label="Previous page"
      {...props}
    >
      {children ?? <ChevronLeft className="h-4 w-4" />}
    </a>
  )
);
PaginationPrevious.displayName = "PaginationPrevious";

type PaginationNextProps = React.AnchorHTMLAttributes<HTMLAnchorElement>;

const PaginationNext = React.forwardRef<HTMLAnchorElement, PaginationNextProps>(
  ({ className, children, ...props }, ref) => (
    <a
      ref={ref}
      className={cn(
        "flex h-9 w-9 items-center justify-center text-sm font-medium rounded-md transition-colors text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      aria-label="Next page"
      {...props}
    >
      {children ?? <ChevronRight className="h-4 w-4" />}
    </a>
  )
);
PaginationNext.displayName = "PaginationNext";

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
};