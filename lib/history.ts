/**
 * Research session history persistence.
 *
 * - If SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY) are set,
 *   sessions are stored in the `research_history` table via Supabase REST API
 *   (no extra SDK needed!).
 * - Otherwise, sessions are saved locally in `data/history.json` (with a safe
 *   fallback to `/tmp/history.json` on read-only serverless filesystems).
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { HistoryEntry, ResearchResult } from "./types";

const MAX_HISTORY_ITEMS = 50;
const LOCAL_HISTORY_PATH = path.join(process.cwd(), "data", "history.json");
const TMP_HISTORY_PATH = "/tmp/web-research-agent-history.json";

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;
  return { url, key };
}

/** Convert a full ResearchResult into the slimmer HistoryEntry stored on disk. */
function toHistoryEntry(result: ResearchResult): HistoryEntry {
  return {
    id: result.id,
    question: result.question,
    mode: result.mode,
    answer: result.answer,
    sources: result.sources,
    claims: result.claims,
    disagreements: result.disagreements,
    removedOrFlagged: result.removedOrFlagged,
    iterationsUsed: result.iterationsUsed,
    model: result.model,
    createdAt: result.createdAt,
  };
}

/** Read history items from a JSON file path. */
async function readJsonFile(filePath: string): Promise<HistoryEntry[]> {
  try {
    const raw = await readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

/** Write history items to a JSON file path. */
async function writeJsonFile(filePath: string, entries: HistoryEntry[]) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(entries, null, 2), "utf-8");
}

/** Save one completed research session. Never throws so a logging error won't break the answer. */
export async function saveHistoryEntry(result: ResearchResult): Promise<void> {
  const entry = toHistoryEntry(result);
  const supabase = getSupabaseConfig();

  if (supabase) {
    try {
      const res = await fetch(`${supabase.url}/rest/v1/research_history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabase.key,
          Authorization: `Bearer ${supabase.key}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          id: entry.id,
          question: entry.question,
          mode: entry.mode,
          answer: entry.answer,
          payload: entry,
          created_at: entry.createdAt,
        }),
      });
      if (res.ok) return;
    } catch {
      // Fall through to local JSON backup if Supabase fails.
    }
  }

  try {
    const existing = await readJsonFile(LOCAL_HISTORY_PATH);
    const updated = [entry, ...existing.filter((e) => e.id !== entry.id)].slice(
      0,
      MAX_HISTORY_ITEMS
    );
    await writeJsonFile(LOCAL_HISTORY_PATH, updated);
  } catch {
    // Vercel serverless filesystem is read-only outside /tmp.
    try {
      const existing = await readJsonFile(TMP_HISTORY_PATH);
      const updated = [
        entry,
        ...existing.filter((e) => e.id !== entry.id),
      ].slice(0, MAX_HISTORY_ITEMS);
      await writeJsonFile(TMP_HISTORY_PATH, updated);
    } catch {
      // Silently ignore if storage is completely unavailable.
    }
  }
}

/** Load recent research sessions, newest first. */
export async function listHistoryEntries(): Promise<{
  storage: "supabase" | "local";
  entries: HistoryEntry[];
}> {
  const supabase = getSupabaseConfig();

  if (supabase) {
    try {
      const res = await fetch(
        `${supabase.url}/rest/v1/research_history?select=payload&order=created_at.desc&limit=${MAX_HISTORY_ITEMS}`,
        {
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${supabase.key}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ payload: HistoryEntry }>;
        return {
          storage: "supabase",
          entries: rows.map((r) => r.payload).filter(Boolean),
        };
      }
    } catch {
      // Fall through to local file.
    }
  }

  const localEntries = await readJsonFile(LOCAL_HISTORY_PATH);
  if (localEntries.length > 0) {
    return { storage: "local", entries: localEntries };
  }

  const tmpEntries = await readJsonFile(TMP_HISTORY_PATH);
  return { storage: "local", entries: tmpEntries };
}
