"use client";

import * as React from "react";
import {
  Brain,
  GitBranch,
  GitFork,
  Mail,
  Merge,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Split,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input, TextArea } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { cn } from "@/lib/cn";

type Strategy = {
  id: string;
  name: string;
  mode: "fork" | "worktree" | "teammate";
  description: string;
  enabled: boolean;
  recommendedFor: string[];
};

const strategies: Strategy[] = [
  {
    id: "fork-explore",
    name: "Fork Exploration",
    mode: "fork",
    description:
      "Spawn cheap context forks to compare plans, prompts, or implementation approaches before writing files.",
    enabled: true,
    recommendedFor: ["planning", "best-of-n", "prompt design"],
  },
  {
    id: "worktree-implementation",
    name: "Worktree Implementation",
    mode: "worktree",
    description:
      "Create an isolated git worktree and branch for code changes that may need review or rollback.",
    enabled: true,
    recommendedFor: ["feature work", "large refactors", "risky edits"],
  },
  {
    id: "teammate-listener",
    name: "Teammate Listener",
    mode: "teammate",
    description:
      "Keep a long-running listener on communication channels and spawn scoped agents from events.",
    enabled: false,
    recommendedFor: ["inbox triage", "alerts", "async requests"],
  },
];

const modeIcon = {
  fork: GitFork,
  worktree: GitBranch,
  teammate: Mail,
};

const modeTone = {
  fork: "accent" as const,
  worktree: "success" as const,
  teammate: "warn" as const,
};

