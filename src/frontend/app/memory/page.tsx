"use client";

import * as React from "react";
import {
  Clock,
  Brain,
  Trash2,
  Pin,
  PinOff,
  Hash,
  MessageSquare,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";

type Memory = {
  id: string;
  kind: "fact" | "preference" | "procedure" | "episode";
  text: string;
  tags: string[];
  pinned: boolean;
  updated: string;
};

const longTerm: Memory[] = [
  {
    id: "m1",
    kind: "fact",
    text: "Design system is Monolith Noir; enforce sharp corners, hairline borders, dark surfaces.",
    tags: ["design", "rules"],
    pinned: true,
    updated: "just now",
  },
  {
    id: "m2",
    kind: "preference",
    text: "User prefers bun over npm/pnpm for all scripts.",
    tags: ["preferences"],
    pinned: true,
    updated: "2d ago",
  },
  {
    id: "m3",
    kind: "procedure",
    text: "Before git push: run tsc and lint; require approval for push to main.",
    tags: ["git", "safety"],
    pinned: false,
    updated: "3d ago",
  },
  {
    id: "m4",
    kind: "episode",
    text: "2026-04-24: agent fixed flaky test in rag/search by seeding random.",
    tags: ["rag", "testing"],
    pinned: false,
    updated: "2d ago",
  },
  {
    id: "m5",
    kind: "fact",
    text: "Encore services live in src/<service>/ with Encore TypeScript conventions.",
    tags: ["encore", "layout"],
    pinned: false,
    updated: "yesterday",
  },
];

const shortTerm = [
  { id: "h1", role: "user", text: "read the README, create the frontend of the Agent App", t: "03:00:14" },
  { id: "h2", role: "agent", text: "Plan: 4 steps · scaffolding Next.js…", t: "03:00:15" },
  { id: "h3", role: "tool", text: "write_file src/frontend/app/page.tsx (+162)", t: "03:01:14" },
  { id: "h4", role: "verify", text: "tsc · 0 errors", t: "03:01:22" },
  { id: "h5", role: "agent", text: "Proceeding to Skills & Memory pages.", t: "03:01:24" },
];

const kindTone: Record<Memory["kind"], "accent" | "success" | "warn" | "muted"> = {
  fact: "accent",
  preference: "success",
  procedure: "warn",
  episode: "muted",
};

export default function MemoryPage() {
  return (
    <>
      <TopBar
        crumbs={[{ label: "Memory" }, { label: "Long + Short term" }]}
        right={
          <Button variant="secondary" size="sm">
            <Trash2 size={12} />
            forget
          </Button>
        }
      />

      <div className="flex-1 min-h-0 flex">
        <Panel className="flex-1 border-0 border-r border-hairline rounded-none">
          <PanelHeader
            title="Memory"
            subtitle="what the agent remembers across sessions"
          />
          <Tabs defaultValue="long" className="flex-1 min-h-0 flex flex-col">
            <div className="flex items-center border-b border-hairline bg-panel">
              <TabsList className="border-0">
                <TabsTrigger value="long">
                  <Brain size={12} className="mr-1" />
                  Long-term
                </TabsTrigger>
                <TabsTrigger value="short">
                  <Clock size={12} className="mr-1" />
                  Short-term
                </TabsTrigger>
              </TabsList>
              <div className="ml-auto flex items-center gap-sm px-gutter">
                <Input placeholder="search memories…" className="h-7 w-60" />
              </div>
            </div>

            <TabsContent value="long" className="flex-1 min-h-0 overflow-auto">
              <ul>
                {longTerm.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-start gap-gutter px-gutter py-sm border-b border-hairline hover:bg-raised"
                  >
                    <button
                      className="mt-0.5 text-[#8e9192] hover:text-white"
                      aria-label={m.pinned ? "unpin" : "pin"}
                    >
                      {m.pinned ? <Pin size={12} /> : <PinOff size={12} />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-sm mb-1">
                        <Chip tone={kindTone[m.kind]}>{m.kind}</Chip>
                        {m.tags.map((t) => (
                          <span
                            key={t}
                            className="text-mono-label text-[#8e9192]"
                          >
                            <Hash size={10} className="inline -mt-0.5" />
                            {t}
                          </span>
                        ))}
                        <span className="ml-auto text-mono-label text-[#8e9192]">
                          {m.updated}
                        </span>
                      </div>
                      <div className="text-body-sm text-[#e5e2e1]">
                        {m.text}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="short" className="flex-1 min-h-0 overflow-auto">
              <ul className="font-mono text-body-xs">
                {shortTerm.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-start gap-sm px-gutter py-1.5 border-b border-hairline hover:bg-raised"
                  >
                    <span className="text-mono-label text-[#8e9192] w-16 shrink-0">
                      {h.t}
                    </span>
                    <Chip
                      tone={
                        h.role === "user"
                          ? "accent"
                          : h.role === "agent"
                            ? "muted"
                            : h.role === "tool"
                              ? "warn"
                              : "success"
                      }
                    >
                      {h.role}
                    </Chip>
                    <span className="flex-1 text-[#e5e2e1]">{h.text}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          </Tabs>
        </Panel>

        <Panel className="w-[320px] shrink-0 border-0 rounded-none">
          <PanelHeader title="Summary" />
          <PanelBody>
            <Row label="total" value="218 items" />
            <Row label="pinned" value="12" />
            <Row label="token footprint" value="48k" />
            <Row label="last consolidation" value="12m ago" />
            <div className="h-px bg-hairline my-md" />
            <div className="text-mono-label uppercase text-[#8e9192] mb-sm">
              Heuristics DB
            </div>
            <Row label="rules of thumb" value="42" />
            <Row label="last updated" value="1h ago" />
            <Row label="conflict resolver" value="LLM-judge" />
            <div className="h-px bg-hairline my-md" />
            <div className="flex items-center gap-sm">
              <MessageSquare size={12} className="text-[#8e9192]" />
              <span className="text-mono-label text-[#8e9192]">
                consolidation runs nightly — or on /consolidate
              </span>
            </div>
            <Button variant="secondary" size="sm" className="mt-sm w-full">
              run consolidation now
            </Button>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-body-sm py-1">
      <span className="text-[#8e9192] font-mono text-body-xs">{label}</span>
      <span className="text-[#e5e2e1] font-mono text-body-xs">{value}</span>
    </div>
  );
}
