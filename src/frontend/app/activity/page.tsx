"use client";

import * as React from "react";
import { Activity, GitCommit, GitBranch, PlayCircle } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Chip } from "@/components/ui/Chip";

type Row = {
  id: string;
  kind: "session" | "commit" | "subagent" | "skill";
  title: string;
  meta: string;
  time: string;
  outcome: "ok" | "fail" | "partial";
};

const rows: Row[] = [
  { id: "r1", kind: "session", title: "build frontend", meta: "session 0x4c9f · 6 tools · 18m", time: "03:01", outcome: "ok" },
  { id: "r2", kind: "commit", title: "feat(frontend): monolith noir scaffold", meta: "main · c04f1a2", time: "02:58", outcome: "ok" },
  { id: "r3", kind: "subagent", title: "best-of-3: prompt-rewrite", meta: "fork · 3 children", time: "02:40", outcome: "partial" },
  { id: "r4", kind: "skill", title: "grep-then-read", meta: "invoked 9×", time: "02:20", outcome: "ok" },
  { id: "r5", kind: "session", title: "debug rag flaky test", meta: "session 0x4b10 · 3 tools · 4m", time: "yesterday", outcome: "ok" },
  { id: "r6", kind: "commit", title: "fix(rag): seed rng in search_test", meta: "main · 7d8f0ab", time: "yesterday", outcome: "ok" },
];

const kindIcon = {
  session: PlayCircle,
  commit: GitCommit,
  subagent: GitBranch,
  skill: Activity,
};

const outcomeTone = {
  ok: "success" as const,
  partial: "warn" as const,
  fail: "danger" as const,
};

export default function ActivityPage() {
  return (
    <>
      <TopBar crumbs={[{ label: "Activity" }]} />
      <div className="flex-1 min-h-0">
        <Panel className="border-0 rounded-none h-full">
          <PanelHeader
            title="Recent activity"
            subtitle="sessions, commits, subagents, skills"
          />
          <PanelBody padded={false}>
            <ul>
              {rows.map((r) => {
                const Icon = kindIcon[r.kind];
                return (
                  <li
                    key={r.id}
                    className="grid grid-cols-[16px_120px_1fr_80px_80px] gap-gutter items-center px-gutter h-9 border-b border-hairline hover:bg-raised"
                  >
                    <Icon size={12} className="text-[#8e9192]" />
                    <Chip tone="muted">{r.kind}</Chip>
                    <div className="min-w-0">
                      <div className="text-body-sm text-[#e5e2e1] truncate">
                        {r.title}
                      </div>
                      <div className="text-mono-label text-[#8e9192] truncate">
                        {r.meta}
                      </div>
                    </div>
                    <Chip tone={outcomeTone[r.outcome]}>{r.outcome}</Chip>
                    <span className="text-mono-label text-[#8e9192] text-right">
                      {r.time}
                    </span>
                  </li>
                );
              })}
            </ul>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}
