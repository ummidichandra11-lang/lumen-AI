/**
 * Citation formatter for both academic papers and web pages.
 * Supports APA (7th ed.), IEEE, and BibTeX.
 *
 * This file uses pure TypeScript (no Node-only APIs), so both the backend
 * and the browser UI can import it directly.
 */

import type { CitationFormat, SourceItem } from "./types";

/** Format an ISO date string like "2026-12-23T..." as "December 23, 2026". */
function formatReadableDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Build a clean BibTeX citation key such as "vaswani2017attention". */
function buildBibtexKey(source: SourceItem): string {
  const firstAuthor = source.paper?.authors?.[0] || source.siteName || "source";
  const lastName = firstAuthor
    .trim()
    .split(/\s+/)
    .pop()
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, "") || "ref";
  const year = source.paper?.year || new Date(source.accessedAt).getFullYear();
  const titleWord =
    source.title
      .toLowerCase()
      .split(/\s+/)
      .find((w) => w.replace(/[^a-z0-9]/g, "").length > 3)
      ?.replace(/[^a-z0-9]/g, "") || `s${source.index}`;

  return `${lastName}${year}${titleWord}`;
}

/** Format author name "Ada Lovelace" as "Lovelace, A." for APA. */
function formatAuthorAPA(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return fullName.trim();
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => `${p[0]?.toUpperCase() || ""}.`)
    .join(" ");
  return `${last}, ${initials}`;
}

/** Format author name "Ada Lovelace" as "A. Lovelace" for IEEE. */
function formatAuthorIEEE(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return fullName.trim();
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => `${p[0]?.toUpperCase() || ""}.`)
    .join(" ");
  return `${initials} ${last}`;
}

/** Build a canonical DOI link if a DOI string is present. */
function getDoiOrUrl(source: SourceItem): string {
  const doi = source.paper?.doi?.trim();
  if (doi) {
    return doi.startsWith("http") ? doi : `https://doi.org/${doi}`;
  }
  return source.url;
}

/** Append a period only if the text does not already end with sentence punctuation. */
function withTerminalPeriod(text: string): string {
  const trimmed = text.trim();
  return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** Format a single source in APA 7th edition style. */
function formatAPA(source: SourceItem): string {
  if (source.sourceType === "paper" && source.paper) {
    const authorsList =
      source.paper.authors.length > 0
        ? source.paper.authors.slice(0, 6).map(formatAuthorAPA)
        : ["Unknown Author"];
    const authorStr =
      authorsList.length > 1
        ? `${authorsList.slice(0, -1).join(", ")}, & ${authorsList[authorsList.length - 1]}`
        : authorsList[0];
    const extraAuthors =
      source.paper.authors.length > 6 ? " (et al.)" : "";
    const year = source.paper.year || "n.d.";
    const venue = source.paper.venue ? ` *${source.paper.venue}*.` : "";
    const link = getDoiOrUrl(source);
    return `${authorStr}${extraAuthors} (${year}). ${withTerminalPeriod(source.title)}${venue} ${link}`;
  }

  // Web page format: Site Name. (n.d.). Title. Retrieved Month Day, Year, from URL
  const accessDate = formatReadableDate(source.accessedAt);
  return `${source.siteName}. (n.d.). ${withTerminalPeriod(source.title)} Retrieved ${accessDate}, from ${source.url}`;
}

/** Format a single source in IEEE style. */
function formatIEEE(source: SourceItem): string {
  if (source.sourceType === "paper" && source.paper) {
    const authors =
      source.paper.authors.length > 0
        ? source.paper.authors.slice(0, 3).map(formatAuthorIEEE).join(", ") +
          (source.paper.authors.length > 3 ? " et al." : "")
        : "Unknown Author";
    const venue = source.paper.venue ? `, *${source.paper.venue}*` : "";
    const year = source.paper.year ? `, ${source.paper.year}` : "";
    const doiPart = source.paper.doi
      ? `, doi: ${source.paper.doi}`
      : `. [Online]. Available: ${source.url}`;
    return `[${source.index}] ${authors}, "${source.title}"${venue}${year}${doiPart}`;
  }

  const accessDate = formatReadableDate(source.accessedAt);
  return `[${source.index}] "${source.title}," ${source.siteName}. [Online]. Available: ${source.url}. Accessed: ${accessDate}.`;
}

/** Escape curly braces so BibTeX output stays syntactically valid. */
function escapeBibtex(value: string): string {
  return value.replace(/[{}]/g, "");
}

/** Format a single source in BibTeX style. */
function formatBibTeX(source: SourceItem): string {
  const key = buildBibtexKey(source);
  const accessDate = new Date(source.accessedAt).toISOString().slice(0, 10);

  if (source.sourceType === "paper" && source.paper) {
    const authors =
      source.paper.authors.length > 0
        ? source.paper.authors.join(" and ")
        : "Unknown Author";
    const entryType =
      source.paper.venue && !/arxiv|preprint/i.test(source.paper.venue)
        ? "article"
        : "misc";

    const lines = [
      `@${entryType}{${key},`,
      `  title = {${escapeBibtex(source.title)}},`,
      `  author = {${escapeBibtex(authors)}},`,
      `  year = {${source.paper.year || "n.d."}},`,
    ];
    if (source.paper.venue) {
      lines.push(`  journal = {${escapeBibtex(source.paper.venue)}},`);
    }
    if (source.paper.doi) {
      lines.push(`  doi = {${escapeBibtex(source.paper.doi)}},`);
    }
    lines.push(`  url = {${source.url}}`);
    lines.push("}");
    return lines.join("\n");
  }

  return [
    `@misc{${key},`,
    `  title = {${escapeBibtex(source.title)}},`,
    `  author = {{${escapeBibtex(source.siteName)}}},`,
    `  url = {${source.url}},`,
    `  note = {Accessed: ${accessDate}}`,
    "}",
  ].join("\n");
}

/** Format a single source in the chosen citation format. */
export function formatCitation(
  source: SourceItem,
  format: CitationFormat
): string {
  switch (format) {
    case "APA":
      return formatAPA(source);
    case "IEEE":
      return formatIEEE(source);
    case "BibTeX":
      return formatBibTeX(source);
  }
}

/** Format every source into a copy-ready reference block. */
export function formatAllReferences(
  sources: SourceItem[],
  format: CitationFormat
): string {
  if (sources.length === 0) return "";
  if (format === "BibTeX") {
    return sources.map((s) => formatBibTeX(s)).join("\n\n");
  }
  return sources.map((s) => formatCitation(s, format)).join("\n\n");
}
