"use client";

import * as React from "react";
import {
  Check,
  ChevronRight,
  CircleAlert,
  CircleDot,
  Clock,
  Hammer,
  ListChecks,
  ScanSearch,
  TerminalSquare,
} from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";

type Phase = "plan" | "execute" | "verify" | "observe";
type State = "ok" | "running" | "warn" | "error" | "pending";

export type LogEntry = {
  id: string;
  phase: Phase;
  state: State;
  title: string;
  meta?: string;
  timestamp: string;
  children?: React.ReactNode;
};

const phaseIcon: Record<Phase, React.ComponentType<{ size?: number; className?: string }>> = {
  plan: ListChecks,
  execute: Hammer,
  verify: ScanSearch,
  observe: TerminalSquare,
};

const stateDot: Record<State, string> = {
  ok: "bg-[#8ce09b]",
  running: "bg-accent animate-pulse-dot",
  warn: "bg-[#e0c48c]",
  error: "bg-error",
  pending: "bg-[#8e9192]",
};

const stateIcon: Record<State, React.ComponentType<{ size?: number; className?: string }>> = {
  ok: Check,
  running: CircleDot,
  warn: CircleAlert,
  error: CircleAlert,
  pending: Clock,
};

export function LogStream({ entries }: { entries: LogEntry[] }) {
  return (
    <ol className="font-mono text-body-xs">
      {entries.map((e) => (
        <LogItem key={e.id} entry={e} />
      ))}
    </ol>
  );
}

function LogItem({ entry }: { entry: LogEntry }) {
  const [open, setOpen] = React.useState(entry.state === "running");
  const Icon = phaseIcon[entry.phase];
  const StateIcon = stateIcon[entry.state];
  return (
    <li className="border-b border-hairline last:border-b-0 group">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "w-full flex items-center gap-sm px-gutter py-1.5 text-left",
          "hover:bg-raised transition-colors",
        )}
      >
        <ChevronRight
          size={10}
          className={cn(
            "text-[#8e9192] transition-transform",
            open && "rotate-90",
          )}
        />
        <span
          className={cn("size-1.5 shrink-0 inline-block", stateDot[entry.state])}
          aria-hidden
        />
        <Chip tone={toneForPhase(entry.phase)}>
          <Icon size={10} />
          {entry.phase}
        </Chip>
        <span className="text-[#e5e2e1] text-body-xs truncate">
          {entry.title}
        </span>
        {entry.meta ? (
          <span className="text-[#8e9192] text-mono-label truncate">
            {entry.meta}
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-sm text-mono-label text-[#8e9192] shrink-0">
          <StateIcon size={10} />
          {entry.timestamp}
        </span>
      </button>
      {open && entry.children ? (
        <div className="px-gutter pb-2 pl-10 border-l-0">
          <div className="border-l border-hairline pl-gutter py-1 text-[#c4c7c8] text-body-xs whitespace-pre-wrap">
            {entry.children}
          </div>
        </div>
      ) : null}
    </li>
  );
}

function toneForPhase(phase: Phase) {
  switch (phase) {
    case "plan":
      return "muted" as const;
    case "execute":
      return "accent" as const;
    case "verify":
      return "success" as const;
    case "observe":
      return "muted" as const;
  }
}
