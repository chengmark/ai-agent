"use client";

import * as React from "react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PromptInput } from "@/components/agent/PromptInput";
import { LogStream, type LogEntry } from "@/components/agent/LogStream";
import { ApprovalCard } from "@/components/agent/ApprovalCard";
import { ContextPanel } from "@/components/agent/ContextPanel";
import {
  CircleDot,
  GitBranch,
  GitFork,
  History,
  Pause,
  RefreshCw,
  Square,
  PanelRightClose,
} from "lucide-react";
import { cn } from "@/lib/cn";

type AgentSession = {
  id: string;
  name: string;
  mode: "parent" | "fork" | "worktree" | "teammate";
  status: "idle" | "running" | "paused" | "error";
  branch?: string;
  summary: string;
  events: number;
};

const agentSessions: AgentSession[] = [
  {
    id: "parent",
    name: "Parent",
    mode: "parent",
    status: "running",
    branch: "main",
    summary: "Build frontend and coordinate verification",
    events: 6,
  },
  {
    id: "fork-a",
    name: "Fork A",
    mode: "fork",
    status: "running",
    summary: "Explore friendlier agent layout variants",
    events: 4,
  },
  {
    id: "worktree-ui",
    name: "UI Worktree",
    mode: "worktree",
    status: "paused",
    branch: "feat/cursor-noir",
    summary: "Isolated UI branch with visual refinements",
    events: 9,
  },
  {
    id: "teammate-inbox",
    name: "Inbox",
    mode: "teammate",
    status: "idle",
    summary: "Watch async messages and spawn follow-up tasks",
    events: 2,
  },
];

const entries: LogEntry[] = [
  {
    id: "1",
    phase: "plan",
    state: "ok",
    title: "Decompose mission into 4 steps",
    meta: "llm · 342ms",
    timestamp: "03:01:12",
    children: (
      <>
        {`1. Scaffold Next.js app with Tailwind + Radix
2. Implement design tokens from DESIGN.md
3. Build Agent workbench: prompt, logs, approvals, context
4. Add pages for RAG, Skills, Memory, Tools, Subagents`}
      </>
    ),
  },
  {
    id: "2",
    phase: "execute",
    state: "ok",
    title: "tool: write_file · app/layout.tsx",
    meta: "+38 lines",
    timestamp: "03:01:14",
  },
  {
    id: "3",
    phase: "execute",
    state: "ok",
    title: "tool: write_file · tailwind.config.ts",
    meta: "+82 lines",
    timestamp: "03:01:15",
  },
  {
    id: "4",
    phase: "verify",
    state: "ok",
    title: "rule-based: typecheck passed",
    meta: "tsc · 1.8s · 0 errors",
    timestamp: "03:01:22",
  },
  {
    id: "5",
    phase: "execute",
    state: "running",
    title: "tool: run_command · bun install",
    meta: "shell · streaming",
    timestamp: "03:01:24",
    children: (
      <>
        {`$ bun install
Resolving dependencies...
+ next@15.1.0
+ react@19.0.0
+ tailwindcss@3.4.17
…`}
      </>
    ),
  },
  {
    id: "6",
    phase: "observe",
    state: "pending",
    title: "memory.write · procedural skill captured",
    meta: "queued",
    timestamp: "—",
  },
];

export default function AgentPage() {
  const [showContext, setShowContext] = React.useState(true);
  const [activeAgentId, setActiveAgentId] = React.useState(agentSessions[0].id);
  const activeAgent =
    agentSessions.find((agent) => agent.id === activeAgentId) ??
    agentSessions[0];
  return (
    <>
      <TopBar
        crumbs={[
          { label: "Agent" },
          { label: "session · 0x4c9f" },
          { label: activeAgent.name },
        ]}
        status={activeAgent.status}
        right={
          <div className="flex items-center gap-sm">
            <Button variant="ghost" size="sm">
              <Pause size={12} />
              pause
            </Button>
            <Button variant="ghost" size="sm">
              <Square size={12} />
              stop
            </Button>
            <Button variant="ghost" size="sm">
              <RefreshCw size={12} />
              replay
            </Button>
            <span className="h-5 w-px bg-hairline" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowContext((v) => !v)}
            >
              <PanelRightClose size={12} />
              context
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 flex flex-col border-r border-hairline">
          <Tabs defaultValue="stream" className="flex-1 min-h-0 flex flex-col">
            <AgentSessionTabs
              sessions={agentSessions}
              activeId={activeAgent.id}
              onSelect={setActiveAgentId}
            />
            <div className="flex items-stretch justify-between border-b border-hairline bg-panel">
              <TabsList className="border-0">
                <TabsTrigger value="stream">Stream</TabsTrigger>
                <TabsTrigger value="plan">Plan</TabsTrigger>
                <TabsTrigger value="files">Files</TabsTrigger>
                <TabsTrigger value="terminal">Terminal</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-sm px-gutter">
                <Chip tone="muted">
                  <History size={10} /> {activeAgent.events} events
                </Chip>
                <Chip tone="accent">{activeAgent.mode} · sse</Chip>
              </div>
            </div>

            <TabsContent value="stream" className="flex-1 min-h-0 flex flex-col">
              <div className="flex-1 min-h-0 overflow-auto">
                <div className="p-gutter space-y-gutter">
                  <ApprovalCard
                    tool="run_command"
                    command="git push origin main"
                    reason="Not allowlisted. The agent wants to publish the build output to origin. Approve to execute once; allowlist to permit future runs."
                  />
                </div>
                <LogStream entries={entries} />
              </div>
              <PromptInput />
            </TabsContent>

            <TabsContent value="plan" className="p-gutter overflow-auto">
              <PlanOutline />
            </TabsContent>

            <TabsContent value="files" className="p-gutter overflow-auto">
              <FilesTouched />
            </TabsContent>

            <TabsContent value="terminal" className="overflow-auto">
              <TerminalView />
            </TabsContent>

            <TabsContent value="preview" className="p-gutter overflow-auto">
              <PreviewEmpty />
            </TabsContent>
          </Tabs>
        </div>

        {showContext ? (
          <Panel className="w-[320px] shrink-0 border-0 border-l-0 rounded-none">
            <PanelHeader
              title="Context"
              subtitle="prompt · memory · sources"
              right={
                <span className="text-mono-label text-[#8e9192]">live</span>
              }
            />
            <PanelBody padded={false}>
              <ContextPanel />
            </PanelBody>
          </Panel>
        ) : null}
      </div>
    </>
  );
}

