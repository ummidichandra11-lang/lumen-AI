"use client";

import type { AgentEvent } from "@/lib/types";
import {
  AlertTriangle,
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  Loader2,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";

interface AgentStepsPanelProps {
  steps: AgentEvent[];
  isRunning: boolean;
}

function StepIcon({ type }: { type: AgentEvent["type"] }) {
  switch (type) {
    case "planning":
      return <Compass className="h-4 w-4 text-indigo-600" />;
    case "searching":
      return <Search className="h-4 w-4 text-sky-600" />;
    case "reading":
      return <BookOpen className="h-4 w-4 text-violet-600" />;
    case "evidence_saved":
      return <BookmarkCheck className="h-4 w-4 text-emerald-600" />;
    case "verifying":
      return <ShieldCheck className="h-4 w-4 text-amber-600" />;
    case "final_answer":
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    case "error":
      return <XCircle className="h-4 w-4 text-rose-600" />;
  }
}

const STEP_LABELS: Record<AgentEvent["type"], string> = {
  planning: "Planning",
  searching: "Searching",
  reading: "Reading",
  evidence_saved: "Evidence Saved",
  verifying: "Verifying",
  final_answer: "Done",
  warning: "Warning",
  error: "Error",
};

/** Live timeline of steps streamed from POST /api/research via SSE. */
export function AgentStepsPanel({ steps, isRunning }: AgentStepsPanelProps) {
  if (steps.length === 0 && !isRunning) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900">
            Agent Steps
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {steps.length}
          </span>
        </div>
        {isRunning && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Running live...
          </span>
        )}
      </div>

      <ol className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {steps.map((step, index) => (
          <li
            key={`${step.timestamp}-${index}`}
            className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm ${
              step.type === "error"
                ? "border-rose-200 bg-rose-50/70"
                : step.type === "warning"
                ? "border-amber-200 bg-amber-50/60"
                : step.type === "final_answer"
                ? "border-emerald-200 bg-emerald-50/60"
                : "border-slate-100 bg-slate-50/80"
            }`}
          >
            <span className="mt-0.5 shrink-0">
              <StepIcon type={step.type} />
            </span>
            <div className="min-w-0 flex-1">
              <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {STEP_LABELS[step.type]}
              </span>
              <span className="break-words text-slate-700">{step.message}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
