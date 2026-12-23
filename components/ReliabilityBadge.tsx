"use client";

import type { ReliabilityLevel } from "@/lib/types";
import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";

interface ReliabilityBadgeProps {
  level: ReliabilityLevel;
  reason?: string;
  labelPrefix?: string;
}

const STYLES: Record<ReliabilityLevel, string> = {
  High: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  Low: "bg-rose-50 text-rose-700 border-rose-200",
};

/** Compact badge used for both source reliability and claim confidence. */
export function ReliabilityBadge({
  level,
  reason,
  labelPrefix,
}: ReliabilityBadgeProps) {
  const Icon =
    level === "High"
      ? ShieldCheck
      : level === "Medium"
      ? ShieldQuestion
      : ShieldAlert;

  return (
    <span
      title={reason}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${STYLES[level]}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {labelPrefix ? `${labelPrefix}: ` : ""}
      {level}
    </span>
  );
}
