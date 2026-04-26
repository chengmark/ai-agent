"use client";

import * as React from "react";
import {
  ShieldCheck,
  Key,
  User,
  GitCompare,
  AlertTriangle,
  RefreshCw,
  FileWarning,
  ArrowUpCircle,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Input, TextArea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Switch } from "@/components/ui/Switch";

export default function SettingsPage() {
  return (
    <>
      <TopBar
        crumbs={[{ label: "Settings" }]}
        right={
          <Button variant="primary" size="sm">
            save
          </Button>
        }
      />

      <div className="flex-1 min-h-0 overflow-auto p-gutter grid grid-cols-2 xl:grid-cols-3 gap-gutter">
        <Panel>
          <PanelHeader
            title="Identity & core rules"
            subtitle={
              <span className="flex items-center gap-1">
                <User size={10} /> prompt-construction
              </span>
            }
          />
          <PanelBody>
            <Label>Display name</Label>
            <Input defaultValue="ai-agent" className="mb-sm" />
            <Label>Persona</Label>
            <TextArea
              rows={3}
              defaultValue="Disciplined engineering agent. Terse, precise, cites sources."
              className="mb-sm"
            />
            <Label>Core rules</Label>
            <TextArea
              rows={5}
              defaultValue={`1. Never exfiltrate secrets.
2. Prefer the smallest change that satisfies the goal.
3. Always verify: tsc + lint + tests where available.
4. Ask for approval on any tool marked 'ask'.
5. Stop on guardrail trip; surface to user.`}
            />
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Context management"
            subtitle={
              <span className="flex items-center gap-1">
                <GitCompare size={10} /> compression
              </span>
            }
          />
          <PanelBody>
            <Row label="Max prompt tokens" value={<Input defaultValue="200000" className="h-7 w-32 text-right" />} />
            <Row label="Drop old tool logs after" value={<Input defaultValue="50 events" className="h-7 w-32 text-right" />} />
            <Row label="Lazy-load via grep/glob/head/tail" value={<Switch defaultChecked />} />
            <Row label="Summarize on threshold" value={<Switch defaultChecked />} />
            <Row label="RAG auto-inject" value={<Switch defaultChecked />} />
            <Row label="Self-critic before execute" value={<Switch />} />
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Verification loops"
            subtitle={
              <span className="flex items-center gap-1">
                <RefreshCw size={10} /> rule + visual + llm-judge
              </span>
            }
          />
          <PanelBody>
            <Row label="tsc --noEmit" value={<Switch defaultChecked />} />
            <Row label="lint" value={<Switch defaultChecked />} />
            <Row label="tests" value={<Switch defaultChecked />} />
            <Row label="Playwright screenshot" value={<Switch defaultChecked />} />
            <Row label="LLM-judge verdict" value={<Switch defaultChecked />} />
            <Row label="Max retries" value={<Input defaultValue="3" className="h-7 w-20 text-right" />} />
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Error handling"
            subtitle={
              <span className="flex items-center gap-1">
                <AlertTriangle size={10} /> policies
              </span>
            }
          />
          <PanelBody>
            <Row label="Transient · retry with backoff" value={<Switch defaultChecked />} />
            <Row label="LLM-recoverable · reflect + retry" value={<Switch defaultChecked />} />
            <Row label="User-fixable · interrupt" value={<Switch defaultChecked />} />
            <Row label="Unexpected · bubble to user" value={<Switch defaultChecked />} />
            <div className="mt-sm text-mono-label text-[#8e9192] flex items-center gap-sm">
              <FileWarning size={10} /> errors written to logs/errors.ndjson
            </div>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Security & guardrails"
            subtitle={
              <span className="flex items-center gap-1">
                <ShieldCheck size={10} /> input/output tripwires
              </span>
            }
          />
          <PanelBody>
            <Row label="Halt on secret-leak tripwire" value={<Switch defaultChecked />} />
            <Row label="Halt on prompt-injection marker" value={<Switch defaultChecked />} />
            <Row label="Halt on PII in outputs" value={<Switch defaultChecked />} />
            <Row label="Force approval for git push" value={<Switch defaultChecked />} />
            <Row label="Force approval for destructive fs ops" value={<Switch defaultChecked />} />
            <div className="flex flex-wrap gap-1 mt-sm">
              <Chip tone="success">guardrails: on</Chip>
              <Chip tone="accent">cmd allowlist</Chip>
              <Chip tone="muted">tool allowlist</Chip>
              <Chip tone="warn">approval rate 18%</Chip>
            </div>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Models & keys"
            subtitle={
              <span className="flex items-center gap-1">
                <Key size={10} /> providers
              </span>
            }
          />
          <PanelBody>
            <Label>Planner model</Label>
            <Input defaultValue="openai/gpt-5.5-medium" className="mb-sm" />
            <Label>Executor model</Label>
            <Input defaultValue="anthropic/claude-4.6-sonnet" className="mb-sm" />
            <Label>Embedder</Label>
            <Input defaultValue="text-embedding-3-large" className="mb-sm" />
            <Label>API keys</Label>
            <Input type="password" defaultValue="sk-••••••••••••••" className="mb-sm" />
            <Button variant="secondary" size="sm">
              <ArrowUpCircle size={12} />
              test connection
            </Button>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-mono-label uppercase text-[#8e9192] mb-1 mt-sm first:mt-0">
      {children}
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-sm py-1.5 border-b border-hairline last:border-b-0">
      <span className="text-body-sm text-[#c4c7c8]">{label}</span>
      <div className="shrink-0">{value}</div>
    </div>
  );
}
