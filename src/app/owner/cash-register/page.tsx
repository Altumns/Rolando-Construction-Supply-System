"use client";

import * as React from "react";
import { useState } from "react";
import { Plus, DollarSign, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { CurrencyDisplay } from "@/components/shared/currency-display";
import { useCashRegisterStore } from "@/lib/store/useCashRegisterStore";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { CashRegisterDialog } from "@/components/owner/cash-register/CashRegisterDialog";
import { CashTransactionDialog } from "@/components/owner/cash-register/CashTransactionDialog";
import { CashRegisterTable } from "@/components/owner/cash-register/CashRegisterTable";
import { CashTransactionTable } from "@/components/owner/cash-register/CashTransactionTable";
import { SimulatedBadge } from "@/components/ui/simulated-badge";

export default function CashRegisterPage() {
  const { currentUser } = useAuthStore();
  const { registers, openRegister, closeRegister, addCash, withdrawCash } = useCashRegisterStore();

  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [showTransactionDialog, setShowTransactionDialog] = useState<{ type: "addition" | "withdrawal"; registerId: string } | null>(null);
  const [_selectedRegisterId, _setSelectedRegisterId] = useState<string | null>(null);

  const handleOpenRegister = React.useCallback((registerId: string) => {
    if (registerId === "new") {
      setShowRegisterDialog(true);
    } else {
      openRegister(registerId, 0, currentUser?.id || "", currentUser?.name || "");
    }
  }, [openRegister, currentUser]);

  const handleCloseRegister = React.useCallback((registerId: string) => {
    closeRegister(registerId, 0, currentUser?.id || "", currentUser?.name || "");
  }, [closeRegister, currentUser]);

  const handleAddCash = React.useCallback((registerId: string) => {
    setShowTransactionDialog({ type: "addition", registerId });
  }, []);

  const handleWithdrawCash = React.useCallback((registerId: string) => {
    setShowTransactionDialog({ type: "withdrawal", registerId });
  }, []);

  const handleViewHistory = React.useCallback((registerId: string) => {
    _setSelectedRegisterId(registerId);
  }, []);

  const handleTransactionComplete = React.useCallback((data: { amount: number; description: string; referenceId?: string; referenceType?: "pos-order" | "expense" | "manual" }) => {
    if (!showTransactionDialog) return;

    if (showTransactionDialog.type === "addition") {
      addCash(showTransactionDialog.registerId, data.amount, data.description, currentUser?.id || "", currentUser?.name || "", data.referenceId, data.referenceType);
    } else {
      withdrawCash(showTransactionDialog.registerId, data.amount, data.description, currentUser?.id || "", currentUser?.name || "", data.referenceId, data.referenceType);
    }
    setShowTransactionDialog(null);
  }, [showTransactionDialog, addCash, withdrawCash, currentUser]);

  const handleRegisterCreated = React.useCallback(() => {
    setShowRegisterDialog(false);
  }, []);

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-center">
          <h2 className="text-xl font-semibold">No User Logged In</h2>
          <p className="text-muted-foreground mt-2">Please select a role to access Cash Register</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Cash Register</h1>
            <p className="text-muted-foreground">Manage cash registers, openings, closings, and transactions</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => {}} className="hidden sm:flex">
              <ChevronDown className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={() => handleOpenRegister("new")}>
              <Plus className="w-4 h-4 mr-2" />
              New Register
            </Button>
          </div>
        </div>

        {/* Register Overview Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Registers</p>
                <p className="text-2xl font-bold">{registers.length}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-primary" />
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Open Registers</p>
                <p className="text-2xl font-bold">{registers.filter((r) => r.openedAt && !r.closedAt).length}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <ChevronUp className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Opening Cash</p>
                <CurrencyDisplay
                  amount={registers.reduce((sum, r) => sum + r.openingCash, 0)}
                  showSymbol={true}
                  smartDecimals={true}
                  className="text-2xl font-bold"
                />
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Cash on Hand</p>
                <CurrencyDisplay
                  amount={registers.filter((r) => r.openedAt && !r.closedAt).reduce((sum, r) => sum + r.currentCash, 0)}
                  showSymbol={true}
                  smartDecimals={true}
                  className="text-2xl font-bold"
                />
              </div>
              <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs for Registers and Transactions */}
        <Tabs defaultValue="registers" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="registers">Registers</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
          </TabsList>

          <TabsContent value="registers" className="mt-4">
            <CashRegisterTable
              onOpenRegister={handleOpenRegister}
              onCloseRegister={handleCloseRegister}
              onAddCash={handleAddCash}
              onWithdrawCash={handleWithdrawCash}
              onViewHistory={handleViewHistory}
            />
          </TabsContent>

          <TabsContent value="transactions" className="mt-4">
            <div className="space-y-4">
              {registers.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No registers available. Create a register to view transactions.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {registers.map((register) => (
                    <div key={register.id} className="bg-card border border-border rounded-lg overflow-hidden">
                      <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <DollarSign className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{register.name}</h3>
                            <p className="text-sm text-muted-foreground">{register.registerNumber}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge variant={register.openedAt && !register.closedAt ? "success" : "secondary"}>
                            {register.openedAt && !register.closedAt ? "Open" : "Closed"}
                          </Badge>
                          <CurrencyDisplay
                            amount={register.currentCash}
                            showSymbol={true}
                            smartDecimals={true}
                            className="text-lg font-bold tabular-nums"
                          />
                        </div>
                      </div>
                      <CashTransactionTable
                        registerId={register.id}
                        className="p-4"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Modals */}
        <CashRegisterDialog
          open={showRegisterDialog}
          onOpenChange={setShowRegisterDialog}
          onSubmit={handleRegisterCreated}
        />

        <CashTransactionDialog
          open={!!showTransactionDialog}
          onOpenChange={() => setShowTransactionDialog(null)}
          type={showTransactionDialog?.type}
          onSubmit={handleTransactionComplete}
        />

        <SimulatedBadge feature="Cash Register Management" inline={true} size="sm" className="mx-auto mt-4" />
      </div>
  );
}