export default function SubagentsPage() {
  const [selected, setSelected] = React.useState(strategies[0]);

  return (
    <>
      <TopBar
        crumbs={[{ label: "Subagents" }, { label: "Strategy configuration" }]}
        right={
          <div className="flex items-center gap-sm">
            <Chip tone="muted">
              <ShieldCheck size={10} /> approval-gated
            </Chip>
            <Button variant="primary" size="sm">
              save strategy
            </Button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-[320px_1fr]">
        <Panel className="border-0 border-r border-hairline rounded-none">
          <PanelHeader
            title="Strategies"
            subtitle="how subagents are spawned"
            right={
              <Button variant="ghost" size="sm">
                <Plus size={12} /> new
              </Button>
            }
          />
          <PanelBody padded={false}>
            <ul className="p-sm space-y-sm">
              {strategies.map((strategy) => {
                const Icon = modeIcon[strategy.mode];
                const active = strategy.id === selected.id;
                return (
                  <li key={strategy.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(strategy)}
                      className={cn(
                        "w-full rounded-md border p-gutter text-left transition-colors",
                        "border-hairline bg-panel hover:bg-raised",
                        active &&
                          "border-hairline-strong bg-raised shadow-[inset_2px_0_0_0_#A3A8B2]",
                      )}
                    >
                      <div className="flex items-center gap-sm">
                        <Icon size={14} className="text-outline" />
                        <span className="text-body-sm text-on-surface font-medium">
                          {strategy.name}
                        </span>
                        <Switch
                          className="ml-auto"
                          checked={strategy.enabled}
                          onCheckedChange={() => undefined}
                        />
                      </div>
                      <div className="mt-sm flex items-center gap-sm">
                        <Chip tone={modeTone[strategy.mode]}>
                          {strategy.mode}
                        </Chip>
                        <span className="text-mono-label text-outline">
                          {strategy.enabled ? "enabled" : "disabled"}
                        </span>
                      </div>
                      <p className="mt-sm text-body-xs text-on-surface-variant">
                        {strategy.description}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </PanelBody>
        </Panel>

        <Panel className="border-0 rounded-none">
          <PanelHeader
            title={selected.name}
            subtitle={`${selected.mode} strategy`}
            right={
              <Button variant="secondary" size="sm">
                <RotateCcw size={12} /> reset
              </Button>
            }
          />
          <Tabs defaultValue="spawn" className="flex-1 min-h-0 flex flex-col">
            <TabsList>
              <TabsTrigger value="spawn">
                <SlidersHorizontal size={12} className="mr-1" />
                Spawn
              </TabsTrigger>
              <TabsTrigger value="context">
                <Brain size={12} className="mr-1" />
                Context
              </TabsTrigger>
              <TabsTrigger value="merge">
                <Merge size={12} className="mr-1" />
                Merge
              </TabsTrigger>
              <TabsTrigger value="safety">
                <ShieldCheck size={12} className="mr-1" />
                Safety
              </TabsTrigger>
            </TabsList>

            <TabsContent value="spawn" className="overflow-auto">
              <PanelBody>
                <Section title="Spawn Policy">
                  <Field
                    label="Default mode"
                    control={<Input value={selected.mode} readOnly />}
                  />
                  <Field
                    label="Max concurrent subagents"
                    control={<Input defaultValue="3" />}
                  />
                  <Field
                    label="Best-of-N fanout"
                    control={<Input defaultValue="3" />}
                  />
                  <Field
                    label="Spawn when confidence below"
                    control={<Input defaultValue="0.72" />}
                  />
                  <Toggle label="Ask before spawning worktree agents" checked />
                  <Toggle label="Auto-cancel losing fork candidates" checked />
                </Section>

                <Section title="Worktree Rules">
                  <Field
                    label="Branch prefix"
                    control={<Input defaultValue="agent/" />}
                  />
                  <Field
                    label="Worktree directory"
                    control={<Input defaultValue="../.agent-worktrees/{task}" />}
                  />
                  <Toggle label="Create PR-ready branches" checked />
                  <Toggle label="Rebase before handing back" />
                  <Toggle label="Delete worktree after merge" checked />
                </Section>

                <Section title="Teammate Triggers" last>
                  <Field
                    label="Allowed sources"
                    control={<Input defaultValue="email, slack, webhook" />}
                  />
                  <Field
                    label="Spawn filter"
                    control={
                      <TextArea
                        rows={3}
                        defaultValue="Only spawn for actionable engineering requests with a clear repository, owner, and expected outcome."
                      />
                    }
                  />
                </Section>
              </PanelBody>
            </TabsContent>

            <TabsContent value="context" className="overflow-auto">
              <PanelBody>
                <Section title="Context Inheritance">
                  <Toggle label="Include parent mission summary" checked />
                  <Toggle label="Include hot short-term memory" checked />
                  <Toggle label="Include relevant RAG hits" checked />
                  <Toggle label="Include full parent transcript" />
                  <Field
                    label="Context budget per child"
                    control={<Input defaultValue="48k tokens" />}
                  />
                </Section>
                <Section title="Isolation" last>
                  <Toggle label="Separate tool output logs" checked />
                  <Toggle label="Separate checkpoints" checked />
                  <Toggle label="Write subagent memory only after merge" checked />
                </Section>
              </PanelBody>
            </TabsContent>

            <TabsContent value="merge" className="overflow-auto">
              <PanelBody>
                <Section title="Result Selection">
                  <Field
                    label="Candidate ranking"
                    control={<Input defaultValue="tests > typecheck > diff size > LLM judge" />}
                  />
                  <Toggle label="Require verification before merge" checked />
                  <Toggle label="Prefer smallest passing diff" checked />
                  <Toggle label="Allow manual winner selection" checked />
                </Section>
                <Section title="Handoff Format" last>
                  <Field
                    label="Summary template"
                    control={
                      <TextArea
                        rows={5}
                        defaultValue={`Outcome
- what changed
- verification result
- residual risks
- files touched`}
                      />
                    }
                  />
                </Section>
              </PanelBody>
            </TabsContent>

            <TabsContent value="safety" className="overflow-auto">
              <PanelBody>
                <Section title="Guardrails">
                  <Toggle label="Require approval for destructive tools" checked />
                  <Toggle label="Require approval for git push" checked />
                  <Toggle label="Block secrets in subagent prompts" checked />
                  <Toggle label="Stop all children when parent is stopped" checked />
                  <Toggle label="Escalate policy conflicts to parent" checked />
                </Section>
                <Section title="Resource Limits" last>
                  <Field
                    label="Max runtime per child"
                    control={<Input defaultValue="20 minutes" />}
                  />
                  <Field
                    label="Max tool calls per child"
                    control={<Input defaultValue="80" />}
                  />
                  <Field
                    label="Max spend per child"
                    control={<Input defaultValue="$0.50" />}
                  />
                </Section>
              </PanelBody>
            </TabsContent>
          </Tabs>
        </Panel>
      </div>
    </>
  );
}

function Section({
  title,
  children,
  last,
}: {
  title: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <section className={cn(!last && "mb-md pb-md border-b border-hairline")}>
      <div className="flex items-center gap-sm mb-gutter">
        <Split size={12} className="text-outline" />
        <span className="text-mono-label uppercase text-outline">{title}</span>
      </div>
      <div className="grid grid-cols-2 gap-gutter">{children}</div>
    </section>
  );
}

function Field({
  label,
  control,
}: {
  label: string;
  control: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-body-xs text-on-surface-variant">{label}</span>
      {control}
    </label>
  );
}

function Toggle({ label, checked }: { label: string; checked?: boolean }) {
  return (
    <label className="flex min-h-9 items-center justify-between gap-sm rounded-md border border-hairline bg-surface-container-low px-gutter">
      <span className="text-body-sm text-on-surface-variant">{label}</span>
      <Switch defaultChecked={checked} />
    </label>
  );
}
