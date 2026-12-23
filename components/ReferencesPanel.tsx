"use client";

import { formatAllReferences, formatCitation } from "@/lib/citations";
import type { CitationFormat, SourceItem } from "@/lib/types";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Quote,
} from "lucide-react";
import { useState } from "react";
import { ReliabilityBadge } from "./ReliabilityBadge";

interface ReferencesPanelProps {
  sources: SourceItem[];
  format: CitationFormat;
  onFormatChange: (format: CitationFormat) => void;
  highlightedIndex: number | null;
}

/** References list with APA / IEEE / BibTeX switcher and Copy All button. */
export function ReferencesPanel({
  sources,
  format,
  onFormatChange,
  highlightedIndex,
}: ReferencesPanelProps) {
  const [copied, setCopied] = useState(false);

  if (sources.length === 0) return null;

  const handleCopyAll = async () => {
    const text = formatAllReferences(sources, format);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may fail in insecure contexts; silently ignore.
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            References
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {sources.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="citation-format-select">
            Citation format
          </label>
          <select
            id="citation-format-select"
            value={format}
            onChange={(e) => onFormatChange(e.target.value as CitationFormat)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="APA">Format: APA</option>
            <option value="IEEE">Format: IEEE</option>
            <option value="BibTeX">Format: BibTeX</option>
          </select>

          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy all references
              </>
            )}
          </button>
        </div>
      </div>

      <ol className="space-y-3">
        {sources.map((source) => {
          const formatted = formatCitation(source, format);
          const isHighlighted = highlightedIndex === source.index;

          return (
            <li
              key={source.index}
              id={`source-${source.index}`}
              className={`rounded-xl border border-slate-200 bg-white p-4 transition ${
                isHighlighted ? "source-highlight" : ""
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-indigo-50 px-1.5 text-xs font-bold text-indigo-700">
                    [{source.index}]
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {source.sourceType === "paper" ? (
                      <>
                        <FileText className="h-3 w-3" />
                        Paper
                        {source.paper?.sourceApi
                          ? ` · ${source.paper.sourceApi.replace("_", " ")}`
                          : ""}
                      </>
                    ) : (
                      <>
                        <Globe className="h-3 w-3" />
                        Web
                      </>
                    )}
                  </span>
                  <ReliabilityBadge
                    level={source.reliability}
                    reason={source.reliabilityReason}
                    labelPrefix="Reliability"
                  />
                </div>

                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                >
                  Open source
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {format === "BibTeX" ? (
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100">
                  {formatted}
                </pre>
              ) : (
                <p className="break-words text-sm leading-relaxed text-slate-700">
                  {formatted}
                </p>
              )}

              <p className="mt-1 text-[11px] text-slate-500">
                {source.reliabilityReason}
              </p>

              {source.quotes.length > 0 && (
                <details className="mt-2.5 group">
                  <summary className="cursor-pointer list-none text-xs font-medium text-slate-500 hover:text-indigo-600">
                    <span className="inline-flex items-center gap-1">
                      <Quote className="h-3 w-3" />
                      Show supporting quote{source.quotes.length > 1 ? "s" : ""}{" "}
                      ({source.quotes.length})
                    </span>
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    {source.quotes.map((q, idx) => (
                      <blockquote
                        key={idx}
                        className="rounded-lg border-l-2 border-indigo-200 bg-slate-50 px-3 py-2 text-xs italic leading-relaxed text-slate-600"
                      >
                        &ldquo;{q}&rdquo;
                      </blockquote>
                    ))}
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
