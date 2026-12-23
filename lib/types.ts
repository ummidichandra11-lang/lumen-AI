/**
 * Shared TypeScript types for the Web Research Agent.
 * Keeping types in one file makes the project easy to follow
 * and lets the agent, API routes, and UI reuse the exact same shapes.
 */

export type ConfidenceLevel = "High" | "Medium" | "Low";

export type ReliabilityLevel = "High" | "Medium" | "Low";

export type ResearchMode = "web" | "academic" | "both";

export type CitationFormat = "APA" | "IEEE" | "BibTeX";

export type AcademicSourceApi = "arxiv" | "semantic_scholar" | "crossref";

/** A single search result returned by Tavily web_search. */
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

/** A single academic paper returned by arXiv, Semantic Scholar, or Crossref. */
export interface PaperResult {
  title: string;
  authors: string[];
  year: string;
  venue: string;
  doi?: string;
  url: string;
  abstract: string;
  sourceApi: AcademicSourceApi;
}

/** Optional academic metadata attached when a source is a scholarly paper. */
export interface SourcePaperMetadata {
  authors: string[];
  year: string;
  venue: string;
  doi?: string;
  sourceApi: AcademicSourceApi;
}

/** A factual claim backed by a real URL and an exact quote. */
export interface EvidenceItem {
  id: number;
  claim: string;
  url: string;
  title: string;
  quote: string;
  sourceType: "web" | "paper";
  paper?: SourcePaperMetadata;
}

/** A numbered source shown in the final References list and citation tooltips. */
export interface SourceItem {
  index: number; // 1-based so it matches [1], [2], etc.
  title: string;
  url: string;
  siteName: string;
  sourceType: "web" | "paper";
  quotes: string[]; // All exact supporting quotes collected from this source
  reliability: ReliabilityLevel;
  reliabilityReason: string;
  accessedAt: string; // ISO date string used by citation formatters
  paper?: SourcePaperMetadata;
}

/** A single verified claim with its confidence badge. */
export interface VerifiedClaim {
  text: string;
  sourceIndices: number[];
  confidence: ConfidenceLevel;
  reason: string;
  conflictNote?: string;
}

/** A note recorded when two or more sources disagree on a fact. */
export interface DisagreementNote {
  topic: string;
  details: string;
  sourceIndices: number[];
}

/** Events emitted by the agent while working (CLI and SSE stream). */
export type AgentEventType =
  | "planning"
  | "searching"
  | "reading"
  | "evidence_saved"
  | "verifying"
  | "final_answer"
  | "warning"
  | "error";

export interface AgentEvent {
  type: AgentEventType;
  message: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

/** The final structured output returned by runResearchAgent(). */
export interface ResearchResult {
  id: string;
  question: string;
  mode: ResearchMode;
  answer: string;
  draftAnswer: string;
  sources: SourceItem[];
  evidence: EvidenceItem[];
  claims: VerifiedClaim[];
  disagreements: DisagreementNote[];
  removedOrFlagged: string[];
  iterationsUsed: number;
  model: string;
  createdAt: string;
}

/** Stored history session returned by GET /api/history. */
export interface HistoryEntry {
  id: string;
  question: string;
  mode: ResearchMode;
  answer: string;
  sources: SourceItem[];
  claims: VerifiedClaim[];
  disagreements: DisagreementNote[];
  removedOrFlagged: string[];
  iterationsUsed: number;
  model: string;
  createdAt: string;
}
