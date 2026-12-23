"use client";

import { formatAllReferences } from "@/lib/citations";
import { findSavedDemoResult, SAVED_DEMO_RESULTS } from "@/lib/demo-results";
import type {
  AgentEvent,
  CitationFormat,
  HistoryEntry,
  ResearchMode,
  ResearchResult,
} from "@/lib/types";
import {
  AlertTriangle,
  Archive,
  Clock,
  Download,
  FileText,
  Globe,
  Layers,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AgentStepsPanel } from "./AgentStepsPanel";
import { AnswerWithCitations } from "./AnswerWithCitations";
import { HistorySidebar } from "./HistorySidebar";
import { ReferencesPanel } from "./ReferencesPanel";
import { ReliabilityBadge } from "./ReliabilityBadge";

const MAX_QUESTION_LENGTH = 500;

const EXAMPLE_QUESTIONS: Array<{
  question: string;
  mode: ResearchMode;
  badge: string;
}> = [
  {
    question: "What is retrieval-augmented generation?",
    mode: "academic",
    badge: "Academic",
  },
  {
    question: "Is Python or JavaScript better for beginners?",
    mode: "web",
    badge: "Web",
  },
  {
    question: "Is intermittent fasting effective?",
    mode: "both",
    badge: "Both",
  },
];

const MODE_OPTIONS: Array<{
  value: ResearchMode;
  label: string;
  icon: typeof Globe;
}> = [
  { value: "web", label: "Web", icon: Globe },
  { value: "academic", label: "Academic papers", icon: FileText },
  { value: "both", label: "Both", icon: Layers },
];

/** Shape used to render either a live ResearchResult or a reopened HistoryEntry. */
type ActiveSession = Omit<ResearchResult, "draftAnswer" | "evidence">;

/** Build a clean downloadable Markdown report containing answer + references. */
function buildMarkdownReport(
  session: ActiveSession,
  format: CitationFormat
): string {
  const lines: string[] = [
    `# Research Report: ${session.question}`,
    "",
    `- **Date:** ${new Date(session.createdAt).toLocaleString()}`,
    `- **Mode:** ${session.mode}`,
    `- **Model:** ${session.model}`,
    `- **Sources:** ${session.sources.length}`,
    "",
    "## Verified Answer",
    "",
    session.answer,
    "",
  ];

  if (session.disagreements.length > 0) {
    lines.push("## Sources Disagree", "");
    for (const d of session.disagreements) {
      const refs = d.sourceIndices.map((i) => `[${i}]`).join("");
      lines.push(`- **${d.topic}:** ${d.details} ${refs}`);
    }
    lines.push("");
  }

  if (session.claims.length > 0) {
    lines.push("## Claim Confidence Summary", "");
    for (const c of session.claims) {
      const refs = c.sourceIndices.map((i) => `[${i}]`).join("");
      lines.push(`- **[${c.confidence}]** ${c.text} ${refs} — *${c.reason}*`);
      if (c.conflictNote) {
        lines.push(`  - *Sources disagree:* ${c.conflictNote}`);
      }
    }
    lines.push("");
  }

  lines.push(`## References (${format})`, "");
  if (format === "BibTeX") {
    lines.push("```bibtex");
    lines.push(formatAllReferences(session.sources, "BibTeX"));
    lines.push("```");
  } else {
    lines.push(formatAllReferences(session.sources, format));
  }
  lines.push("");

  return lines.join("\n");
}

