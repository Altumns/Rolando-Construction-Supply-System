"use client";

import * as React from "react";
import { Plus, DollarSign, X, ChevronDown, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { formatDateTime } from "@/lib/utils";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

interface CashRegisterTableProps {
  className?: string;
  onOpenRegister?: (registerId: string) => void;
  onCloseRegister?: (registerId: string) => void;
  onAddCash?: (registerId: string) => void;
  onWithdrawCash?: (registerId: string) => void;
  onViewHistory?: (registerId: string) => void;
  onEdit?: (registerId: string) => void;
  onDelete?: (registerId: string) => void;
}

export function CashRegisterTable({
  className,
  onOpenRegister,
  onCloseRegister,
  onAddCash,
  onWithdrawCash,
  onViewHistory,
  onEdit,
  onDelete,
}: CashRegisterTableProps) {
  const { registers } = useCashRegisterStore();

  const sortedRegisters = [...registers].sort((a, b) => {
    // Open registers first, then by creation date
    const aOpen = a.openedAt && !a.closedAt;
    const bOpen = b.openedAt && !b.closedAt;
    if (aOpen && !bOpen) return -1;
    if (!aOpen && bOpen) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  if (sortedRegisters.length === 0) {
    return (
      <div className={cn("text-center py-12", className)}>
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
          <DollarSign className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-1">No Registers</h3>
        <p className="text-sm text-muted-foreground mb-4">Create a cash register to get started</p>
        <Button onClick={() => onEdit?.("new")} className="w-fit">
          <Plus className="h-4 w-4 mr-2" />
          Create Register
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <Table>
        <TableCaption className="text-sm font-medium text-muted-foreground">
          {registers.length} register{registers.length !== 1 ? "s" : ""}
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Register</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Opening Cash</TableHead>
            <TableHead className="text-right">Current Cash</TableHead>
            <TableHead className="text-right">Expected</TableHead>
            <TableHead className="text-right">Discrepancy</TableHead>
            <TableHead>Opened</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedRegisters.map((register) => {
            const isOpen = register.openedAt && !register.closedAt;
            const discrepancy = register.discrepancy ?? (register.currentCash - register.expectedCash);
            const hasDiscrepancy = register.closedAt && discrepancy !== 0;

            return (
              <TableRow key={register.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{register.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{register.registerNumber}</p>
                    {register.location && <p className="text-xs text-muted-foreground">{register.location}</p>}
                  </div>
                </TableCell>
                <TableCell>
                  {isOpen ? (
                    <Badge variant="success" className="gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                      Open
                    </Badge>
                  ) : register.closedAt ? (
                    <Badge variant="secondary">Closed</Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  <CurrencyDisplay amount={register.openingCash} showSymbol={true} smartDecimals={true} />
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  <CurrencyDisplay amount={register.currentCash} showSymbol={true} smartDecimals={true} />
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  <CurrencyDisplay amount={register.expectedCash} showSymbol={true} smartDecimals={true} />
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  <span className={cn(
                    "font-medium",
                    hasDiscrepancy ? (discrepancy > 0 ? "text-green-600" : "text-destructive") : "text-muted-foreground"
                  )}>
                    {discrepancy !== 0 ? (
                      <>
                        {discrepancy > 0 ? "+" : ""}
                        <CurrencyDisplay amount={discrepancy} showSymbol={true} smartDecimals={true} />
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                </TableCell>
                <TableCell className="text-sm">
                  {register.openedAt ? formatDateTime(register.openedAt) : "—"}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {isOpen ? (
                        <>
                          <DropdownMenuItem onClick={() => onCloseRegister?.(register.id)}>
                            <X className="h-4 w-4 mr-2" />
                            Close Register
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => onAddCash?.(register.id)}>
                            <Plus className="h-4 w-4 mr-2 text-green-600" />
                            Add Cash
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onWithdrawCash?.(register.id)}>
                            <DollarSign className="h-4 w-4 mr-2 text-amber-600" />
                            Withdraw Cash
                          </DropdownMenuItem>
                        </>
                      ) : !register.openedAt ? (
                        <>
                          <DropdownMenuItem onClick={() => onOpenRegister?.(register.id)}>
                            <DollarSign className="h-4 w-4 mr-2" />
                            Open Register
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <>
                          <DropdownMenuItem onClick={() => onViewHistory?.(register.id)}>
                            <ChevronDown className="h-4 w-4 mr-2" />
                            View History
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onViewHistory?.(register.id)}>
                        <ChevronDown className="h-4 w-4 mr-2" />
                        View Full History
                      </DropdownMenuItem>
                      {onEdit && (
                        <DropdownMenuItem onClick={() => onEdit?.(register.id)}>
                          <MoreHorizontal className="h-4 w-4 mr-2" />
                          Edit Register
                        </DropdownMenuItem>
                      )}
                      {onDelete && (
                        <DropdownMenuItem onClick={() => onDelete?.(register.id)} className="text-destructive focus:text-destructive">
                          <X className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <SimulatedBadge feature="Cash Register Management" inline={true} size="sm" className="mx-auto" />
    </div>
  );
}

export default CashRegisterTable;