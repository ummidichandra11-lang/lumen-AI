/**
 * GET /api/history
 *
 * Returns past research sessions from Supabase (if configured)
 * or the local data/history.json file.
 */

import { listHistoryEntries } from "@/lib/history";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`history:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const data = await listHistoryEntries();
    return Response.json(data, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load research history.";
    return Response.json({ error: message }, { status: 500 });
  }
}
