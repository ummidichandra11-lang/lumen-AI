"use client";

import type { SourceItem } from "@/lib/types";
import { ExternalLink, Quote } from "lucide-react";
import { useState } from "react";
import { ReliabilityBadge } from "./ReliabilityBadge";

interface AnswerWithCitationsProps {
  answer: string;
  sources: SourceItem[];
  onJumpToSource: (sourceIndex: number) => void;
}

/** Interactive inline citation pill with a hover card showing title, URL, and quote. */
function CitationBadge({
  source,
  onJumpToSource,
}: {
  source: SourceItem;
  onJumpToSource: (sourceIndex: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const topQuote = source.quotes[0] ?? "";
  const previewQuote =
    topQuote.length > 260 ? `${topQuote.slice(0, 260)}...` : topQuote;

  return (
    <span
      className="relative inline-block align-baseline"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => onJumpToSource(source.index)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={`Jump to source ${source.index}: ${source.title}`}
        className={`mx-0.5 inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none transition focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
          source.reliability === "High"
            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
            : source.reliability === "Medium"
            ? "bg-indigo-100 text-indigo-800 hover:bg-indigo-200"
            : "bg-rose-100 text-rose-800 hover:bg-rose-200"
        }`}
      >
        [{source.index}]
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 block w-72 max-w-[85vw] -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs font-normal text-slate-700 shadow-xl sm:w-80"
        >
          <span className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-semibold text-indigo-700">
              Source [{source.index}]
            </span>
            <ReliabilityBadge
              level={source.reliability}
              reason={source.reliabilityReason}
            />
          </span>

          <span className="mb-1 block font-semibold leading-snug text-slate-900">
            {source.title}
          </span>

          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-2 flex items-center gap-1 truncate text-[11px] text-indigo-600 hover:underline"
          >
            <ExternalLink className="h-3 w-3 shrink-0" />
            <span className="truncate">{source.url}</span>
          </a>

          {previewQuote && (
            <span className="block rounded-lg bg-slate-50 p-2 text-[11px] italic leading-relaxed text-slate-600">
              <Quote className="mr-1 inline h-3 w-3 text-slate-400" />
              &ldquo;{previewQuote}&rdquo;
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/**
 * Safely renders inline formatting (citations [1], **bold**, `code`, *italic*)
 * WITHOUT dangerouslySetInnerHTML so untrusted text can never inject HTML/JS.
 */
function renderInlineTokens(
  text: string,
  sourceMap: Map<number, SourceItem>,
  onJumpToSource: (index: number) => void,
  keyPrefix: string
): React.ReactNode[] {
  const tokenRegex = /(\[\d+\]|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;

    const citationMatch = part.match(/^\[(\d+)\]$/);
    if (citationMatch) {
      const idx = Number(citationMatch[1]);
      const source = sourceMap.get(idx);
      if (source) {
        return (
          <CitationBadge
            key={key}
            source={source}
            onJumpToSource={onJumpToSource}
          />
        );
      }
      return <span key={key}>{part}</span>;
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {renderInlineTokens(
            part.slice(2, -2),
            sourceMap,
            onJumpToSource,
            key
          )}
        </strong>
      );
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={key}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic">
          {renderInlineTokens(
            part.slice(1, -1),
            sourceMap,
            onJumpToSource,
            key
          )}
        </em>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

/**
 * Simple safe Markdown renderer for headings, bullet lists, numbered lists,
 * and paragraphs with interactive [1], [2] citations.
 */
export function AnswerWithCitations({
  answer,
  sources,
  onJumpToSource,
}: AnswerWithCitationsProps) {
  const sourceMap = new Map<number, SourceItem>(
    sources.map((s) => [s.index, s])
  );

  const lines = answer.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedList = false;

  const flushList = (keyIdx: number) => {
    if (listItems.length === 0) return;
    const Tag = orderedList ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`list-${keyIdx}`}
        className={`my-3 space-y-1.5 pl-5 text-slate-700 ${
          orderedList ? "list-decimal" : "list-disc"
        }`}
      >
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineTokens(
              item,
              sourceMap,
              onJumpToSource,
              `li-${keyIdx}-${i}`
            )}
          </li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(idx);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && orderedList) flushList(idx);
      orderedList = false;
      listItems.push(bulletMatch[1]);
      return;
    }

    const numMatch = line.match(/^\d+\.\s+(.*)$/);
    if (numMatch) {
      if (listItems.length > 0 && !orderedList) flushList(idx);
      orderedList = true;
      listItems.push(numMatch[1]);
      return;
    }

    flushList(idx);

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInlineTokens(
        headingMatch[2],
        sourceMap,
        onJumpToSource,
        `h-${idx}`
      );
      if (level === 1) {
        blocks.push(
          <h3
            key={`h-${idx}`}
            className="mt-5 mb-2 text-lg font-semibold text-slate-900"
          >
            {content}
          </h3>
        );
      } else {
        blocks.push(
          <h4
            key={`h-${idx}`}
            className="mt-4 mb-1.5 text-base font-semibold text-slate-900"
          >
            {content}
          </h4>
        );
      }
      return;
    }

    const isDisagreeLine = /sources disagree/i.test(line);
    blocks.push(
      <p
        key={`p-${idx}`}
        className={`leading-7 ${
          isDisagreeLine
            ? "my-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-900"
            : "my-2.5 text-slate-700"
        }`}
      >
        {renderInlineTokens(line, sourceMap, onJumpToSource, `p-${idx}`)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className="text-[15px]">{blocks}</div>;
}
