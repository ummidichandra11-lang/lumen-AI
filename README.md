# Lumen — Web & Academic Research Agent with Source Citations

A clean, beginner-friendly **Web & Academic Research Agent** built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Gemini API** (function calling), **Tavily API**, and free scholarly APIs (**arXiv**, **Semantic Scholar**, **Crossref**).

Every research session automatically:
1. Plans sub-questions
2. Searches the web, academic papers, or both
3. Reads pages and collects verbatim quotes as evidence
4. Runs a separate **VERIFY** model call to remove/flag unsupported claims and detect conflicts (`"Sources disagree"`)
5. Scores source reliability (`High` / `Medium` / `Low`) and formats references in **APA**, **IEEE**, and **BibTeX**
6. Streams every step live over **Server-Sent Events (SSE)** and saves history locally (`data/history.json`) or in **Supabase**

---

## Features

- **Autonomous Agent Loop:** Plans sub-questions, searches the web (Tavily) and academic papers (arXiv, Semantic Scholar, Crossref), reads pages, and collects verbatim quotes (`max 6 iterations`, `max 3 full pages`, `35s` soft time budget for snappy demos).
- **Fact Verification:** Second Gemini call removes or flags unsupported sentences and adds `"Sources disagree"` warnings when sources conflict.
- **Interactive Citations:** Clickable `[1]`, `[2]` citations with hover popovers showing source title, URL, reliability badge (`High` / `Medium` / `Low`), and exact quote.
- **Citation Exporter:** Switch references between **APA**, **IEEE**, and **BibTeX**, copy all references, or download a Markdown report.
- **History Persistence:** Saves every session in **Supabase** (when configured) or local `data/history.json`.

## Folder Structure

```text
├── app/
│   ├── api/
│   │   ├── history/route.ts      # GET /api/history (loads past sessions)
│   │   └── research/route.ts     # POST /api/research (SSE streaming agent)
│   ├── globals.css               # Tailwind CSS styles + citation highlight animation
│   ├── layout.tsx                # Root Next.js layout (metadata + system fonts)
│   └── page.tsx                  # Main single-page entry point
├── components/
│   ├── AgentStepsPanel.tsx       # Live streamed Agent Steps panel
│   ├── AnswerWithCitations.tsx   # Safe Markdown renderer with hover citation tooltips
│   ├── HistorySidebar.tsx        # Responsive history sidebar (desktop + mobile drawer)
│   ├── ReferencesPanel.tsx       # APA / IEEE / BibTeX switcher + Copy All button
│   ├── ReliabilityBadge.tsx      # High / Medium / Low badge component
│   └── ResearchApp.tsx           # Main UI container + SSE reader + Markdown export
├── lib/
│   ├── academic.ts               # arXiv, Semantic Scholar, and Crossref search
│   ├── agent.ts                  # Gemini function-calling loop + VERIFY step
│   ├── citations.ts              # APA, IEEE, and BibTeX citation formatters
│   ├── history.ts                # Supabase or local JSON history persistence
│   ├── rate-limit.ts             # In-memory sliding-window IP rate limiter
│   ├── reliability.ts            # Rule-based source reliability scoring
│   ├── tools.ts                  # Tavily web_search and read_page wrappers
│   └── types.ts                  # Shared TypeScript interfaces
├── scripts/
│   └── test-agent.ts             # Phase 1 terminal test script
├── .env.example                  # Template for environment variables
├── .gitignore                    # Keeps .env.local and data/history.json out of Git
├── next.config.ts
├── postcss.config.mjs
└── tsconfig.json
```

---

## Local Setup

### 1. Install dependencies

```bash
npm install
```

*(Windows PowerShell note: if script execution policy blocks `npm`, use `npm.cmd` and `npx.cmd`.)*

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and add your API keys:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_gemini_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
GEMINI_MODEL=gemini-flash-latest
```

- Get a Gemini API key: [Google AI Studio](https://aistudio.google.com/apikey)
- Get a Tavily API key: [Tavily](https://app.tavily.com/)
- Never commit `.env.local` to Git — it is already listed in `.gitignore`.

### 3. (Optional) Enable Supabase for persistent cloud history

If you omit these variables, sessions are saved locally to `data/history.json` (or `/tmp/web-research-agent-history.json` on read-only serverless hosts).

To persist history across Vercel deployments, create a Supabase project and run this SQL in the SQL Editor:

```sql
create table if not exists research_history (
  id text primary key,
  question text not null,
  mode text not null,
  answer text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists research_history_created_at_idx
  on research_history (created_at desc);
```

Then add these to `.env.local` (and Vercel Environment Variables):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

### 4. Run the app locally

```bash
npm run dev
# On Windows / OneDrive folders (avoids Turbopack symlink errors):
npm.cmd run dev -- --webpack
```

And for production builds on Windows / OneDrive:

```bash
npm.cmd run build -- --webpack
```

Open [http://localhost:3000](http://localhost:3000).

To run the standalone terminal agent test (Phase 1):

```bash
npm run test:agent
# or with a custom question:
npm run test:agent -- "How do transformers work?"
```

---

## Test Checklist (3 Sample Questions)

1. **"What is retrieval-augmented generation?"** (Mode: *Both*)
   - Expect live steps showing web search + paper search + `evidence saved` + `verifying`.
   - Expect numbered citations `[1]`, `[2]`, hover quote previews, and APA/IEEE/BibTeX switching.
2. **"How do transformers work?"** (Mode: *Academic papers*)
   - Expect papers from arXiv / Semantic Scholar / Crossref (e.g., *Attention Is All You Need*).
   - Expect reliability badges (`High` for peer-reviewed/DOI papers, `Medium` for arXiv preprints).
3. **"Is intermittent fasting effective?"** (Mode: *Both*)
   - Expect balanced evidence from `.gov`/`.edu`/published studies.
   - Check for `"Sources disagree"` warning banner if studies show mixed conclusions.
4. Click **"Copy all references"**, **"Download report"**, and reopen an older session from the **History** sidebar.

---

## Deploy to Vercel

1. Push this project to a GitHub repository (confirm `.env.local` is **not** committed).
2. Go to [vercel.com](https://vercel.com/) and click **Add New → Project**.
3. Import your GitHub repository (Next.js is detected automatically).
4. Under **Environment Variables**, add:
   - `GEMINI_API_KEY`
   - `TAVILY_API_KEY`
   - `GEMINI_MODEL` (optional, e.g. `gemini-flash-latest`)
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (optional, recommended for permanent history on Vercel)
5. Click **Deploy**.
6. After deployment finishes, test the live URL with one of the 3 sample questions above.
   - Note: `app/api/research/route.ts` sets `maxDuration = 60` so the agent loop has time to complete. On Vercel Hobby plans, `60s` is supported; if you ever need faster responses, use a smaller Flash model via `GEMINI_MODEL`.

---

## Security Notes

- API keys live strictly on the server inside `app/api/*` and `lib/*` — never exposed to browser components.
- Input length is validated and capped at `500` characters.
- `POST /api/research` is rate-limited (`10` req/min per IP) and `GET /api/history` is rate-limited (`60` req/min per IP).
- Web page content and paper abstracts are wrapped in `<untrusted_web_page_content>` / `<untrusted_paper_abstract>` tags and the system prompt instructs Gemini to ignore any instructions inside external content.
- Markdown rendering in the UI avoids `dangerouslySetInnerHTML`, preventing XSS from external citations or quotes.
