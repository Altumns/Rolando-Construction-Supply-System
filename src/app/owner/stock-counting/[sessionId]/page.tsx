"use client";

import { useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { CountEntryInterface } from "@/components/owner/stock-counting/CountEntryInterface";
import { DiscrepancyReviewDialog } from "@/components/owner/stock-counting/DiscrepancyReviewDialog";
import { useStockCountSessions, useInventoryStore } from "@/lib/store/useInventoryStore";

function StockCountingSessionContent() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;
  const sessions = useStockCountSessions();
  const getStockCountSession = useInventoryStore((state) => state.getStockCountSession);

  // Find session synchronously - if not found yet, will be null and trigger loading state
  const session = getStockCountSession(sessionId) || sessions.find((s) => s.id === sessionId);
  const [showDiscrepancyReview, setShowDiscrepancyReview] = useState(false);

  // Redirect if session not found (after sessions loaded)
  if (!session && sessions.length > 0) {
    router.push("/owner/stock-counting");
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    );
  }

  const handleComplete = () => {
    if (session.discrepancies > 0) {
      setShowDiscrepancyReview(true);
    } else {
      router.push("/owner/stock-counting");
    }
  };

  const handleBack = () => {
    router.push("/owner/stock-counting");
  };

  const handleApplyComplete = () => {
    setShowDiscrepancyReview(false);
    router.push("/owner/stock-counting");
  };

  return (
    <div className="space-y-6">
      <CountEntryInterface
        session={session}
        onComplete={handleComplete}
        onBack={handleBack}
      />

      <DiscrepancyReviewDialog
        open={showDiscrepancyReview}
        onOpenChange={setShowDiscrepancyReview}
        sessionId={session.id}
        sessionName={session.name}
        onApply={handleApplyComplete}
        onCancel={handleBack}
      />
    </div>
  );
}

export default function StockCountingSessionPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-1/3" />
        </div>
      </div>
    }>
      <StockCountingSessionContent />
    </Suspense>
  );
}