"use client";

import * as React from "react";
import {
  Database,
  FileText,
  FileCode,
  FileSearch,
  Globe,
  Search,
  Upload,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";

type Doc = {
  id: string;
  name: string;
  kind: "md" | "pdf" | "code" | "url";
  tokens: number;
  chunks: number;
  updated: string;
  collection: string;
};

const docs: Doc[] = [
  { id: "d1", name: "handbook/architecture.md", kind: "md", tokens: 18420, chunks: 42, updated: "2m ago", collection: "docs" },
  { id: "d2", name: "RFC-0042-agent-loop.pdf", kind: "pdf", tokens: 9032, chunks: 22, updated: "12m ago", collection: "rfcs" },
  { id: "d3", name: "encore.dev/docs/ts", kind: "url", tokens: 25110, chunks: 71, updated: "1h ago", collection: "external" },
  { id: "d4", name: "src/agent/loop.ts", kind: "code", tokens: 3310, chunks: 9, updated: "3h ago", collection: "code" },
  { id: "d5", name: "guides/skills-spec.md", kind: "md", tokens: 7412, chunks: 17, updated: "yesterday", collection: "docs" },
];

const collections = [
  { name: "docs", count: 38, tokens: "218k" },
  { name: "rfcs", count: 12, tokens: "82k" },
  { name: "code", count: 206, tokens: "1.2M" },
  { name: "external", count: 9, tokens: "142k" },
];

const iconFor = (k: Doc["kind"]) =>
  k === "md" ? FileText : k === "pdf" ? FileText : k === "code" ? FileCode : Globe;

export default function RagPage() {
  const [q, setQ] = React.useState("agent planning loop with verification");
  return (
    <>
      <TopBar
        crumbs={[{ label: "RAG" }, { label: "Declarative Knowledge" }]}
        right={
          <Button variant="primary" size="sm">
            <Upload size={12} />
            upload
          </Button>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-[220px_1fr_340px]">
        <Panel className="border-0 border-r border-hairline rounded-none">
          <PanelHeader title="Collections" />
          <PanelBody padded={false}>
            <ul>
              {collections.map((c, i) => (
                <li
                  key={c.name}
                  className={`relative flex items-center gap-sm h-9 px-gutter hover:bg-raised cursor-pointer ${
                    i === 0 ? "bg-raised text-white" : "text-[#c4c7c8]"
                  }`}
                >
                  {i === 0 ? (
                    <span className="absolute left-0 top-1 bottom-1 w-[2px] bg-accent" />
                  ) : null}
                  <Database size={12} className="text-[#8e9192]" />
                  <span className="text-body-sm flex-1 truncate">{c.name}</span>
                  <span className="text-mono-label text-[#8e9192]">
                    {c.count}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-md px-gutter">
              <Button variant="secondary" size="sm" className="w-full">
                + new collection
              </Button>
            </div>
          </PanelBody>
        </Panel>

        <Panel className="border-0 rounded-none">
          <PanelHeader
            title="docs"
            subtitle="218k tokens · 38 documents"
            right={
              <div className="flex items-center gap-sm">
                <Button variant="ghost" size="sm">
                  <RefreshCw size={12} />
                  reindex
                </Button>
                <Button variant="ghost" size="sm">
                  <Trash2 size={12} />
                  purge
                </Button>
              </div>
            }
          />
          <div className="px-gutter py-sm border-b border-hairline flex items-center gap-sm">
            <div className="relative flex-1">
              <Search
                size={12}
                className="absolute left-sm top-1/2 -translate-y-1/2 text-[#8e9192]"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="semantic search over collection…"
                className="pl-6"
              />
            </div>
            <Chip tone="muted">top-k 5</Chip>
            <Chip tone="muted">re-ranker on</Chip>
          </div>

          <PanelBody padded={false}>
            <ul>
              {docs.map((d) => {
                const Icon = iconFor(d.kind);
                return (
                  <li
                    key={d.id}
                    className="flex items-center gap-gutter px-gutter h-10 border-b border-hairline hover:bg-raised cursor-pointer"
                  >
                    <Icon size={14} className="text-[#8e9192] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-body-sm text-[#e5e2e1] truncate font-mono">
                        {d.name}
                      </div>
                      <div className="text-mono-label text-[#8e9192]">
                        {d.collection} · {d.chunks} chunks · {d.tokens.toLocaleString()} tokens
                      </div>
                    </div>
                    <Chip tone="muted">{d.kind}</Chip>
                    <span className="text-mono-label text-[#8e9192] w-20 text-right">
                      {d.updated}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="p-gutter">
              <div className="border border-dashed border-hairline py-lg flex flex-col items-center justify-center gap-sm">
                <Upload size={16} className="text-[#8e9192]" />
                <div className="text-body-sm text-[#c4c7c8]">
                  drop files to index — markdown, pdf, source, urls
                </div>
                <div className="text-mono-label text-[#8e9192]">
                  chunker: semantic · embedder: text-embedding-3-large
                </div>
              </div>
            </div>
          </PanelBody>
        </Panel>

        <Panel className="border-0 border-l border-hairline rounded-none">
          <PanelHeader
            title="Retrieval"
            subtitle="query preview"
            right={
              <Chip tone="accent">
                <FileSearch size={10} /> top-k 5
              </Chip>
            }
          />
          <PanelBody>
            <div className="text-mono-label text-[#8e9192] mb-1">query</div>
            <div className="border border-hairline p-sm text-body-sm text-[#e5e2e1] mb-md font-mono">
              {q}
            </div>
            <ol className="space-y-sm">
              {[
                { name: "handbook/architecture.md#L120", score: 0.92 },
                { name: "RFC-0042-agent-loop.pdf · p.3", score: 0.88 },
                { name: "guides/skills-spec.md#verification", score: 0.81 },
                { name: "src/agent/loop.ts:verify()", score: 0.76 },
                { name: "encore.dev/docs/ts/services", score: 0.71 },
              ].map((r) => (
                <li
                  key={r.name}
                  className="border border-hairline p-sm hover:bg-raised cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-sm">
                    <span className="text-body-xs font-mono text-[#e5e2e1] truncate">
                      {r.name}
                    </span>
                    <Chip tone="success">{r.score.toFixed(2)}</Chip>
                  </div>
                  <div className="text-body-xs text-[#c4c7c8] mt-1 line-clamp-2">
                    …the planning loop proposes N candidate actions, ranks them
                    with a self-critic, executes the top 1, then verifies via
                    tests & lint before committing…
                  </div>
                </li>
              ))}
            </ol>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}
