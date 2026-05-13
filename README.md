# Analytics Chat

A **chat-native BI tool** — ask questions in natural language, get interactive charts, KPI cards, and insights rendered inline in the conversation. Powered by Claude (Anthropic) or GPT-4o (OpenAI), switchable at runtime.

---

## Quick start (Docker only)

```bash
git clone <your-repo>
cd analytics-chat

cp .env.example .env
# Fill in your ANTHROPIC_API_KEY and OPENAI_API_KEY in .env

docker compose up --build
```

Open **http://localhost:3000**. The database is seeded automatically on first run (~8,000 orders, takes a few seconds).

No Node, Python, or any local database install required — Docker is the only dependency.

---

## Dataset

**Synthetic e-commerce orders, January 2023 – December 2024**

| Table | Rows | Description |
|---|---|---|
| `orders` | ~8,000 | Order header: status, timestamp, total, country |
| `order_items` | ~20,000 | Line items: product, category, qty, price |
| `customers` | 500 | Name, email, country, segment |
| `products` | 37 | Name, category, unit price |

**Why this dataset:** It has natural time-series structure (monthly revenue trends, YoY comparisons, seasonality), multiple dimensions to slice (category, country, customer segment), and enough rows that SQL aggregations produce interesting, non-trivial answers. It mirrors the kind of data a real analytics team would explore daily.

Interesting questions to try:
- *"What was total revenue in 2024 vs 2023?"*
- *"Show me monthly revenue trend"*
- *"Which product categories are growing fastest?"*
- *"Top 10 customers by lifetime value"*
- *"How does Q4 performance compare between years?"*
- *"Revenue breakdown by country — pie chart"*

---

## Architecture

### Provider abstraction

```
lib/providers/
  base.ts        — AIProvider interface + StreamEvent union type
  anthropic.ts   — AnthropicProvider: claude-sonnet-4-5, streams via messages.stream()
  openai.ts      — OpenAIProvider: gpt-4o, streams via chat.completions.create({stream:true})
  index.ts       — getProvider(provider) factory
```

Both providers implement the same `stream()` generator that yields `StreamEvent`s. The agentic loop (tool call → execute → send result → continue) is handled inside each provider. Switching providers is a single env var change.

### Tool layer

```
lib/tools/
  definitions.ts — TOOL_DEFINITIONS array + toAnthropicTools() / toOpenAITools() converters
  executor.ts    — executeTool(name, input): runs SQL against DuckDB, returns typed ToolResultData
```

Adding a new tool: add its definition to `TOOL_DEFINITIONS`, add a case in `executeTool`, add a renderer component. About 20 minutes of work.

### Streaming

The `/api/chat` route runs the agentic loop and emits Server-Sent Events:
- `text_delta` → append to current text block
- `tool_call` → show loading spinner for that tool
- `tool_result` → replace spinner with rendered component
- `done` → mark message complete

The frontend parses SSE without a library — a simple `ReadableStream` reader + line buffer.

### Database

**DuckDB** — chosen deliberately for analytics workloads:
- Columnar storage: aggregations over millions of rows are fast
- No server process: runs embedded, zero config
- First-class SQL: `date_trunc`, `strftime`, window functions, CTEs all work
- The same DuckDB file stores both the analytics dataset and chat message history

The singleton connection uses `globalThis` to survive Next.js hot reloads.

### Persistence

Conversations and messages are stored in DuckDB tables. `messages.tool_blocks` stores the full tool input/output as JSON, enabling correct history reconstruction for both Anthropic and OpenAI message formats.

---

## Configuration

```env
AI_PROVIDER=anthropic   # or: openai
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-proj-...
DB_PATH=/app/data/analytics.duckdb
```

The provider can also be switched per-conversation in the UI without restarting.

---

## AI tools used

- **Claude Code (claude-sonnet-4-5)** — primary development tool; used for architecture planning, component generation, debugging
- **Open-source libraries:** Next.js 14, Recharts, Tailwind CSS, DuckDB Node.js bindings, Anthropic SDK, OpenAI SDK, lucide-react, framer-motion, uuid

---

## What I'd do with 6 more hours

1. **Markdown rendering** — pipe assistant text through `react-markdown` for formatted lists and headers
2. **Multi-chart messages** — allow the AI to call `render_chart` multiple times in one turn for dashboards
3. **Drill-down interactivity** — clicking a bar/pie segment triggers a follow-up query
4. **Conversation search** — full-text search over message history
5. **Export** — download chart as PNG, data as CSV
6. **Better error recovery** — if SQL fails, automatically retry with corrected SQL rather than surfacing raw errors
