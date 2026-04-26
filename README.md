# ai-agent

## Overview
Self AI Agent system

### Components
- Agent
    - provide prompt input
    - display planning and execution and verification logs
    - ask for approval on actions not in whitelist
- RAG
    - for uploading declarative knowledge for the AI agent
    - allows semantic querying from the declarative knowledge DB to get highest semantic match documents
- Tool
    - 6 main types of tools (file operations, search, execution, web access, code intelligence, and subagent spawning)
- Skill
    - UI to manage skills of the AI agent
- Memory
    - Contains long and short term memorise
- Context Management
    - compression strategy before sending to LLM
        - removing old logs etc.
        - dynamically load data by e.g., grep, glob, head, tail etc.
- Prompt Construction
    - agents identity, core rules
    - collect memory as experience
    - get mission progress from converation history
    - get latest requirement from user's new prompt
- Output Parsing
    - determine whether the LLM outputs a tool calling instructions
    - if not tool calling, then outputs the answer to user
- State Management
    - state checkpoints to restore long running tasks 
    - e.g., git commit / write to local files
- Error Handling
    - transient(retry with backoff)
    - LLM-recoverable(return error as ToolMessage so the model can adjust)
    - user-fixable(interrupt for human input)
    - unexpected(bubble up for debugging)
- Verification loops
    - rule based verification (tests, linters, type checks)
    - visual feedback (screenshots via Playwright for UI tasks)
    - LLM to judge verification result
- Subagent orchestration
    - fork mode (copy all parent's context)
    - worktree mode (git worktree and branching)
    - teammate mode (listen to emails / any other communication channels to trigger)
- Security
    - input/output guardrails, halts the agent when tripwire triggered
    - command, tools, whitelisting


## Tech Stack
### General
- bun
### Frontend
- Next.js
- tailwindcss
- radix.ui
### Backend services
- Encore


## Structure
```
.
├── src/                   # Core source code
│   ├── frontend/          # Web UI
│   ├── rag/               # RAG Encore service
│   ├── agent/             # Agent Encore service
│   └── other services TBC
├── DESIGN.md              # UI Design system
├── package.json
├── tsconfig.json
└── bun.lock
```

## AI Agent Knowledge
- Declarative Knowledge -> RAG system
- Procedural Knowledge -> Skill system
- Heuristic Knowledge ("rules of thumb") -> DB first then search
- Contextual Knowledge -> environment(time?), session data


*keep in mind that DESIGN.md is adjustable*