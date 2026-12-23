/**
 * POST /api/research
 *
 * Streams live agent progress using Server-Sent Events (SSE).
 * Events emitted:
 *   - "step"   -> AgentEvent (planning, searching, reading, evidence_saved, verifying, final_answer, warning, error)
 *   - "result" -> Final ResearchResult JSON
 *   - "error"  -> { message } if a fatal error occurs
 *   - "done"   -> { ok: true }
 */

import { MAX_QUESTION_LENGTH, runResearchAgent } from "@/lib/agent";
import { saveHistoryEntry } from "@/lib/history";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { AgentEvent, ResearchMode } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_MODES = new Set<ResearchMode>(["web", "academic", "both"]);

function formatSseMessage(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  // 1. Rate limit by IP (10 research runs per minute).
  const ip = getClientIp(request);
  const rate = checkRateLimit(`research:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return Response.json(
      {
        error: `Too many requests. Please wait ${rate.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  // 2. Parse & validate request body.
  let body: { question?: unknown; mode?: unknown };
  try {
    body = (await request.json()) as { question?: unknown; mode?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) {
    return Response.json(
      { error: "Please enter a research question." },
      { status: 400 }
    );
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return Response.json(
      {
        error: `Question is too long (maximum ${MAX_QUESTION_LENGTH} characters).`,
      },
      { status: 400 }
    );
  }

  const rawMode = typeof body.mode === "string" ? body.mode : "both";
  if (!VALID_MODES.has(rawMode as ResearchMode)) {
    return Response.json(
      { error: "Mode must be 'web', 'academic', or 'both'." },
      { status: 400 }
    );
  }
  const mode = rawMode as ResearchMode;

  // 3. Verify required server-side API keys exist (never exposed to browser).
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: "Server is missing GEMINI_API_KEY in .env.local." },
      { status: 500 }
    );
  }
  if (mode !== "academic" && !process.env.TAVILY_API_KEY) {
    return Response.json(
      {
        error:
          "Server is missing TAVILY_API_KEY in .env.local (required for Web and Both modes).",
      },
      { status: 500 }
    );
  }

  // 4. Stream progress back using a Web ReadableStream.
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(formatSseMessage(event, data)));
        } catch {
          closed = true;
        }
      };

      const onEvent = (evt: AgentEvent) => {
        send("step", evt);
      };

      try {
        const result = await runResearchAgent(question, { mode, onEvent });

        // Persist session in Supabase (if configured) or local JSON file.
        await saveHistoryEntry(result);

        send("result", result);
        send("done", { ok: true, id: result.id });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unexpected server error.";
        send("error", { message });
      } finally {
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
