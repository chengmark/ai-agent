"use client";

import * as React from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Ban,
  Lock,
  Fingerprint,
  History,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Chip } from "@/components/ui/Chip";

type Event = {
  id: string;
  severity: "info" | "warn" | "error";
  source: string;
  summary: string;
  time: string;
};

const events: Event[] = [
  { id: "e1", severity: "warn", source: "input-guard", summary: "prompt injection pattern in pasted URL — stripped", time: "03:00:41" },
  { id: "e2", severity: "info", source: "exec-policy", summary: "approval granted: bun install", time: "03:01:14" },
  { id: "e3", severity: "error", source: "output-guard", summary: "blocked: output contained raw API key pattern", time: "02:58:02" },
  { id: "e4", severity: "warn", source: "tool-allowlist", summary: "denied: kill_process not allowed", time: "02:47:10" },
  { id: "e5", severity: "info", source: "approval", summary: "user denied: git push origin main", time: "02:40:22" },
];

const sevTone = {
  info: "muted" as const,
  warn: "warn" as const,
  error: "danger" as const,
};

export default function SecurityPage() {
  return (
    <>
      <TopBar
        crumbs={[{ label: "Security" }, { label: "Guardrails" }]}
        right={<Chip tone="success"><ShieldCheck size={10} /> all tripwires armed</Chip>}
      />

      <div className="flex-1 min-h-0 grid grid-cols-[1fr_320px]">
        <Panel className="border-0 border-r border-hairline rounded-none">
          <PanelHeader title="Tripwire events" subtitle={`${events.length} in last 24h`} />
          <PanelBody padded={false}>
            <ul>
              {events.map((e) => (
                <li
                  key={e.id}
                  className="grid grid-cols-[90px_110px_1fr_80px] gap-gutter items-center px-gutter h-9 border-b border-hairline hover:bg-raised"
                >
                  <Chip tone={sevTone[e.severity]}>
                    {e.severity === "error" ? <ShieldAlert size={10} /> : e.severity === "warn" ? <ShieldAlert size={10} /> : <ShieldCheck size={10} />}
                    {e.severity}
                  </Chip>
                  <span className="font-mono text-body-xs text-[#c4c7c8]">
                    {e.source}
                  </span>
                  <span className="text-body-sm text-[#e5e2e1] truncate">
                    {e.summary}
                  </span>
                  <span className="text-mono-label text-[#8e9192] text-right">
                    {e.time}
                  </span>
                </li>
              ))}
            </ul>
          </PanelBody>
        </Panel>

        <Panel className="border-0 rounded-none">
          <PanelHeader title="Posture" />
          <PanelBody>
            <Stat icon={ShieldCheck} label="guardrails armed" value="5 / 5" tone="success" />
            <Stat icon={Lock} label="command allowlist" value="12 entries" />
            <Stat icon={Ban} label="blocked last 24h" value="3" tone="danger" />
            <Stat icon={Fingerprint} label="session fingerprint" value="0x4c9f2b" />
            <Stat icon={History} label="audit log retained" value="30 days" />
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  tone?: "success" | "danger";
}) {
  return (
    <div className="flex items-center gap-sm py-1.5 border-b border-hairline last:border-b-0">
      <Icon size={12} className="text-[#8e9192]" />
      <span className="text-body-sm text-[#c4c7c8] flex-1">{label}</span>
      <span
        className={`text-mono-label ${
          tone === "success"
            ? "text-[#8ce09b]"
            : tone === "danger"
              ? "text-error"
              : "text-[#e5e2e1]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
