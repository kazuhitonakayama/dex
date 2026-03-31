# dex

**Your autonomous right hand.** An OODA loop agent powered by Claude Code.

```
dex run "Fix the bug in auth.ts"
```

That's it. dex autonomously observes, orients, decides, and acts — completing the task while you focus on what matters.

## What is dex?

dex wraps [Claude Code](https://claude.ai/claude-code) into a structured **OODA loop** (Observe → Orient → Decide → Act), turning it into your autonomous right hand.

> The name comes from Latin *"dexter"* — meaning "right hand" and "skillful".

### The Philosophy

```
❌ Old way:  Think about how → Research → Plan → Design → Build → ...
✅ dex way:  "dex, do this" → Done.
```

Instead of spending time planning *how* to do something, just throw the task at dex and let it figure it out. You observe the results and give the next instruction. That's it.

## How It Works

Each task goes through a structured OODA loop:

```
Task → [Observe] → [Orient] → [Decide] → [Act] → Result
          ↑                                    |
          └──── needs another loop? ───────────┘
```

| Phase | Role | Model |
|-------|------|-------|
| **Observe** | Gather information (read files, fetch URLs, search code) | Sonnet |
| **Orient** | Analyze situation, create strategic plan | Opus |
| **Decide** | Turn plan into concrete, executable actions | Sonnet |
| **Act** | Execute the actions | Sonnet |

Each phase runs as an independent `claude -p` invocation with:
- **Minimal permissions** — Observe is read-only, Orient has no tools
- **Structured output** — JSON schema validation per phase
- **Cost control** — Budget limits per phase
- **Observability** — Every phase is logged separately

## Installation

```bash
npm install -g @dex-agent/cli
```

Or run directly:

```bash
npx @dex-agent/cli run "your task here"
```

### Prerequisites

- [Claude Code CLI](https://claude.ai/claude-code) installed and authenticated
- Node.js 18+

## Usage

```bash
# Run an OODA loop on a task
dex run "Summarize the README of this repo"

# Use a URL as input
dex run "Investigate and fix https://github.com/user/repo/issues/42"

# Limit loop iterations
dex run --max-loops 3 "Refactor the auth module"

# Use a specific model for Orient phase
dex run --orient-model sonnet "Quick analysis of this codebase"

# Set a budget per phase
dex run --budget 1.0 "Add unit tests for utils.ts"
```

### Options

```
--max-loops <number>     Maximum OODA loop iterations (default: 10)
--observe-model <model>  Model for Observe phase (default: sonnet)
--orient-model <model>   Model for Orient phase (default: opus)
--decide-model <model>   Model for Decide phase (default: sonnet)
--act-model <model>      Model for Act phase (default: sonnet)
--budget <usd>           Max budget per phase in USD
--claude-path <path>     Path to claude CLI (default: claude)
```

## Safety

dex is designed for autonomous operation with safety in mind:

- **Phase isolation** — Each OODA phase runs with minimal tool permissions
- **Read-only observation** — Observe phase cannot modify anything
- **Tool-free analysis** — Orient phase has no tool access (pure reasoning)
- **Risk assessment** — Decide phase labels actions as low/medium/high risk
- **High-risk gate** — Actions marked "high risk" are skipped in autonomous mode
- **Loop limits** — Maximum iteration count prevents runaway loops
- **Budget caps** — Per-phase cost limits prevent cost overruns

## Roadmap

- [x] `dex run` — Single OODA loop execution
- [ ] `dex queue` — File-based task queue ("just throw it in")
- [ ] `dex daemon` — 24/365 autonomous operation via launchd/cron
- [ ] `dex status` / `dex logs` — Observability and structured logging
- [ ] `dex cost` — Cost tracking and reporting
- [ ] Slack/webhook reporting
- [ ] Claude Code plugin (`/dex-run` skill)
- [ ] Approval gates for high-risk actions
- [ ] Custom hooks (pre/post phase)

## Development

```bash
git clone https://github.com/kazuhitonakayama/dex.git
cd dex
npm install
npm run dev -- run "your task"   # Run with tsx
npm run build                    # Build with tsup
npm run lint                     # Type check
npm test                         # Run tests
```

## License

MIT
