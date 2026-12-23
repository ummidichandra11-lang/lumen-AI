/**
 * Tool implementations for the Web Research Agent.
 * Currently provides Tavily-powered web_search and read_page.
 *
 * Notice how every function catches errors and returns a safe result object
 * instead of crashing — that way the agent loop can recover and try another source.
 */

import { tavily } from "@tavily/core";
import type { SearchResult } from "./types";

/** Maximum number of characters kept from any extracted web page. */
const MAX_PAGE_CHARS = 6000;

/** Maximum snippet length returned per search result. */
const MAX_SNIPPET_CHARS = 400;

/** Maximum number of search results returned per web_search call. */
const MAX_SEARCH_RESULTS = 5;

/** Timeout for each Tavily request so a slow page never freezes the demo. */
const TAVILY_TIMEOUT_MS = 10_000;

/** Reject a promise if it takes longer than timeoutMs. */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${timeoutMs / 1000}s`)),
      timeoutMs
    );
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Create a Tavily client on demand so missing keys produce a clear message
 * only when a tool actually runs (never leaking the key to client code).
 */
function getTavilyClient() {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    throw new Error(
      "TAVILY_API_KEY is missing. Add it to your .env.local file."
    );
  }
  return tavily({ apiKey });
}

/** Basic check that a string is a valid http/https URL. */
function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Search the web with Tavily and return the top 5 results.
 */
export async function executeWebSearch(query: string): Promise<{
  ok: boolean;
  results: SearchResult[];
  error?: string;
}> {
  const cleanedQuery = query.trim();
  if (!cleanedQuery) {
    return { ok: false, results: [], error: "Search query cannot be empty." };
  }

  try {
    const client = getTavilyClient();
    const response = await withTimeout(
      client.search(cleanedQuery, {
        maxResults: MAX_SEARCH_RESULTS,
        searchDepth: "basic",
        includeAnswer: false,
        includeRawContent: false,
      }),
      TAVILY_TIMEOUT_MS,
      "Tavily search"
    );

    const results: SearchResult[] = (response.results ?? [])
      .slice(0, MAX_SEARCH_RESULTS)
      .filter((item) => Boolean(item.url && isValidHttpUrl(item.url)))
      .map((item) => ({
        title: (item.title || item.url).trim(),
        url: item.url.trim(),
        snippet: (item.content || "").trim().slice(0, MAX_SNIPPET_CHARS),
      }));

    return { ok: true, results };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown search error";
    return {
      ok: false,
      results: [],
      error: `Web search failed: ${message}`,
    };
  }
}

/**
 * Extract clean text from a single web page using Tavily extract.
 * Truncates long pages so the LLM context stays fast and affordable.
 */
export async function executeReadPage(url: string): Promise<{
  ok: boolean;
  url: string;
  content: string;
  truncated: boolean;
  error?: string;
}> {
  const cleanedUrl = url.trim();
  if (!isValidHttpUrl(cleanedUrl)) {
    return {
      ok: false,
      url: cleanedUrl,
      content: "",
      truncated: false,
      error: "Invalid URL. Only http:// and https:// URLs are allowed.",
    };
  }

  try {
    const client = getTavilyClient();
    const response = await withTimeout(
      client.extract([cleanedUrl], {
        extractDepth: "basic",
        format: "text",
      }),
      TAVILY_TIMEOUT_MS,
      "Page extraction"
    );

    const extracted = response.results?.[0];
    const rawContent = extracted?.rawContent?.trim() ?? "";

    if (!rawContent) {
      const failureReason =
        response.failedResults?.[0]?.error || "Page returned no readable text.";
      return {
        ok: false,
        url: cleanedUrl,
        content: "",
        truncated: false,
        error: `Could not read page: ${failureReason}`,
      };
    }

    const truncated = rawContent.length > MAX_PAGE_CHARS;
    const safeContent = truncated
      ? `${rawContent.slice(0, MAX_PAGE_CHARS)}\n\n[...truncated...]`
      : rawContent;

    return {
      ok: true,
      url: cleanedUrl,
      content: safeContent,
      truncated,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown extract error";
    return {
      ok: false,
      url: cleanedUrl,
      content: "",
      truncated: false,
      error: `Could not read page: ${message}`,
    };
  }
}
