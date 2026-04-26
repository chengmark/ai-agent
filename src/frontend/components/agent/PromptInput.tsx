"use client";

import * as React from "react";
import { ArrowUp, Paperclip, GitBranch, Sparkles, Command } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Kbd } from "@/components/ui/Kbd";
import { cn } from "@/lib/cn";

export function PromptInput({
  onSubmit,
}: {
  onSubmit?: (value: string) => void;
}) {
  const [value, setValue] = React.useState("");
  const ref = React.useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    if (!value.trim()) return;
    onSubmit?.(value);
    setValue("");
  };

  return (
    <div className="border-t border-hairline bg-panel">
      <div className="flex items-center gap-sm px-gutter min-h-10 border-b border-hairline">
        <Chip tone="muted">
          <GitBranch size={10} /> main
        </Chip>
        <Chip tone="accent">
          <Sparkles size={10} /> plan + execute + verify
        </Chip>
        <Chip tone="muted">subagent: fork</Chip>
        <div className="ml-auto flex items-center gap-sm text-mono-label text-outline">
          <span>ctx 12.4k / 200k</span>
          <span className="h-[10px] w-[1px] bg-hairline" />
          <span>tokens $0.02</span>
        </div>
      </div>

      <div className="px-md py-md">
        <div
          className={cn(
            "flex items-end gap-sm border border-hairline bg-field rounded-md",
            "focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-colors",
          )}
        >
          <button
            type="button"
            className="h-10 w-10 shrink-0 text-outline hover:text-on-surface flex items-center justify-center"
            aria-label="Attach"
          >
            <Paperclip size={14} />
          </button>
          <textarea
            ref={ref}
            rows={2}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="What should the agent help you accomplish?"
            className={cn(
              "flex-1 bg-transparent outline-none resize-none py-sm pr-sm",
              "text-body-sm text-on-surface placeholder:text-outline",
              "min-h-[72px] max-h-[220px]",
            )}
          />
          <div className="flex items-center gap-sm pr-sm pb-sm">
            <div className="hidden md:flex items-center gap-1 text-mono-label text-outline">
              <Kbd>
                <Command size={10} />
              </Kbd>
              <Kbd>↵</Kbd>
            </div>
            <Button variant="primary" size="sm" onClick={submit}>
              Run <ArrowUp size={12} className="ml-1" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-sm mt-sm">
          <Button variant="ghost" size="sm">
            + skill
          </Button>
          <Button variant="ghost" size="sm">
            + RAG source
          </Button>
          <Button variant="ghost" size="sm">
            + tool policy
          </Button>
          <div className="ml-auto text-mono-label text-outline">
            autoscroll on · verify: lint, test, screenshot
          </div>
        </div>
      </div>
    </div>
  );
}
