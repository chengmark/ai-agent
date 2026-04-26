"use client";

import * as React from "react";
import { ShieldAlert, X, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";

export function ApprovalCard({
  tool,
  command,
  reason,
  onApprove,
  onDeny,
  onAllowlist,
}: {
  tool: string;
  command: string;
  reason: string;
  onApprove?: () => void;
  onDeny?: () => void;
  onAllowlist?: () => void;
}) {
  return (
    <div className="border border-hairline-strong bg-panel rounded-md overflow-hidden">
      <div className="flex items-center gap-sm px-md min-h-10 border-b border-hairline bg-[#1D1A12]">
        <ShieldAlert size={14} className="text-[#EAD08E]" />
        <span className="text-body-sm text-on-surface font-medium">
          Approval required
        </span>
        <Chip tone="warn">not in whitelist</Chip>
        <span className="ml-auto text-mono-label text-outline">
          guardrail · tools.exec
        </span>
      </div>
      <div className="p-md space-y-gutter">
        <div className="flex items-center gap-sm">
          <span className="text-mono-label text-outline">tool</span>
          <Chip tone="accent">{tool}</Chip>
        </div>
        <div>
          <div className="text-mono-label text-outline mb-1">command</div>
          <pre className="font-mono text-body-xs text-on-surface bg-base border border-hairline rounded-none px-sm py-2 whitespace-pre-wrap">
            {command}
          </pre>
        </div>
        <div>
          <div className="text-mono-label text-outline mb-1">rationale</div>
          <p className="text-body-sm text-on-surface-variant">{reason}</p>
        </div>
      </div>
      <div className="flex items-center gap-sm px-md min-h-11 border-t border-hairline">
        <Button variant="ghost" size="sm" onClick={onAllowlist}>
          <Plus size={12} /> add to whitelist
        </Button>
        <div className="ml-auto flex gap-sm">
          <Button variant="secondary" size="sm" onClick={onDeny}>
            <X size={12} /> deny
          </Button>
          <Button variant="primary" size="sm" onClick={onApprove}>
            <Check size={12} /> approve & run
          </Button>
        </div>
      </div>
    </div>
  );
}
