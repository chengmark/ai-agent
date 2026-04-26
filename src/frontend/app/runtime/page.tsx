"use client";

import * as React from "react";
import { Cpu, Gauge, Save, Coins, Zap, Bug } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";

export default function RuntimePage() {
  const checkpoints = [
    { id: "c1", hash: "c04f1a2", label: "write files · page.tsx", time: "03:01:14" },
    { id: "c2", hash: "91bc004", label: "lint ok", time: "03:01:20" },
    { id: "c3", hash: "7d8f0ab", label: "tests pass (12/12)", time: "03:01:22" },
    { id: "c4", hash: "4f1c9d3", label: "git commit · wip", time: "03:01:25" },
  ];
  return (
    <>
      <TopBar
        crumbs={[{ label: "Runtime" }, { label: "State & Checkpoints" }]}
      />

      <div className="flex-1 min-h-0 grid grid-cols-3 gap-px bg-hairline">
        <Panel className="border-0 rounded-none">
          <PanelHeader title="Resources" />
          <PanelBody>
            <Meter icon={Cpu} label="cpu" value={32} />
            <Meter icon={Gauge} label="memory" value={54} />
            <Meter icon={Zap} label="throughput" value={18} />
            <Meter icon={Coins} label="token spend / min" value={71} />
          </PanelBody>
        </Panel>

        <Panel className="border-0 rounded-none">
          <PanelHeader
            title="Checkpoints"
            subtitle="restore long-running tasks"
            right={
              <Button variant="ghost" size="sm">
                <Save size={12} /> new
              </Button>
            }
          />
          <PanelBody padded={false}>
            <ul>
              {checkpoints.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-sm px-gutter h-9 border-b border-hairline hover:bg-raised"
                >
                  <span className="font-mono text-body-xs text-[#e5e2e1] w-20">
                    {c.hash}
                  </span>
                  <span className="text-body-sm text-[#c4c7c8] flex-1 truncate">
                    {c.label}
                  </span>
                  <span className="text-mono-label text-[#8e9192]">{c.time}</span>
                  <Button variant="ghost" size="sm">
                    restore
                  </Button>
                </li>
              ))}
            </ul>
          </PanelBody>
        </Panel>

        <Panel className="border-0 rounded-none">
          <PanelHeader title="Error log" />
          <PanelBody padded={false}>
            <ul className="font-mono text-body-xs">
              {[
                { sev: "warn", t: "02:58:11", msg: "retry 1/3: 429 rate limit on embedder" },
                { sev: "warn", t: "02:59:44", msg: "tool run_command: non-zero exit → reflect" },
                { sev: "error", t: "03:00:17", msg: "bubble: playwright disconnected" },
              ].map((e, i) => (
                <li
                  key={i}
                  className="flex items-start gap-sm px-gutter py-1.5 border-b border-hairline"
                >
                  <Chip tone={e.sev === "error" ? "danger" : "warn"}>
                    <Bug size={10} />
                    {e.sev}
                  </Chip>
                  <span className="text-mono-label text-[#8e9192] w-16 shrink-0">
                    {e.t}
                  </span>
                  <span className="text-[#e5e2e1]">{e.msg}</span>
                </li>
              ))}
            </ul>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

function Meter({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="mb-sm">
      <div className="flex items-center gap-sm text-body-xs mb-1">
        <Icon size={12} className="text-[#8e9192]" />
        <span className="text-[#8e9192] flex-1 font-mono">{label}</span>
        <span className="text-[#e5e2e1] font-mono">{value}%</span>
      </div>
      <div className="h-[3px] bg-hairline">
        <div className="h-full bg-accent" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
