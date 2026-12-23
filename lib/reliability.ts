/**
 * Source reliability scoring helper.
 *
 * Rules:
 * - High: peer-reviewed academic papers (with DOI or venue), .edu sites, .gov sites
 * - Medium: preprints (e.g., arXiv without peer-review venue), established news & orgs
 * - Low: personal blogs, forums, social media, and unknown sites
 */

import type { ReliabilityLevel, SourcePaperMetadata } from "./types";

/** Well-known news outlets, reference sites, and standards/research organizations. */
const ESTABLISHED_DOMAINS = [
  "nature.com",
  "science.org",
  "thelancet.com",
  "nejm.org",
  "bmj.com",
  "pubmed.ncbi.nlm.nih.gov",
  "ncbi.nlm.nih.gov",
  "nih.gov",
  "who.int",
  "cdc.gov",
  "ieee.org",
  "acm.org",
  "springer.com",
  "sciencedirect.com",
  "wiley.com",
  "cell.com",
  "pnas.org",
  "arxiv.org",
  "semanticscholar.org",
  "crossref.org",
  "doi.org",
  "openai.com",
  "deepmind.google",
  "ai.google",
  "research.google",
  "developers.google.com",
  "anthropic.com",
  "huggingface.co",
  "aws.amazon.com",
  "microsoft.com",
  "ibm.com",
  "nvidia.com",
  "wikipedia.org",
  "britannica.com",
  "reuters.com",
  "apnews.com",
  "bbc.com",
  "bbc.co.uk",
  "nytimes.com",
  "theguardian.com",
  "wsj.com",
  "economist.com",
  "bloomberg.com",
  "ft.com",
  "technologyreview.com",
  "arstechnica.com",
  "wired.com",
  "mayoclinic.org",
  "healthline.com",
  "clevelandclinic.org",
  "harvard.edu",
  "mit.edu",
  "stanford.edu",
];

/** Hosting platforms commonly used for personal blogs or user-generated forums. */
const LOW_RELIABILITY_PATTERNS = [
  "medium.com",
  "substack.com",
  "blogspot.com",
  "wordpress.com",
  "reddit.com",
  "quora.com",
  "x.com",
  "twitter.com",
  "facebook.com",
  "tiktok.com",
  "youtube.com",
  "dev.to",
  "hashnode.dev",
  "tumblr.com",
  "pinterest.com",
];

/** Extract a clean hostname (without leading www.) from a URL. */
export function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Turn a hostname like "docs.aws.amazon.com" into a readable site name. */
export function extractSiteName(rawUrl: string): string {
  const host = getHostname(rawUrl);
  if (!host) return "Unknown source";

  // Capitalize main brand nicely for common multi-label hosts.
  const parts = host.split(".");
  if (parts.length >= 2) {
    const main =
      parts[parts.length - 1] === "uk" || parts[parts.length - 1] === "au"
        ? parts[parts.length - 3] || parts[0]
        : parts[parts.length - 2];
    if (main) {
      return main.charAt(0).toUpperCase() + main.slice(1);
    }
  }
  return host;
}

/** Check if a hostname matches a domain or any of its subdomains. */
function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/**
 * Score a source's reliability and return a short human-readable reason.
 */
export function scoreSourceReliability(
  url: string,
  sourceType: "web" | "paper",
  paper?: SourcePaperMetadata
): { reliability: ReliabilityLevel; reliabilityReason: string } {
  // 1. Academic papers
  if (sourceType === "paper" && paper) {
    const hasDoi = Boolean(paper.doi && paper.doi.trim());
    const hasPeerVenue = Boolean(
      paper.venue &&
        paper.venue.trim() &&
        !/arxiv|preprint/i.test(paper.venue)
    );

    if (
      (paper.sourceApi === "crossref" || paper.sourceApi === "semantic_scholar") &&
      (hasDoi || hasPeerVenue)
    ) {
      return {
        reliability: "High",
        reliabilityReason: hasPeerVenue
          ? `Peer-reviewed / published paper (${paper.venue})`
          : "Published academic paper with DOI",
      };
    }

    // arXiv preprints are valuable scholarly sources, though not yet peer-reviewed.
    if (paper.sourceApi === "arxiv" || /arxiv/i.test(paper.venue || "")) {
      return {
        reliability: "Medium",
        reliabilityReason: "Academic preprint (arXiv — not yet peer-reviewed)",
      };
    }

    return {
      reliability: "High",
      reliabilityReason: "Academic paper from scholarly database",
    };
  }

  // 2. Web pages — inspect domain TLD and known domain lists
  const host = getHostname(url);
  if (!host) {
    return {
      reliability: "Low",
      reliabilityReason: "Unknown or malformed domain",
    };
  }

  if (host.endsWith(".gov") || /\.gov\.[a-z]{2}$/.test(host)) {
    return {
      reliability: "High",
      reliabilityReason: "Official government site (.gov)",
    };
  }

  if (host.endsWith(".edu") || host.endsWith(".ac.uk") || /\.edu\.[a-z]{2}$/.test(host)) {
    return {
      reliability: "High",
      reliabilityReason: "Academic or university site (.edu)",
    };
  }

  if (LOW_RELIABILITY_PATTERNS.some((d) => matchesDomain(host, d))) {
    return {
      reliability: "Low",
      reliabilityReason: "Blog, forum, or user-generated platform",
    };
  }

  // Major peer-reviewed journal publishers accessed via web search
  const journalDomains = [
    "nature.com",
    "science.org",
    "thelancet.com",
    "nejm.org",
    "bmj.com",
    "pubmed.ncbi.nlm.nih.gov",
    "ieee.org",
    "acm.org",
    "springer.com",
    "sciencedirect.com",
    "cell.com",
    "pnas.org",
    "who.int",
  ];
  if (journalDomains.some((d) => matchesDomain(host, d))) {
    return {
      reliability: "High",
      reliabilityReason: `Authoritative research or health publisher (${host})`,
    };
  }

  if (ESTABLISHED_DOMAINS.some((d) => matchesDomain(host, d))) {
    return {
      reliability: "Medium",
      reliabilityReason: `Established news, documentation, or reference site (${host})`,
    };
  }

  if (host.endsWith(".org")) {
    return {
      reliability: "Medium",
      reliabilityReason: "Non-profit or organization site (.org)",
    };
  }

  return {
    reliability: "Low",
    reliabilityReason: `Unverified or lesser-known site (${host})`,
  };
}
