"use client";

import { PagePlaceholder } from "@/components/ui/page-placeholder";
import { ClipboardCheck } from "lucide-react";

export default function AssistantInventoryCounting() {
  return (
    <PagePlaceholder
      title="Stock Counting"
      description="Participate in scheduled inventory counts"
      icon={<ClipboardCheck className="w-8 h-8" />}
      status="planned"
      features={[
        "View assigned count sessions",
        "Mobile-friendly counting interface",
        "Enter counted quantities",
        "Photo evidence for discrepancies",
        "Submit for review",
      ]}
    />
  );
}