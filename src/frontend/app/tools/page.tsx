"use client";

import * as React from "react";
import {
  Folder,
  Search,
  TerminalSquare,
  Globe,
  Code2,
  GitBranch,
  ShieldCheck,
  Lock,
  AlertTriangle,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Switch } from "@/components/ui/Switch";

type Policy = "allow" | "ask" | "deny";

type Tool = {
  id: string;
  name: string;
  desc: string;
  policy: Policy;
  calls: number;
  enabled: boolean;
};

type Category = {
  id: string;
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tools: Tool[];
};

const categories: Category[] = [
  {
    id: "file",
    title: "File Operations",
    icon: Folder,
    tools: [
      { id: "read_file", name: "read_file", desc: "Read a file (offset/limit).", policy: "allow", calls: 412, enabled: true },
      { id: "write_file", name: "write_file", desc: "Write or overwrite a file.", policy: "ask", calls: 98, enabled: true },
      { id: "edit_file", name: "edit_file", desc: "Apply targeted edits.", policy: "ask", calls: 132, enabled: true },
      { id: "delete_file", name: "delete_file", desc: "Remove a file.", policy: "deny", calls: 0, enabled: false },
    ],
  },
  {
    id: "search",
    title: "Search",
    icon: Search,
    tools: [
      { id: "grep", name: "grep", desc: "Ripgrep over the workspace.", policy: "allow", calls: 301, enabled: true },
      { id: "glob", name: "glob", desc: "Find files by pattern.", policy: "allow", calls: 88, enabled: true },
      { id: "semantic_search", name: "semantic_search", desc: "Vector search via RAG.", policy: "allow", calls: 44, enabled: true },
    ],
  },
  {
    id: "exec",
    title: "Execution",
    icon: TerminalSquare,
    tools: [
      { id: "run_command", name: "run_command", desc: "Run a shell command.", policy: "ask", calls: 71, enabled: true },
      { id: "background_job", name: "background_job", desc: "Long-running background task.", policy: "ask", calls: 6, enabled: true },
      { id: "kill_process", name: "kill_process", desc: "Terminate a process.", policy: "deny", calls: 0, enabled: false },
    ],
  },
  {
    id: "web",
    title: "Web Access",
    icon: Globe,
    tools: [
      { id: "web_search", name: "web_search", desc: "Search the web.", policy: "allow", calls: 14, enabled: true },
      { id: "web_fetch", name: "web_fetch", desc: "Fetch a URL as markdown.", policy: "ask", calls: 9, enabled: true },
    ],
  },
  {
    id: "code",
    title: "Code Intelligence",
    icon: Code2,
    tools: [
      { id: "lsp_definition", name: "lsp_definition", desc: "Go-to-definition via LSP.", policy: "allow", calls: 33, enabled: true },
      { id: "lsp_references", name: "lsp_references", desc: "Find references.", policy: "allow", calls: 22, enabled: true },
      { id: "ast_query", name: "ast_query", desc: "Tree-sitter query.", policy: "allow", calls: 8, enabled: true },
    ],
  },
  {
    id: "subagent",
    title: "Subagent Spawning",
    icon: GitBranch,
    tools: [
      { id: "spawn_fork", name: "spawn_fork", desc: "Copy context, isolated subagent.", policy: "ask", calls: 4, enabled: true },
      { id: "spawn_worktree", name: "spawn_worktree", desc: "Git worktree + branch.", policy: "ask", calls: 1, enabled: true },
      { id: "spawn_teammate", name: "spawn_teammate", desc: "Listener on channels.", policy: "deny", calls: 0, enabled: false },
    ],
  },
];

const policyTone = {
  allow: "success" as const,
  ask: "warn" as const,
  deny: "danger" as const,
};

const policyLabel = { allow: "allow", ask: "ask", deny: "deny" };

export default function ToolsPage() {
  return (
    <>
      <TopBar
        crumbs={[{ label: "Tools" }, { label: "Policies & Whitelist" }]}
        right={
          <div className="flex items-center gap-sm">
            <Chip tone="accent">
              <ShieldCheck size={10} />
              guardrails: on
            </Chip>
            <Button variant="secondary" size="sm">
              <Lock size={12} />
              lock whitelist
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 overflow-auto">
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-px bg-hairline">
          {categories.map((c) => {
            const Icon = c.icon;
            return (
              <Panel
                key={c.id}
                className="border-0 rounded-none"
                tone="panel"
              >
                <PanelHeader
                  title={
                    <span className="flex items-center gap-sm">
                      <Icon size={14} className="text-[#8e9192]" />
                      {c.title}
                    </span>
                  }
                  subtitle={`${c.tools.length} tools`}
                />
                <PanelBody padded={false}>
                  <ul>
                    {c.tools.map((t) => (
                      <li
                        key={t.id}
                        className="flex items-center gap-gutter px-gutter h-10 border-b border-hairline last:border-b-0 hover:bg-raised"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-mono text-body-sm text-[#e5e2e1] truncate">
                            {t.name}
                          </div>
                          <div className="text-mono-label text-[#8e9192] truncate">
                            {t.desc}
                          </div>
                        </div>
                        <Chip tone={policyTone[t.policy]}>
                          {policyLabel[t.policy]}
                        </Chip>
                        <span className="text-mono-label text-[#8e9192] w-12 text-right">
                          {t.calls}
                        </span>
                        <Switch defaultChecked={t.enabled} />
                      </li>
                    ))}
                  </ul>
                </PanelBody>
              </Panel>
            );
          })}
        </div>

        <div className="p-gutter">
          <div className="border border-hairline bg-panel p-gutter">
            <div className="flex items-center gap-sm mb-sm">
              <AlertTriangle size={12} className="text-[#e0c48c]" />
              <span className="text-body-sm text-[#e5e2e1] font-medium">
                Command allowlist
              </span>
              <Chip tone="muted">exec-policy</Chip>
              <div className="ml-auto text-mono-label text-[#8e9192]">
                12 entries
              </div>
            </div>
            <div className="font-mono text-body-xs text-[#c4c7c8] grid grid-cols-2 gap-y-1 gap-x-lg">
              <span>bun install</span>
              <span>bun run dev</span>
              <span>bun run build</span>
              <span>bun test</span>
              <span>git status</span>
              <span>git add *</span>
              <span>git commit -m</span>
              <span>pnpm lint</span>
              <span>tsc --noEmit</span>
              <span>next lint</span>
              <span>rg --fixed-strings</span>
              <span className="text-error">git push origin main</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
