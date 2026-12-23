"use client";

import type { HistoryEntry } from "@/lib/types";
import { Clock, FileText, Globe, Layers, X } from "lucide-react";

interface HistorySidebarProps {
  entries: HistoryEntry[];
  activeId: string | null;
  storageType: "supabase" | "local" | null;
  isLoading: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelect: (entry: HistoryEntry) => void;
}

function ModeIcon({ mode }: { mode: HistoryEntry["mode"] }) {
  if (mode === "academic") return <FileText className="h-3 w-3" />;
  if (mode === "web") return <Globe className="h-3 w-3" />;
  return <Layers className="h-3 w-3" />;
}

function formatTimeAgo(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function SidebarContent({
  entries,
  activeId,
  storageType,
  isLoading,
  onSelect,
  onCloseMobile,
}: Omit<HistorySidebarProps, "isOpenMobile">) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">History</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {entries.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close history"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {isLoading ? (
          <p className="px-2 py-4 text-xs text-slate-500">Loading history...</p>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center">
            <p className="text-xs font-medium text-slate-600">
              No saved sessions yet
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Your research questions will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {entries.map((entry) => {
              const isActive = entry.id === activeId;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(entry);
                      onCloseMobile();
                    }}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      isActive
                        ? "border-indigo-200 bg-indigo-50/80"
                        : "border-transparent bg-transparent hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <p className="line-clamp-2 text-xs font-medium leading-snug text-slate-800">
                      {entry.question}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 capitalize">
                        <ModeIcon mode={entry.mode} />
                        {entry.mode}
                      </span>
                      <span>{formatTimeAgo(entry.createdAt)}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {storageType && (
        <div className="border-t border-slate-200 px-4 py-2.5 text-[11px] text-slate-400">
          Saved via{" "}
          <span className="font-medium text-slate-500">
            {storageType === "supabase" ? "Supabase" : "local JSON"}
          </span>
        </div>
      )}
    </div>
  );
}

/** Responsive history sidebar: docked on desktop, slide-over drawer on mobile. */
export function HistorySidebar(props: HistorySidebarProps) {
  return (
    <>
      {/* Desktop docked sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent {...props} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {props.isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={props.onCloseMobile}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] bg-white shadow-2xl">
            <SidebarContent {...props} />
          </aside>
        </div>
      )}
    </>
  );
}
