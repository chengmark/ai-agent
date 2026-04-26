"use client";

import * as React from "react";
import {
  BrainCircuit,
  Boxes,
  Database,
  GitBranch,
  Package,
  ScrollText,
  Save,
} from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";

export function ContextPanel() {
  return (
    <div className="flex flex-col h-full">
      <Section title="Mission" icon={ScrollText}>
        <p className="text-body-sm text-[#c4c7c8]">
          Ship the frontend for the self-hosted agent workbench per DESIGN.md.
        </p>
        <div className="flex flex-wrap gap-1 mt-sm">
          <Chip tone="accent">active</Chip>
          <Chip tone="muted">priority: P1</Chip>
          <Chip tone="muted">deadline: +2h</Chip>
        </div>
      </Section>

      <Section title="Context budget" icon={Package}>
        <BudgetRow label="prompt" value={1842} max={200000} />
        <BudgetRow label="memory (hot)" value={5120} max={200000} />
        <BudgetRow label="rag hits" value={3200} max={200000} />
        <BudgetRow label="tool output" value={2250} max={200000} />
        <div className="flex items-center justify-between text-mono-label text-[#8e9192] pt-1 mt-sm border-t border-hairline">
          <span>total</span>
          <span className="text-[#c4c7c8]">12.4k · compressed 3×</span>
        </div>
      </Section>

      <Section title="Memory" icon={BrainCircuit}>
        <KV k="short-term" v="14 items" />
        <KV k="long-term" v="218 facts" />
        <KV k="episodic" v="6 runs" />
      </Section>

      <Section title="Sources" icon={Database}>
        <KV k="RAG · docs" v="hit 4" />
        <KV k="RAG · tickets" v="hit 1" />
        <KV k="web" v="disabled" />
      </Section>

      <Section title="Tools used" icon={Boxes}>
        <KV k="read_file" v="7" />
        <KV k="grep" v="3" />
        <KV k="run_command" v="1 pending" />
      </Section>

      <Section title="Checkpoints" icon={Save}>
        <KV k="c04f1a2" v="write files" />
        <KV k="91bc...4" v="lint ok" />
        <KV k="7d8...a" v="tests pass" />
      </Section>

      <Section title="Branch" icon={GitBranch} last>
        <KV k="worktree" v="none" />
        <KV k="branch" v="main" />
      </Section>
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
  last,
}: {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <section
      className={cn(
        "px-gutter py-sm",
        !last && "border-b border-hairline",
      )}
    >
      <div className="flex items-center gap-sm mb-sm">
        <Icon size={12} className="text-[#8e9192]" />
        <span className="text-mono-label uppercase text-[#8e9192]">{title}</span>
      </div>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between text-body-xs">
      <span className="text-[#8e9192] font-mono">{k}</span>
      <span className="text-[#e5e2e1] font-mono">{v}</span>
    </div>
  );
}

function BudgetRow({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div>
      <div className="flex items-center justify-between text-body-xs">
        <span className="text-[#8e9192] font-mono">{label}</span>
        <span className="text-[#c4c7c8] font-mono">
          {value.toLocaleString()}
        </span>
      </div>
      <div className="h-[2px] bg-hairline mt-1">
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
