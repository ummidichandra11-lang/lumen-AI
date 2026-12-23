/**
 * Phase 1 terminal test script for the Web Research Agent.
 *
 * Usage:
 *   npm run test:agent
 *   npm run test:agent -- "Your custom research question here"
 */

import { config } from "dotenv";
import { runResearchAgent } from "../lib/agent";
import type { AgentEvent } from "../lib/types";

// Load API keys from .env.local (never hardcoded!).
config({ path: ".env.local" });

const DEFAULT_QUESTION =
  "What is the difference between RAG and fine-tuning for LLMs, and when should you use each?";

const EVENT_ICONS: Record<AgentEvent["type"], string> = {
  planning: "PLAN",
  searching: "SEARCH",
  reading: "READ",
  evidence_saved: "SAVE",
  verifying: "VERIFY",
  final_answer: "DONE",
  warning: "WARN",
  error: "ERROR",
};

function printDivider(title?: string) {
  const line = "=".repeat(64);
  console.log(`\n${line}`);
  if (title) {
    console.log(title);
    console.log(line);
  }
}

async function main() {
  const customQuestion = process.argv.slice(2).join(" ").trim();
  const question = customQuestion || DEFAULT_QUESTION;

  if (!process.env.GEMINI_API_KEY || !process.env.TAVILY_API_KEY) {
    console.error("Missing API keys in .env.local.");
    console.error("1. Copy .env.example to .env.local");
    console.error("2. Set GEMINI_API_KEY and TAVILY_API_KEY");
    console.error("3. Re-run: npm run test:agent");
    process.exit(1);
  }

  printDivider("WEB RESEARCH AGENT — PHASE 1 TERMINAL TEST");
  console.log(`Question: ${question}`);
  console.log(`Model:    ${process.env.GEMINI_MODEL || "gemini-flash-latest"}`);
  console.log("");

  const result = await runResearchAgent(question, {
    mode: "both",
    onEvent: (event) => {
      const tag = EVENT_ICONS[event.type] || "INFO";
      console.log(`[${tag}] ${event.message}`);
    },
  });

  printDivider("FINAL VERIFIED ANSWER");
  console.log(result.answer);

  if (result.disagreements.length > 0) {
    printDivider("SOURCES DISAGREE");
    for (const d of result.disagreements) {
      const refs = d.sourceIndices.map((i) => `[${i}]`).join("");
      console.log(`- ${d.topic}: ${d.details} ${refs}`);
    }
  }

  if (result.claims.length > 0) {
    printDivider("CLAIM CONFIDENCE CHECK");
    for (const c of result.claims) {
      const refs = c.sourceIndices.map((i) => `[${i}]`).join("");
      console.log(`[${c.confidence}] ${c.text} ${refs}`);
      console.log(`   Reason: ${c.reason}`);
      if (c.conflictNote) {
        console.log(`   Sources disagree: ${c.conflictNote}`);
      }
    }
  }

  if (result.removedOrFlagged.length > 0) {
    printDivider("REMOVED / FLAGGED BY VERIFIER");
    for (const item of result.removedOrFlagged) {
      console.log(`- ${item}`);
    }
  }

  printDivider(`SOURCES (${result.sources.length})`);
  for (const s of result.sources) {
    console.log(`[${s.index}] ${s.title}`);
    console.log(`    URL: ${s.url}`);
    for (const quote of s.quotes) {
      const shortQuote =
        quote.length > 180 ? `${quote.slice(0, 180)}...` : quote;
      console.log(`    Quote: "${shortQuote}"`);
    }
  }

  printDivider(
    `STATS: ${result.iterationsUsed} iterations | ${result.evidence.length} quotes | ${result.sources.length} sources`
  );
}

main().catch((err) => {
  console.error("\nTest script failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
