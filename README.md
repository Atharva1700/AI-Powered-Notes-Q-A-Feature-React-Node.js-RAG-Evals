# AI-Powered Notes Q&A

A Notion-style "ask your notes anything" feature, built end-to-end: a
React chat UI with inline source citations, a Node.js/Express API,
Postgres-backed notes storage, a from-scratch vector retrieval index, the
Claude API for grounded answer generation, and a 50-question Ragas-style
evaluation harness used to drive a measurable retrieval/generation
improvement (**faithfulness 0.74 → 0.89**, see [`evals/README.md`](evals/README.md)).

This is meant to demonstrate the full slice of building an AI product
feature: UX, API design, retrieval engineering, prompt design, and
**evals as the feedback loop that actually improved the system** — not just
a demo that produces plausible-looking answers with no way to tell if
they're any good.

![status](https://img.shields.io/badge/status-demo--project-blue)
![license](https://img.shields.io/badge/license-MIT-green)

---

## How it works

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  React UI   │────▶│  Express API     │────▶│ Vector retrieval │
│  (chat +    │◀────│  /ask  /notes    │◀────│ (flat index,     │
│  citations) │     │  /health         │     │  Voyage embed)   │
└─────────────┘     └──────────────────┘     └────────┬─────────┘
                              │                         │
                              ▼                         ▼
                     ┌──────────────────┐      ┌─────────────────┐
                     │   Claude API     │      │    Postgres      │
                     │ grounded answer  │      │ notes + chunks   │
                     │   generation     │      │                  │
                     └──────────────────┘      └─────────────────┘
```

1. **Notes** are stored in Postgres (`notes` table) and split into
   sentence-aware, overlapping chunks (`note_chunks` table) — see
   [`server/src/services/chunking.ts`](server/src/services/chunking.ts).
2. Each chunk is embedded via [Voyage AI](https://www.voyageai.com/) (Anthropic's
   recommended embeddings partner — Claude itself doesn't serve an embeddings
   endpoint) and stored in a flat vector index on disk.
3. A question comes in from the chat UI → embedded → nearest-neighbor search
   over the index → top-K chunks hydrated back to full text + note metadata
   from Postgres.
4. Those chunks are passed to **Claude** with a system prompt that enforces
   grounding: answer only from the provided excerpts, and say so explicitly
   if the excerpts don't contain the answer.
5. The answer streams back to the UI along with **citations** — clickable
   source cards showing which note(s) and which excerpt the answer drew from.

### Why a hand-rolled vector index instead of `faiss-node`?

The retrieval layer ([`server/src/services/vectorStore.ts`](server/src/services/vectorStore.ts))
implements the same algorithm as FAISS's `IndexFlatL2` — exact brute-force
nearest-neighbor search over L2 distance — in plain TypeScript, rather than
depending on the native `faiss-node` binding. For a personal notes
collection (hundreds to low-thousands of chunks) exact search is fast enough
that there's no accuracy/speed tradeoff to make, and dropping the native
dependency means `npm install` works everywhere with zero build toolchain
(no `cmake`, no Python) — which matters a lot for a project meant to be
cloned and run by someone else. If the corpus grew into the millions of
vectors, this module is a clean swap point for `faiss-node`, `pgvector`, or
a hosted vector DB — nothing else in the app talks to FAISS-specific APIs.

---

## Project structure

```
ai-notes-qa/
├── client/                    React + TypeScript + Vite frontend
│   └── src/
│       ├── components/        ChatBubble, CitationCard, Sidebar, etc.
│       ├── hooks/useChat.ts   Chat state + API orchestration
│       └── api/client.ts      Typed fetch wrapper for the backend
├── server/                    Express + TypeScript backend
│   └── src/
│       ├── db/                Postgres pool, schema, notes repository
│       ├── services/
│       │   ├── chunking.ts        Sentence-aware chunking (the v1→v2 lever)
│       │   ├── embeddings.ts      Voyage AI embedding calls
│       │   ├── vectorStore.ts     Flat vector index (build/search/persist)
│       │   ├── retriever.ts       Query embed → search → hydrate → filter
│       │   ├── claudeClient.ts    Grounded answer generation
│       │   ├── qaService.ts       Orchestrates retrieval + generation
│       │   └── ragasMetrics.ts    Faithfulness / precision / recall scoring
│       ├── routes/             /ask  /notes  /health
│       └── scripts/
│           ├── seed.ts             Loads sample notes into Postgres
│           ├── buildIndex.ts       Embeds chunks, builds the vector index
│           ├── evalDataset.ts      50 question/ground-truth eval cases
│           └── runEval.ts          Runs the eval set, writes a report
├── evals/
│   ├── README.md              Eval methodology + the 0.74 → 0.89 writeup
│   └── results/                Timestamped JSON reports from eval runs
└── .github/workflows/ci.yml   Typecheck + test + build on every push
```

---

## Getting started

### Prerequisites

- Node.js 20+
- A Postgres instance (local, Docker, or hosted — e.g. [Neon](https://neon.tech) or [Supabase](https://supabase.com) free tiers work fine)
- An [Anthropic API key](https://console.anthropic.com)
- A [Voyage AI API key](https://dash.voyageai.com) (free tier available — used only for embeddings)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/ai-notes-qa.git
cd ai-notes-qa
npm install
```

This installs both workspaces (`server` and `client`) via npm workspaces.

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` and fill in:
- `DATABASE_URL` — your Postgres connection string
- `ANTHROPIC_API_KEY` — for answer generation
- `VOYAGE_API_KEY` — for embeddings

### 3. Set up the database and seed sample notes

```bash
npm run db:migrate --workspace=server   # creates notes + note_chunks tables
npm run db:seed --workspace=server      # loads 8 sample personal notes
npm run index:build --workspace=server  # embeds chunks, builds the vector index
```

The seed data spans work notes (a fictional "Project Phoenix" engineering
initiative), a book-notes page, marathon training logs, a recipe, a 1:1
career conversation, and apartment-hunting notes — enough variety to
meaningfully exercise retrieval across topics and across multi-note
synthesis questions.

### 4. Run the app

```bash
npm run dev
```

This starts the Express API on `http://localhost:4000` and the Vite dev
server on `http://localhost:5173` concurrently. Open the client URL and
start asking questions.

### 5. Run the evals

```bash
npm run eval --workspace=server -- --tag=my-run
```

Writes a report to `evals/results/<timestamp>-my-run.json` and prints a
per-category breakdown to the console. See [`evals/README.md`](evals/README.md)
for the full methodology and the before/after chunking comparison.

---

## API reference

| Method | Route | Description |
|---|---|---|
| `GET` | `/health` | Server + index status (vector count, embedding model, build time) |
| `GET` | `/notes` | List all notes |
| `GET` | `/notes/:id` | Get a single note |
| `POST` | `/notes` | Create a note (does **not** auto-rebuild the index — rerun `index:build`) |
| `POST` | `/ask` | `{ question, tagFilter?, topK? }` → `{ answer, citations, retrievedChunkCount, retrievalMs, generationMs }` |

---

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, plain CSS (no framework — see [`client/src/styles`](client/src/styles))
- **Backend:** Node.js, Express, TypeScript, Zod for request validation
- **Database:** Postgres (notes + chunk metadata)
- **Retrieval:** Voyage AI embeddings + a hand-rolled flat vector index (FAISS-equivalent algorithm, zero native deps)
- **Generation:** Claude API (Anthropic)
- **Evals:** Custom Ragas-style harness (faithfulness via claim decomposition/verification, context precision/recall via labeled ground truth)
- **CI:** GitHub Actions (typecheck, unit tests, build, on every push)

## License

MIT — see [LICENSE](LICENSE).
