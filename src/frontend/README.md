# ai-agent · frontend

The workbench UI for the self-hosted AI agent. Built with Next.js 15 (app router),
Tailwind CSS, and Radix primitives. Styled with the **Monolith Noir Soft** design system
defined in `../../DESIGN.md`.

## Pages

| Route          | Purpose                                                                     |
| -------------- | --------------------------------------------------------------------------- |
| `/`            | Agent workbench: prompt input, plan/execute/verify stream, approvals, context |
| `/rag`         | Declarative knowledge: upload, indexing, semantic search preview            |
| `/skills`      | Procedural knowledge: manage skills, triggers, tools, evaluations            |
| `/memory`      | Long-term & short-term memory, heuristics DB                                 |
| `/tools`       | Tool inventory grouped by 6 categories, policies, command allowlist          |
| `/subagents`   | Fork / worktree / teammate orchestration                                    |
| `/security`    | Tripwire events, allowlists, session posture                                 |
| `/runtime`     | Checkpoints, resource meters, error log                                      |
| `/activity`    | Cross-cutting audit of sessions, commits, subagents, skills                  |
| `/settings`    | Identity, rules, context, verification, errors, guardrails, models           |

## Dev

```bash
bun install
bun run dev        # http://localhost:3000
bun run typecheck
bun run build
```

Set the Encore API base URL for local RAG integration:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Design tokens

The Monolith Noir Soft palette, typography scale and spacing rhythm from `DESIGN.md`
are mirrored in `tailwind.config.ts`. Key invariants:

- **Corners:** 6px for buttons, inputs and chips; 8px for standalone panels.
- **Elevation:** tonal layering (`#101116` → `#16171D` → `#22252E`) with minimal shadow.
- **Separation:** 1px hairline borders (`#2C2F3A`), stronger (`#454A5A`) for approval surfaces.
- **Accent:** `#7C9CFF` reserved for active states, focus rings, progress.
- **Density:** 4px base unit with more generous decision/form surfaces; 13px body text.