function AgentSessionTabs({
  sessions,
  activeId,
  onSelect,
}: {
  sessions: AgentSession[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 px-sm py-sm border-b border-hairline bg-base">
      {sessions.map((agent) => {
        const active = agent.id === activeId;
        const Icon =
          agent.mode === "worktree"
            ? GitBranch
            : agent.mode === "fork"
              ? GitFork
              : CircleDot;
        return (
          <button
            key={agent.id}
            type="button"
            onClick={() => onSelect(agent.id)}
            className={cn(
              "group min-w-[150px] max-w-[220px] rounded-md border px-sm py-sm text-left transition-colors",
              "border-transparent text-on-surface-variant hover:bg-panel hover:text-on-surface",
              active &&
                "border-hairline-strong bg-panel text-on-surface shadow-[inset_0_-2px_0_0_#A3A8B2]",
            )}
          >
            <div className="flex items-center gap-sm">
              <Icon
                size={13}
                className={cn(active ? "text-accent-soft" : "text-outline")}
              />
              <span className="truncate text-body-sm font-medium">
                {agent.name}
              </span>
              <span
                className={cn(
                  "ml-auto size-1.5 rounded-full",
                  agent.status === "running"
                    ? "bg-accent animate-pulse-dot"
                    : agent.status === "paused"
                      ? "bg-[#EAD08E]"
                      : agent.status === "error"
                        ? "bg-error"
                        : "bg-outline",
                )}
              />
            </div>
            <div className="mt-1 flex items-center gap-sm text-mono-label text-outline">
              <span>{agent.branch ?? agent.mode}</span>
              <span>·</span>
              <span className="truncate">{agent.summary}</span>
            </div>
          </button>
        );
      })}
      <Button variant="ghost" size="sm" className="ml-sm">
        + spawn
      </Button>
    </div>
  );
}

function PlanOutline() {
  const steps = [
    { k: "Scaffold Next.js + Tailwind + Radix", done: true },
    { k: "Apply Monolith Noir tokens", done: true },
    { k: "Agent workbench: stream, approvals, context", done: true },
    { k: "Secondary pages: RAG, Skills, Memory, Tools, Subagents", done: false },
    { k: "Verification: typecheck, lint, visual screenshot", done: false },
  ];
  return (
    <ol className="divide-y divide-hairline border border-hairline bg-panel">
      {steps.map((s, i) => (
        <li key={i} className="flex items-center gap-sm px-gutter h-9">
          <span className="text-mono-label text-[#8e9192] w-6">#{i + 1}</span>
          <span
            className={`size-1.5 ${s.done ? "bg-[#8ce09b]" : "bg-[#8e9192]"}`}
            aria-hidden
          />
          <span
            className={`text-body-sm ${s.done ? "text-[#e5e2e1]" : "text-[#c4c7c8]"}`}
          >
            {s.k}
          </span>
          <span className="ml-auto text-mono-label text-[#8e9192]">
            {s.done ? "done" : "pending"}
          </span>
        </li>
      ))}
    </ol>
  );
}

function FilesTouched() {
  const files = [
    { path: "src/frontend/app/page.tsx", d: "+162" },
    { path: "src/frontend/app/layout.tsx", d: "+21" },
    { path: "src/frontend/tailwind.config.ts", d: "+82" },
    { path: "src/frontend/components/agent/LogStream.tsx", d: "+118" },
    { path: "src/frontend/components/layout/Sidebar.tsx", d: "+90" },
  ];
  return (
    <table className="w-full font-mono text-body-xs">
      <thead className="text-[#8e9192] uppercase">
        <tr className="border-b border-hairline">
          <th className="text-left py-1 pr-gutter">path</th>
          <th className="text-right py-1">diff</th>
        </tr>
      </thead>
      <tbody>
        {files.map((f) => (
          <tr key={f.path} className="border-b border-hairline hover:bg-raised">
            <td className="py-1 pr-gutter text-[#e5e2e1] truncate">{f.path}</td>
            <td className="py-1 text-right text-[#8ce09b]">{f.d}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TerminalView() {
  return (
    <pre className="font-mono text-body-xs text-[#c4c7c8] p-gutter whitespace-pre-wrap">
{`$ bun install
bun install v1.3.13 (windows 10.0.26200)

 + next@15.1.0
 + react@19.0.0
 + @radix-ui/react-tabs@1.1.1
 + tailwindcss@3.4.17

 done · 412 packages installed [1.84s]

$ bun run dev
  ▲ Next.js 15.1.0
  - Local:        http://localhost:3000
  - Environments: .env

 ✓ Ready in 1.3s`}
    </pre>
  );
}

function PreviewEmpty() {
  return (
    <div className="h-full min-h-[240px] flex items-center justify-center border border-dashed border-hairline text-[#8e9192] text-body-sm">
      screenshot · awaiting first verification snapshot
    </div>
  );
}