export function ResearchApp() {
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<ResearchMode>("both");
  const [citationFormat, setCitationFormat] = useState<CitationFormat>("APA");

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [steps, setSteps] = useState<AgentEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [highlightedSource, setHighlightedSource] = useState<number | null>(
    null
  );

  // History sidebar state
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [storageType, setStorageType] = useState<"supabase" | "local" | null>(
    null
  );
  const [historyLoading, setHistoryLoading] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/history", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        storage: "supabase" | "local";
        entries: HistoryEntry[];
      };
      setStorageType(data.storage);
      setHistory(data.entries ?? []);
    } catch {
      // Non-fatal: history sidebar stays empty if fetch fails.
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  // Show a live elapsed timer during research so users know it's actively working.
  useEffect(() => {
    if (!isRunning) return;
    setElapsedSeconds(0);
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  /** Jump smoothly to a source card in References and flash-highlight it. */
  const handleJumpToSource = (sourceIndex: number) => {
    const el = document.getElementById(`source-${sourceIndex}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setHighlightedSource(null);
    // Retrigger animation on next frame even if clicking the same citation twice.
    requestAnimationFrame(() => {
      setHighlightedSource(sourceIndex);
      setTimeout(() => setHighlightedSource(null), 1900);
    });
  };

  /** Submit question and consume Server-Sent Events from POST /api/research. */
  const startResearch = async (
    overrideQuestion?: string,
    overrideMode?: ResearchMode
  ) => {
    const targetQuestion = (overrideQuestion ?? question).trim();
    const targetMode = overrideMode ?? mode;

    if (!targetQuestion) {
      setError("Please enter a research question first.");
      return;
    }
    if (targetQuestion.length > MAX_QUESTION_LENGTH) {
      setError(
        `Question is too long (maximum ${MAX_QUESTION_LENGTH} characters).`
      );
      return;
    }

    if (overrideQuestion) {
      setQuestion(overrideQuestion);
    }
    if (overrideMode) {
      setMode(overrideMode);
    }

    setError(null);
    setSavedNotice(null);
    setSteps([]);
    setActiveSession(null);
    setIsRunning(true);

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: targetQuestion, mode: targetMode }),
      });

      if (!response.ok || !response.body) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errPayload?.error || `Request failed with status ${response.status}.`
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let receivedResult = false;
      let streamError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE events are separated by a blank line (\n\n).
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          let eventName = "message";
          let dataLine = "";

          for (const line of chunk.split("\n")) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLine += line.slice(5).trim();
            }
          }

          if (!dataLine) continue;

          try {
            const payload = JSON.parse(dataLine);

            if (eventName === "step") {
              setSteps((prev) => [...prev, payload as AgentEvent]);
            } else if (eventName === "result") {
              receivedResult = true;
              setActiveSession(payload as ResearchResult);
            } else if (eventName === "error") {
              streamError =
                (payload as { message?: string }).message ||
                "Research failed unexpectedly.";
            }
          } catch {
            // Skip malformed SSE chunk safely.
          }
        }
      }

      if (!receivedResult && streamError) {
        throw new Error(streamError);
      }

      // Refresh history sidebar so the new session shows up immediately.
      void loadHistory();
    } catch (err) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : "Something went wrong while running the research agent.";

      // Offline / bad-Wi-Fi backup: honestly show the matching saved demo result if available.
      const backup = findSavedDemoResult(targetQuestion);
      if (backup) {
        setActiveSession(backup);
        setSavedNotice(
          `Live request failed (${errorMsg}). Showing a saved result from an earlier verified run.`
        );
        setError(null);
      } else {
        setError(errorMsg);
      }
    } finally {
      setIsRunning(false);
    }
  };

  /** Immediately show a real, previously verified demo result (for offline backup). */
  const handleShowSavedDemo = (entry: HistoryEntry) => {
    setError(null);
    setSteps([]);
    setQuestion(entry.question);
    setMode(entry.mode);
    setActiveSession(entry);
    setSavedNotice(
      "Showing a saved result from an earlier verified live run (offline demo backup)."
    );
  };

  /** Open a saved session from the History sidebar. */
  const handleSelectHistory = (entry: HistoryEntry) => {
    setError(null);
    setSavedNotice(null);
    setSteps([]);
    setQuestion(entry.question);
    setMode(entry.mode);
    setActiveSession(entry);
  };

  /** Download the active report as a Markdown file. */
  const handleDownloadReport = () => {
    if (!activeSession) return;
    const markdown = buildMarkdownReport(activeSession, citationFormat);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = activeSession.question
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    a.href = url;
    a.download = `research-${slug || "report"}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <HistorySidebar
        entries={history}
        activeId={activeSession?.id ?? null}
        storageType={storageType}
        isLoading={historyLoading}
        isOpenMobile={mobileHistoryOpen}
        onCloseMobile={() => setMobileHistoryOpen(false)}
        onSelect={handleSelectHistory}
      />

      <main className="min-w-0 flex-1">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  Lumen AI
                </h1>
                <p className="text-[11px] font-medium text-slate-500">
                  Research that proves itself
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Clock className="h-3.5 w-3.5" />
              History
              {history.length > 0 && (
                <span className="rounded-full bg-slate-100 px-1.5 text-[11px]">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          {/* Question Composer */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void startResearch();
              }}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="research-question"
                  className="mb-1.5 block text-sm font-semibold text-slate-900"
                >
                  What do you want to research?
                </label>
                <textarea
                  id="research-question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  maxLength={MAX_QUESTION_LENGTH}
                  rows={3}
                  disabled={isRunning}
                  placeholder="Ask a question that deserves verified web and/or academic sources..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Verified with Gemini + Tavily + arXiv / Semantic Scholar /
                    Crossref
                  </span>
                  <span>
                    {question.length}/{MAX_QUESTION_LENGTH}
                  </span>
                </div>
              </div>

              {/* Mode toggle + Research button */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="group"
                  aria-label="Research source mode"
                  className="inline-flex w-full rounded-xl border border-slate-200 bg-slate-100 p-1 sm:w-auto"
                >
                  {MODE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = mode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isRunning}
                        onClick={() => setMode(opt.value)}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:flex-initial ${
                          active
                            ? "bg-white text-indigo-700 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={isRunning || !question.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Researching... ({elapsedSeconds}s)
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      Research
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Quick demo example questions (live run in 1 click with matching mode) */}
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Try a live demo (1 click)
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_QUESTIONS.map((ex) => (
                    <button
                      key={ex.question}
                      type="button"
                      disabled={isRunning}
                      onClick={() => void startResearch(ex.question, ex.mode)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                      <span>{ex.question}</span>
                      <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 border border-slate-200">
                        {ex.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Offline backup for bad conference Wi-Fi */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                  <Archive className="h-3 w-3" />
                  Saved demo results:
                </span>
                {SAVED_DEMO_RESULTS.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleShowSavedDemo(entry)}
                    className="rounded-full border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-[11px] font-medium text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    {entry.question.length > 32
                      ? `${entry.question.slice(0, 32)}…`
                      : entry.question}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{error}</p>
            </div>
          )}

          {/* Live Agent Steps */}
          <AgentStepsPanel steps={steps} isRunning={isRunning} />

          {/* Honest Saved Result Banner */}
          {savedNotice && activeSession && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 sm:text-sm"
            >
              <Archive className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                <span className="font-semibold">Saved result:</span>{" "}
                {savedNotice}
              </p>
            </div>
          )}

          {/* Final Verified Answer */}
          {activeSession && (
            <>
              {activeSession.disagreements.length > 0 && (
                <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Sources disagree on {activeSession.disagreements.length}{" "}
                    point{activeSession.disagreements.length > 1 ? "s" : ""}
                  </div>
                  <ul className="space-y-2 text-sm text-amber-900/90">
                    {activeSession.disagreements.map((d, idx) => (
                      <li key={idx}>
                        <span className="font-semibold">{d.topic}:</span>{" "}
                        {d.details}{" "}
                        {d.sourceIndices.map((sIdx) => (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handleJumpToSource(sIdx)}
                            className="ml-1 rounded bg-amber-200/80 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-300"
                          >
                            [{sIdx}]
                          </button>
                        ))}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      {savedNotice ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          <Archive className="h-3.5 w-3.5" />
                          Saved result
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified Answer
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                        {activeSession.mode} mode
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {activeSession.sources.length} source
                        {activeSession.sources.length !== 1 ? "s" : ""} ·{" "}
                        {activeSession.iterationsUsed} step
                        {activeSession.iterationsUsed !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                      {activeSession.question}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download report
                  </button>
                </div>

                <p className="mb-3 text-[11px] text-slate-400">
                  Tip: hover any citation number like [1] to preview the source
                  and exact supporting quote, or click it to jump to References.
                </p>

                <AnswerWithCitations
                  answer={activeSession.answer}
                  sources={activeSession.sources}
                  onJumpToSource={handleJumpToSource}
                />

                {/* Optional Claim Confidence Check */}
                {activeSession.claims.length > 0 && (
                  <details className="mt-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-700 hover:text-indigo-700">
                      Claim-by-claim confidence check (
                      {activeSession.claims.length})
                    </summary>
                    <ul className="mt-3 space-y-2.5">
                      {activeSession.claims.map((claim, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <ReliabilityBadge
                              level={claim.confidence}
                              reason={claim.reason}
                              labelPrefix="Confidence"
                            />
                            {claim.sourceIndices.map((sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => handleJumpToSource(sIdx)}
                                className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                [{sIdx}]
                              </button>
                            ))}
                          </div>
                          <p className="leading-relaxed text-slate-800">
                            {claim.text}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {claim.reason}
                          </p>
                          {claim.conflictNote && (
                            <p className="mt-1 text-[11px] font-medium text-amber-700">
                              Sources disagree: {claim.conflictNote}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                {/* Sentences removed/flagged during verification */}
                {activeSession.removedOrFlagged.length > 0 && (
                  <details className="mt-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                    <summary className="cursor-pointer text-xs font-semibold text-rose-800">
                      Removed / flagged by verifier (
                      {activeSession.removedOrFlagged.length})
                    </summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-rose-800/90">
                      {activeSession.removedOrFlagged.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>

              <ReferencesPanel
                sources={activeSession.sources}
                format={citationFormat}
                onFormatChange={setCitationFormat}
                highlightedIndex={highlightedSource}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
