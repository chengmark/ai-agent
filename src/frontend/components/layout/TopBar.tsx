"use client";

import * as React from "react";
import { ChevronRight, Search, Command } from "lucide-react";
import { Kbd } from "@/components/ui/Kbd";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";

type Crumb = { label: string; href?: string };

export function TopBar({
  crumbs,
  status = "idle",
  right,
}: {
  crumbs: Crumb[];
  status?: "idle" | "running" | "paused" | "error";
  right?: React.ReactNode;
}) {
  return (
    <header className="h-12 shrink-0 border-b border-hairline bg-panel flex items-stretch">
      <div className="flex items-center gap-sm px-gutter min-w-0">
        {crumbs.map((c, i) => (
          <React.Fragment key={`${c.label}-${i}`}>
            {i > 0 ? (
              <ChevronRight size={12} className="text-outline" />
            ) : null}
            <span
              className={cn(
                "text-body-sm truncate",
                i === crumbs.length - 1
                  ? "text-on-surface"
                  : "text-outline hover:text-on-surface",
              )}
            >
              {c.label}
            </span>
          </React.Fragment>
        ))}
      </div>

      <div className="flex-1 flex items-center justify-center px-gutter">
        <button
          type="button"
          className={cn(
            "flex items-center gap-sm h-9 w-full max-w-[480px] px-gutter rounded-none",
            "border border-hairline bg-field text-outline text-body-sm",
            "hover:border-hairline-strong hover:text-on-surface-variant transition-colors",
          )}
        >
          <Search size={12} />
          <span className="flex-1 text-left">
            Jump to… prompt, memory, tool, skill
          </span>
          <span className="flex items-center gap-1">
            <Kbd>
              <Command size={10} />
            </Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      <div className="flex items-center gap-sm px-gutter">
        <StatusPill status={status} />
        {right}
      </div>
    </header>
  );
}

function StatusPill({ status }: { status: "idle" | "running" | "paused" | "error" }) {
  const map = {
    idle: { tone: "muted" as const, label: "ready", dot: "bg-outline" },
    running: { tone: "accent" as const, label: "running", dot: "bg-accent" },
    paused: { tone: "warn" as const, label: "paused", dot: "bg-[#EAD08E]" },
    error: { tone: "danger" as const, label: "error", dot: "bg-error" },
  }[status];
  return (
    <Chip tone={map.tone}>
      <span
        className={cn("size-1.5 inline-block mr-1", map.dot, status === "running" && "animate-pulse-dot")}
      />
      <span className={cn(status === "running" && "text-shimmer")}>
        {map.label}
      </span>
    </Chip>
  );
}
