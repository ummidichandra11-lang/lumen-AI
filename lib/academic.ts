/**
 * Academic paper search across 3 free scholarly APIs:
 * 1. arXiv API (preprints in CS, physics, math, bio, etc.)
 * 2. Semantic Scholar API (broad academic graph with abstracts)
 * 3. Crossref API (DOIs, journals, peer-reviewed metadata)
 *
 * Uses Promise.allSettled() so if one API times out or rate-limits,
 * the other two still return papers and the agent never crashes.
 */

import type { PaperResult } from "./types";

const FETCH_TIMEOUT_MS = 7_000;
const MAX_ABSTRACT_CHARS = 900;
const MAX_PER_PROVIDER = 4;

/** Fetch wrapper with a timeout so slow APIs never hang the agent loop. */
async function fetchWithTimeout(url: string, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "WebResearchAgent/1.0 (mailto:hackathon-demo@example.com)",
        ...headers,
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Remove HTML/XML/JATS tags and collapse whitespace. */
function stripTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Pull the first match for an XML tag (used for the simple arXiv Atom feed). */
function getXmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match?.[1] ? stripTags(match[1]) : "";
}

/** 1. Search arXiv API (Atom XML feed). */
async function searchArxiv(query: string): Promise<PaperResult[]> {
  // Join individual keywords with AND so arXiv returns focused results instead of broad OR matches.
  const terms = query
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z0-9-]/g, "").trim())
    .filter((t) => t.length >= 2)
    .slice(0, 6);
  const searchExpr =
    terms.length > 0
      ? terms.map((t) => `all:${t}`).join("+AND+")
      : `all:${encodeURIComponent(query)}`;
  const url = `https://export.arxiv.org/api/query?search_query=${searchExpr}&sortBy=relevance&start=0&max_results=${MAX_PER_PROVIDER}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`arXiv HTTP ${res.status}`);
  }
  const xml = await res.text();

  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const papers: PaperResult[] = [];

  for (const entry of entries) {
    const title = getXmlTag(entry, "title");
    const rawId = getXmlTag(entry, "id");
    const published = getXmlTag(entry, "published");
    const year = published.slice(0, 4) || "n.d.";
    const summary = getXmlTag(entry, "summary").slice(0, MAX_ABSTRACT_CHARS);
    const journalRef = getXmlTag(entry, "arxiv:journal_ref");
    const doi = getXmlTag(entry, "arxiv:doi") || undefined;

    const authorBlocks = entry.match(/<author>[\s\S]*?<\/author>/g) ?? [];
    const authors = authorBlocks
      .map((b) => getXmlTag(b, "name"))
      .filter(Boolean);

    const paperUrl = rawId.replace(/^http:\/\//, "https://");
    if (!title || !paperUrl) continue;

    papers.push({
      title,
      authors,
      year,
      venue: journalRef || "arXiv preprint",
      doi,
      url: paperUrl,
      abstract: summary,
      sourceApi: "arxiv",
    });
  }

  return papers;
}

/** 2. Search Semantic Scholar API (JSON). */
async function searchSemanticScholar(query: string): Promise<PaperResult[]> {
  const fields = "title,authors,year,venue,externalIds,url,abstract";
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(
    query
  )}&limit=${MAX_PER_PROVIDER}&fields=${fields}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Semantic Scholar HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    data?: Array<{
      title?: string;
      authors?: Array<{ name?: string }>;
      year?: number | null;
      venue?: string;
      externalIds?: { DOI?: string };
      url?: string;
      abstract?: string | null;
    }>;
  };

  return (data.data ?? [])
    .filter((item) => Boolean(item.title && (item.url || item.externalIds?.DOI)))
    .map((item) => {
      const doi = item.externalIds?.DOI?.trim() || undefined;
      const paperUrl =
        item.url?.trim() || (doi ? `https://doi.org/${doi}` : "");
      return {
        title: (item.title || "").trim(),
        authors: (item.authors ?? [])
          .map((a) => a.name?.trim() || "")
          .filter(Boolean),
        year: item.year ? String(item.year) : "n.d.",
        venue: item.venue?.trim() || (doi ? "Published paper" : "Semantic Scholar"),
        doi,
        url: paperUrl,
        abstract: (item.abstract || "").trim().slice(0, MAX_ABSTRACT_CHARS),
        sourceApi: "semantic_scholar" as const,
      };
    });
}

