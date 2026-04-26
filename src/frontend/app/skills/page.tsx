"use client";

import * as React from "react";
import {
  Sparkles,
  Plus,
  Play,
  Pencil,
  FlaskConical,
  CheckCircle2,
  FileCode,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";

type Skill = {
  id: string;
  name: string;
  desc: string;
  trigger: string;
  tools: string[];
  calls: number;
  success: number;
  enabled: boolean;
  category: "dev" | "ops" | "research" | "comms";
};

const skills: Skill[] = [
  {
    id: "s1",
    name: "write-and-verify-file",
    desc: "Write a file, run lint+tsc, roll back on failure.",
    trigger: "when user asks to edit/create a file",
    tools: ["read_file", "write_file", "run_command"],
    calls: 142,
    success: 98,
    enabled: true,
    category: "dev",
  },
  {
    id: "s2",
    name: "grep-then-read",
    desc: "Locate symbols via grep, then expand reads only for matches.",
    trigger: "when asked to find/explain code",
    tools: ["grep", "read_file"],
    calls: 89,
    success: 100,
    enabled: true,
    category: "dev",
  },
  {
    id: "s3",
    name: "web-research-and-cite",
    desc: "Search web, dedupe, summarize with inline citations.",
    trigger: "questions about external/current info",
    tools: ["web_search", "web_fetch"],
    calls: 24,
    success: 92,
    enabled: true,
    category: "research",
  },
  {
    id: "s4",
    name: "release-notes",
    desc: "Summarize merged PRs into a release note draft.",
    trigger: "on /release command",
    tools: ["git_log", "write_file"],
    calls: 6,
    success: 83,
    enabled: false,
    category: "ops",
  },
  {
    id: "s5",
    name: "triage-inbox",
    desc: "Listen to mailbox, spawn subagent per actionable thread.",
    trigger: "teammate mode",
    tools: ["inbox_watch", "spawn_subagent"],
    calls: 3,
    success: 100,
    enabled: false,
    category: "comms",
  },
];

const category = {
  dev: "accent" as const,
  ops: "warn" as const,
  research: "success" as const,
  comms: "muted" as const,
};

export default function SkillsPage() {
  const [selected, setSelected] = React.useState<Skill>(skills[0]);
  return (
    <>
      <TopBar
        crumbs={[{ label: "Skills" }, { label: "Procedural Knowledge" }]}
        right={
          <Button variant="primary" size="sm">
            <Plus size={12} />
            new skill
          </Button>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-[1fr_420px]">
        <Panel className="border-0 border-r border-hairline rounded-none">
          <PanelHeader
            title="Skills"
            subtitle={`${skills.length} · ${skills.filter((s) => s.enabled).length} enabled`}
            right={<Input placeholder="filter…" className="h-7 w-48" />}
          />
          <PanelBody padded={false}>
            <table className="w-full">
              <thead className="text-mono-label uppercase text-[#8e9192]">
                <tr className="border-b border-hairline h-7">
                  <th className="text-left font-normal pl-gutter w-8"></th>
                  <th className="text-left font-normal">name</th>
                  <th className="text-left font-normal">trigger</th>
                  <th className="text-left font-normal">tools</th>
                  <th className="text-right font-normal">calls</th>
                  <th className="text-right font-normal">success</th>
                  <th className="text-right font-normal pr-gutter w-16">on</th>
                </tr>
              </thead>
              <tbody>
                {skills.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelected(s)}
                    className={`relative border-b border-hairline cursor-pointer hover:bg-raised ${
                      selected.id === s.id ? "bg-raised" : ""
                    }`}
                  >
                    <td className="pl-gutter relative">
                      {selected.id === s.id ? (
                        <span className="absolute left-0 top-1 bottom-1 w-[2px] bg-accent" />
                      ) : null}
                      <Sparkles size={12} className="text-[#8e9192]" />
                    </td>
                    <td className="py-2">
                      <div className="text-body-sm text-[#e5e2e1] font-mono">
                        {s.name}
                      </div>
                      <div className="text-mono-label text-[#8e9192] truncate max-w-[520px]">
                        {s.desc}
                      </div>
                    </td>
                    <td className="text-body-xs text-[#c4c7c8] pr-sm">
                      <Chip tone={category[s.category]}>{s.category}</Chip>{" "}
                      <span>{s.trigger}</span>
                    </td>
                    <td className="text-mono-label text-[#c4c7c8]">
                      {s.tools.join(" · ")}
                    </td>
                    <td className="text-right text-mono-label text-[#c4c7c8]">
                      {s.calls}
                    </td>
                    <td className="text-right text-mono-label">
                      <span
                        className={
                          s.success >= 95
                            ? "text-[#8ce09b]"
                            : s.success >= 85
                              ? "text-[#e0c48c]"
                              : "text-error"
                        }
                      >
                        {s.success}%
                      </span>
                    </td>
                    <td className="pr-gutter text-right">
                      <Switch defaultChecked={s.enabled} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </PanelBody>
        </Panel>

        <Panel className="border-0 rounded-none">
          <PanelHeader
            title={selected.name}
            subtitle="skill · v1.2"
            right={
              <div className="flex items-center gap-sm">
                <Button variant="ghost" size="sm">
                  <Pencil size={12} />
                  edit
                </Button>
                <Button variant="primary" size="sm">
                  <Play size={12} />
                  dry-run
                </Button>
              </div>
            }
          />
          <PanelBody>
            <Field label="description">{selected.desc}</Field>
            <Field label="trigger">
              <Chip tone={category[selected.category]}>{selected.category}</Chip>{" "}
              <span className="text-body-sm text-[#c4c7c8]">
                {selected.trigger}
              </span>
            </Field>
            <Field label="tools required">
              <div className="flex flex-wrap gap-1">
                {selected.tools.map((t) => (
                  <Chip key={t} tone="accent">
                    {t}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label="prompt snippet">
              <pre className="font-mono text-body-xs text-[#c4c7c8] bg-base border border-hairline p-sm whitespace-pre-wrap">
{`You are performing the "${selected.name}" skill.
Preconditions:
  - verify tool whitelist before invoking
  - respect context budget
Procedure:
  1. propose action
  2. execute with minimum blast radius
  3. verify via linters/tests or visual diff`}
              </pre>
            </Field>
            <Field label="evaluations" last>
              <ul className="text-body-xs space-y-1">
                <li className="flex items-center gap-sm">
                  <CheckCircle2 size={12} className="text-[#8ce09b]" />
                  <span className="font-mono text-[#c4c7c8] flex-1">
                    golden/write-file/ok
                  </span>
                  <span className="text-mono-label text-[#8e9192]">pass</span>
                </li>
                <li className="flex items-center gap-sm">
                  <CheckCircle2 size={12} className="text-[#8ce09b]" />
                  <span className="font-mono text-[#c4c7c8] flex-1">
                    regression/write-file/invalid-path
                  </span>
                  <span className="text-mono-label text-[#8e9192]">pass</span>
                </li>
                <li className="flex items-center gap-sm">
                  <FlaskConical size={12} className="text-[#e0c48c]" />
                  <span className="font-mono text-[#c4c7c8] flex-1">
                    bench/write-file/large-repo
                  </span>
                  <span className="text-mono-label text-[#8e9192]">flaky</span>
                </li>
                <li className="flex items-center gap-sm">
                  <FileCode size={12} className="text-[#8e9192]" />
                  <span className="font-mono text-[#c4c7c8] flex-1">
                    src/skills/write_and_verify_file.ts
                  </span>
                  <span className="text-mono-label text-[#8e9192]">source</span>
                </li>
              </ul>
            </Field>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

function Field({
  label,
  children,
  last,
}: {
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div className={last ? "" : "mb-md pb-md border-b border-hairline"}>
      <div className="text-mono-label uppercase text-[#8e9192] mb-1">
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}
