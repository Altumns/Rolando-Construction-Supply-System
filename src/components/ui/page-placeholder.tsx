"use client";

import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Construction, Clock, CheckCircle } from "lucide-react";

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  status?: "planned" | "in-progress" | "done";
  features?: string[];
}

export function PagePlaceholder({
  title,
  description,
  icon,
  status = "planned",
  features = [],
}: PagePlaceholderProps) {
  const statusConfig = {
    planned: { icon: Clock, label: "Planned", color: "text-muted-foreground", bg: "bg-muted" },
    "in-progress": { icon: Construction, label: "In Progress", color: "text-warning", bg: "bg-warning/10" },
    done: { icon: CheckCircle, label: "Completed", color: "text-success", bg: "bg-success/10" },
  };

  const config = statusConfig[status];

  return (
    <div className="max-w-3xl mx-auto py-12">
      <div className="text-center mb-8">
        {icon && (
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
            {icon}
          </div>
        )}
        <h1 className="text-3xl font-bold mb-2">{title}</h1>
        <p className="text-muted-foreground text-lg">{description}</p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <SimulatedBadge label="Prototype" />
          <Badge variant="outline" className={cn("gap-1", config.bg, config.color)}>
            <config.icon className="w-3 h-3" />
            {config.label}
          </Badge>
        </div>
      </div>

      {features.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-medium">Planned Features:</h3>
          <ul className="space-y-2">
            {features.map((feature, index) => (
              <li key={index} className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}