/** 3. Search Crossref API (JSON). */
async function searchCrossref(query: string): Promise<PaperResult[]> {
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(
    query
  )}&rows=${MAX_PER_PROVIDER}&select=title,author,published-print,published-online,created,container-title,DOI,URL,abstract`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Crossref HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    message?: {
      items?: Array<{
        title?: string[];
        author?: Array<{ given?: string; family?: string; name?: string }>;
        "published-print"?: { "date-parts"?: number[][] };
        "published-online"?: { "date-parts"?: number[][] };
        created?: { "date-parts"?: number[][] };
        "container-title"?: string[];
        DOI?: string;
        URL?: string;
        abstract?: string;
      }>;
    };
  };

  return (data.message?.items ?? [])
    .map((item) => {
      const title = stripTags(item.title?.[0] || "");
      const doi = item.DOI?.trim() || undefined;
      const paperUrl =
        (doi ? `https://doi.org/${doi}` : "") || item.URL?.trim() || "";
      const yearNum =
        item["published-print"]?.["date-parts"]?.[0]?.[0] ||
        item["published-online"]?.["date-parts"]?.[0]?.[0] ||
        item.created?.["date-parts"]?.[0]?.[0];
      const authors = (item.author ?? [])
        .map((a) =>
          [a.given, a.family].filter(Boolean).join(" ").trim() || a.name?.trim() || ""
        )
        .filter(Boolean);
      const venue = stripTags(item["container-title"]?.[0] || "");
      const abstract = stripTags(item.abstract || "").slice(0, MAX_ABSTRACT_CHARS);

      return {
        title,
        authors,
        year: yearNum ? String(yearNum) : "n.d.",
        venue: venue || (doi ? "Crossref peer-reviewed work" : ""),
        doi,
        url: paperUrl,
        abstract,
        sourceApi: "crossref" as const,
      };
    })
    .filter((p) => Boolean(p.title && p.url));
}

/**
 * Search arXiv, Semantic Scholar, and Crossref in parallel.
 * Returns deduplicated papers plus any per-API warning messages.
 */
export async function executeSearchPapers(query: string): Promise<{
  ok: boolean;
  papers: PaperResult[];
  warnings: string[];
}> {
  const cleaned = query.trim();
  if (!cleaned) {
    return { ok: false, papers: [], warnings: ["Paper query cannot be empty."] };
  }

  const [arxivRes, s2Res, crossrefRes] = await Promise.allSettled([
    searchArxiv(cleaned),
    searchSemanticScholar(cleaned),
    searchCrossref(cleaned),
  ]);

  const warnings: string[] = [];
  const combined: PaperResult[] = [];

  if (arxivRes.status === "fulfilled") {
    combined.push(...arxivRes.value);
  } else {
    warnings.push(`arXiv unavailable: ${arxivRes.reason?.message || arxivRes.reason}`);
  }

  if (s2Res.status === "fulfilled") {
    combined.push(...s2Res.value);
  } else {
    warnings.push(
      `Semantic Scholar unavailable: ${s2Res.reason?.message || s2Res.reason}`
    );
  }

  if (crossrefRes.status === "fulfilled") {
    combined.push(...crossrefRes.value);
  } else {
    warnings.push(
      `Crossref unavailable: ${crossrefRes.reason?.message || crossrefRes.reason}`
    );
  }

  // Deduplicate papers by DOI or normalized title.
  const seen = new Set<string>();
  const papers: PaperResult[] = [];
  for (const paper of combined) {
    const key =
      paper.doi?.toLowerCase() ||
      paper.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    papers.push(paper);
  }

  return {
    ok: papers.length > 0,
    papers,
    warnings,
  };
}
