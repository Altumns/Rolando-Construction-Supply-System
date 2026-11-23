"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface ConfirmationDialogProps {
  /** The title of the confirmation dialog */
  title: string;
  /** The description/message explaining what will happen */
  description: string;
  /** The text for the confirm button */
  confirmText?: string;
  /** The text for the cancel button */
  cancelText?: string;
  /** Whether the action is destructive (uses red styling) */
  destructive?: boolean;
  /** Callback when user confirms */
  onConfirm: () => void | Promise<void>;
  /** Callback when user cancels (optional) */
  onCancel?: () => void;
  /** Children to render as the trigger (typically a button) */
  children: React.ReactNode;
  /** Additional className for the trigger */
  triggerClassName?: string;
  /** Whether to show the dialog as open initially (for programmatic control) */
  open?: boolean;
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Optional icon to show in the header */
  icon?: React.ReactNode;
}

/**
 * ConfirmationDialog - A wrapper around AlertDialog for consistent destructive action confirmations
 *
 * Usage:
 * ```tsx
 * <ConfirmationDialog
 *   title="Delete Product"
 *   description="Are you sure you want to delete this product? This action cannot be undone."
 *   confirmText="Delete"
 *   destructive
 *   onConfirm={handleDelete}
 * >
 *   <Button variant="destructive">Delete</Button>
 * </ConfirmationDialog>
 * ```
 */
export function ConfirmationDialog({
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
  children,
  triggerClassName,
  open,
  onOpenChange,
  icon,
}: ConfirmationDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isPending, setIsPending] = React.useState(false);

  // Handle controlled/uncontrolled modes
  const isControlled = open !== undefined;
  const currentOpen = isControlled ? open : isOpen;
  const setCurrentOpen = isControlled ? onOpenChange : setIsOpen;

  const handleConfirm = async () => {
    setIsPending(true);
    try {
      await onConfirm();
    } finally {
      setIsPending(false);
      setCurrentOpen?.(false);
    }
  };

  const handleCancel = () => {
    onCancel?.();
    setCurrentOpen?.(false);
  };

  // If controlled, render the AlertDialog directly without AlertDialogTrigger
  if (isControlled) {
    return (
      <>
        {children}
        <AlertDialog open={currentOpen} onOpenChange={onOpenChange}>
          <AlertDialogContent>
            <AlertDialogHeader>
              {icon && (
                <div className="mx-auto mb-2 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                  {icon}
                </div>
              )}
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleCancel}>{cancelText}</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirm}
                disabled={isPending}
                className={cn(
                  destructive && "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                  isPending && "opacity-50 cursor-wait"
                )}
              >
                {isPending ? "Processing..." : confirmText}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  // Uncontrolled mode - wrap with AlertDialogTrigger
  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        {React.isValidElement(children)
          ? React.cloneElement(children as React.ReactElement<{ className?: string }>, {
              className: cn(triggerClassName, (children as React.ReactElement<{ className?: string }>).props.className),
            })
          : children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          {icon && (
            <div className="mx-auto mb-2 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
              {icon}
            </div>
          )}
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancel}>{cancelText}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isPending}
            className={cn(
              destructive && "bg-destructive text-destructive-foreground hover:bg-destructive/90",
              isPending && "opacity-50 cursor-wait"
            )}
          >
            {isPending ? "Processing..." : confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * Hook for programmatic confirmation dialogs (useful for complex flows)
 * Returns a function to show the dialog and handle the result
 */
export function useConfirmationDialog() {
  const [dialogState, setDialogState] = React.useState<{
    open: boolean;
    title: string;
    description: string;
    confirmText: string;
    cancelText: string;
    destructive: boolean;
    icon?: React.ReactNode;
    onConfirm: () => void | Promise<void>;
    onCancel?: () => void;
  } | null>(null);

  const confirm = React.useCallback(
    (options: {
      title: string;
      description: string;
      confirmText?: string;
      cancelText?: string;
      destructive?: boolean;
      icon?: React.ReactNode;
      onConfirm: () => void | Promise<void>;
      onCancel?: () => void;
    }) => {
      setDialogState({
        open: true,
        confirmText: "Confirm",
        cancelText: "Cancel",
        destructive: false,
        ...options,
      });
    },
    []
  );

  const handleConfirm = React.useCallback(async () => {
    if (!dialogState) return;
    const { onConfirm, onCancel: _onCancel } = dialogState;
    setDialogState((prev) => prev ? { ...prev, open: false } : null);
    try {
      await onConfirm();
    } catch {
      // Error handled by caller
    }
  }, [dialogState]);

  const handleCancel = React.useCallback(() => {
    if (!dialogState) return;
    const { onCancel: _onCancel } = dialogState;
    setDialogState(null);
    _onCancel?.();
  }, [dialogState]);

  if (!dialogState) return { confirm, ConfirmationDialog: null };

  const { open, title, description, confirmText, cancelText, destructive, icon, onConfirm: _onConfirm, onCancel: _onCancel } = dialogState;

  return {
    confirm,
    ConfirmationDialog: (
      <AlertDialog open={open} onOpenChange={handleCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            {icon && (
              <div className="mx-auto mb-2 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                {icon}
              </div>
            )}
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel}>{cancelText}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className={cn(
                destructive && "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              )}
            >
              {confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  };
}