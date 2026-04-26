"use client";

import * as React from "react";
import {
  Download,
  FileCode,
  FileSearch,
  FileText,
  Globe,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import {
  SnackbarStack,
  type SnackbarItem,
} from "@/components/ui/SnackbarStack";
import {
  ragClient,
  type DocumentKind,
  type DocumentSummary,
  type IndexingJob,
  type QueryResponse,
  type RAGConfig,
  type RAGStatus,
  type SimilarityResponse,
} from "@/lib/rag-client";

type SidePanelView = "retrieval" | "configuration" | "tools";
type DisplayDocument = DocumentSummary & {
  pendingJob?: IndexingJob;
};

const iconFor = (kind: DocumentKind) =>
  kind === "md" || kind === "pdf" || kind === "txt"
    ? FileText
    : kind === "code"
      ? FileCode
      : Globe;

export default function RagPage() {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = React.useState<DocumentSummary[]>([]);
  const [status, setStatus] = React.useState<RAGStatus | null>(null);
  const [q, setQ] = React.useState("agent planning loop with verification");
  const [retrieval, setRetrieval] = React.useState<QueryResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [snackbars, setSnackbars] = React.useState<SnackbarItem[]>([]);
  const [trackedJobs, setTrackedJobs] = React.useState<Record<string, string>>({});
  const [indexingJobs, setIndexingJobs] = React.useState<Record<string, IndexingJob>>({});
  const [dragActive, setDragActive] = React.useState(false);
  const [sidePanel, setSidePanel] = React.useState<SidePanelView>("retrieval");
  const [configDraft, setConfigDraft] = React.useState<RAGConfig | null>(null);
  const [similarityLeft, setSimilarityLeft] = React.useState("");
  const [similarityRight, setSimilarityRight] = React.useState("");
  const [similarityResult, setSimilarityResult] =
    React.useState<SimilarityResponse | null>(null);

  const pushSnackbar = React.useCallback((item: SnackbarItem) => {
    setSnackbars((current) => [item, ...current].slice(0, 8));
  }, []);

  const visibleDocuments = React.useMemo<DisplayDocument[]>(() => {
    const documentIds = new Set(documents.map((document) => document.id));
    const pendingDocuments = Object.values(indexingJobs)
      .filter((job) => !job.documentId || !documentIds.has(job.documentId))
      .map(jobToDisplayDocument);

    return [...pendingDocuments, ...documents];
  }, [documents, indexingJobs]);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const [nextStatus, nextDocuments] = await Promise.all([
        ragClient.status(),
        ragClient.documents(),
      ]);
      setStatus(nextStatus);
      setDocuments(nextDocuments);
    } catch (err) {
      pushSnackbar({
        id: `error-load-${Date.now()}`,
        title: "Failed to load RAG data",
        detail: errorMessage(err),
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [pushSnackbar]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  React.useEffect(() => {
    if (status?.config) {
      setConfigDraft(status.config);
    }
  }, [status?.config]);

  const runQuery = React.useCallback(async () => {
    if (!q.trim()) return;

    setBusy("query");
    try {
      setRetrieval(
        await ragClient.query({
          query: q,
          topK: status?.config.retrieval.topK,
          similarityThreshold: status?.config.retrieval.similarityThreshold,
          enableCrossEncoderReranking:
            status?.config.retrieval.enableCrossEncoderReranking,
        })
      );
    } catch (err) {
      pushSnackbar({
        id: `error-query-${Date.now()}`,
        title: "Query failed",
        detail: errorMessage(err),
        status: "error",
      });
    } finally {
      setBusy(null);
    }
  }, [pushSnackbar, q, status]);

  const runSimilarityCheck = React.useCallback(async () => {
    if (!similarityLeft.trim() || !similarityRight.trim()) return;

    setBusy("similarity");
    try {
      setSimilarityResult(
        await ragClient.similarity({
          left: similarityLeft,
          right: similarityRight,
        })
      );
    } catch (err) {
      pushSnackbar({
        id: `error-similarity-${Date.now()}`,
        title: "Similarity check failed",
        detail: errorMessage(err),
        status: "error",
      });
    } finally {
      setBusy(null);
    }
  }, [pushSnackbar, similarityLeft, similarityRight]);

  React.useEffect(() => {
    const jobIds = Object.keys(trackedJobs);
    if (!jobIds.length) return;

    let cancelled = false;
    let timeoutId: number | undefined;
    let polling = false;
    const poll = async () => {
      if (polling) return;
      polling = true;
      let shouldRefresh = false;
      try {
        await Promise.all(
          jobIds.map(async (jobId) => {
            try {
              const { job } = await ragClient.indexingJob(jobId);
              if (cancelled) return;
              setIndexingJobs((current) => ({ ...current, [jobId]: job }));
              setSnackbars((current) =>
                current.map((item) =>
                  item.id === trackedJobs[jobId] ? snackbarForJob(job) : item
                )
              );
              if (job.status === "succeeded" || job.status === "failed") {
                setTrackedJobs((current) => {
                  const next = { ...current };
                  delete next[jobId];
                  return next;
                });
                shouldRefresh = job.status === "succeeded" || shouldRefresh;
              }
            } catch (err) {
              if (cancelled) return;
              setIndexingJobs((current) => {
                const next = { ...current };
                const existing = next[jobId];
                if (existing) {
                  next[jobId] = {
                    ...existing,
                    status: "failed",
                    errorMessage: errorMessage(err),
                    updatedAt: new Date().toISOString(),
                    completedAt: new Date().toISOString(),
                  };
                }
                return next;
              });
              setSnackbars((current) =>
                current.map((item) =>
                  item.id === trackedJobs[jobId]
                    ? {
                        ...item,
                        status: "error",
                        detail: errorMessage(err),
                      }
                    : item
                )
              );
              setTrackedJobs((current) => {
                const next = { ...current };
                delete next[jobId];
                return next;
              });
            }
          })
        );
        if (shouldRefresh && !cancelled) {
          await refresh();
          setIndexingJobs((current) => {
            const next = { ...current };
            for (const [jobId, job] of Object.entries(next)) {
              if (job.status === "succeeded" || job.status === "failed") {
                delete next[jobId];
              }
            }
            return next;
          });
        }
      } finally {
        polling = false;
        if (!cancelled) {
          timeoutId = window.setTimeout(() => void poll(), 1500);
        }
      }
    };

    void poll();
    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [refresh, trackedJobs]);

  const handleFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      await handleUpload(file);
    }
  };

  const handleUpload = async (file: File) => {
    setBusy("upload");
    try {
      const content = await file.text();
      const { jobId, job } = await ragClient.startIndexing({
        name: file.name,
        content,
        contentType: file.type || "text/plain; charset=utf-8",
        sourceType: "upload",
        metadata: {
          uploadedFrom: "frontend",
          lastModified: file.lastModified,
        },
      });
      const snackbarId = `job-${jobId}`;
      const snackbar: SnackbarItem = {
        id: snackbarId,
        title: `Indexing ${file.name}`,
        detail: "Queued for the RAG corpus",
        status: "queued",
      };
      setSnackbars((current) =>
        [snackbar, ...current].slice(0, 8)
      );
      setTrackedJobs((current) => ({ ...current, [jobId]: snackbarId }));
      setIndexingJobs((current) => ({ ...current, [jobId]: job }));
    } catch (err) {
      pushSnackbar({
        id: `error-upload-${Date.now()}`,
        title: `Upload failed: ${file.name}`,
        detail: errorMessage(err),
        status: "error",
      });
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const saveConfig = React.useCallback(async () => {
    if (!configDraft) return;

    setBusy("config");
    try {
      const nextConfig = await ragClient.updateConfig({
        indexing: {
          chunking: {
            strategy: configDraft.indexing.chunking.strategy,
            fixedSize: configDraft.indexing.chunking.fixedSize,
            semantic: configDraft.indexing.chunking.semantic,
            hybrid: configDraft.indexing.chunking.hybrid,
          },
          embedding: {
            embedder: configDraft.indexing.embedding.embedder,
            dimensions: configDraft.indexing.embedding.dimensions,
          },
          vectorDB: {
            pineconeNamespace:
              configDraft.indexing.vectorDB.pineconeNamespace,
          },
        },
        retrieval: {
          topK: configDraft.retrieval.topK,
          enableCrossEncoderReranking:
            configDraft.retrieval.enableCrossEncoderReranking,
          similarityThreshold: configDraft.retrieval.similarityThreshold,
        },
      });
      setConfigDraft(nextConfig);
      setStatus((current) =>
        current
          ? {
              ...current,
              config: nextConfig,
            }
          : current
      );
      pushSnackbar({
        id: `config-save-${Date.now()}`,
        title: "RAG configuration saved",
        detail: "New indexing and retrieval requests will use these settings.",
        status: "succeeded",
      });
    } catch (err) {
      pushSnackbar({
        id: `error-config-${Date.now()}`,
        title: "Configuration save failed",
        detail: errorMessage(err),
        status: "error",
      });
    } finally {
      setBusy(null);
    }
  }, [configDraft, pushSnackbar]);

  const deleteDocumentEntry = React.useCallback(
    async (document: DisplayDocument) => {
      if (!isDeleteableDocument(document)) return;

      const deleteId = document.pendingJob?.id ?? document.id;
      setBusy(`delete:${deleteId}`);
      try {
        if (document.pendingJob) {
          await ragClient.deleteIndexingJob(document.pendingJob.id);
          setIndexingJobs((current) => {
            const next = { ...current };
            delete next[document.pendingJob!.id];
            return next;
          });
          setTrackedJobs((current) => {
            const next = { ...current };
            delete next[document.pendingJob!.id];
            return next;
          });
        } else {
          await ragClient.deleteDocument(document.id);
          setDocuments((current) =>
            current.filter((item) => item.id !== document.id)
          );
          setIndexingJobs((current) => {
            const next = { ...current };
            for (const [jobId, job] of Object.entries(next)) {
              if (job.documentId === document.id) {
                delete next[jobId];
              }
            }
            return next;
          });
        }

        pushSnackbar({
          id: `delete-${deleteId}-${Date.now()}`,
          title: `Deleted ${document.name}`,
          detail: "RAG entry and job history were removed.",
          status: "succeeded",
        });
      } catch (err) {
        pushSnackbar({
          id: `error-delete-${Date.now()}`,
          title: `Delete failed: ${document.name}`,
          detail: errorMessage(err),
          status: "error",
        });
      } finally {
        setBusy(null);
      }
    },
    [pushSnackbar]
  );

  const downloadDocument = React.useCallback(
    async (documentId: string) => {
      setBusy(`download:${documentId}`);
      try {
        const file = await ragClient.downloadDocument(documentId);
        downloadBase64File(file.name, file.contentType, file.contentBase64);
      } catch (err) {
        pushSnackbar({
          id: `error-download-${Date.now()}`,
          title: "Download failed",
          detail: errorMessage(err),
          status: "error",
        });
      } finally {
        setBusy(null);
      }
    },
    [pushSnackbar]
  );

  return (
    <>
      <TopBar
        crumbs={[{ label: "RAG" }, { label: "Declarative Knowledge" }]}
        status={busy || Object.keys(trackedJobs).length ? "running" : "idle"}
        right={
          <>
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = event.target.files;
                if (files?.length) void handleFiles(files);
              }}
            />
            <Button
              variant="primary"
              size="sm"
              disabled={busy === "upload"}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={12} />
              {busy === "upload" ? (
                <span className="text-shimmer">indexing</span>
              ) : (
                "upload"
              )}
            </Button>
          </>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_520px]">
        <Panel className="border-0 rounded-none">
          <PanelHeader
            title="Documents"
            subtitle={
              loading ? (
                <span className="text-shimmer">loading</span>
              ) : (
                `${visibleDocuments.length} documents`
              )
            }
          />

          <div className="px-gutter py-sm border-b border-hairline flex items-center gap-sm">
            <div className="relative flex-1">
              <Search
                size={12}
                className="absolute left-sm top-1/2 -translate-y-1/2 text-outline"
              />
              <Input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void runQuery();
                }}
                placeholder="semantic search over indexed documents..."
                className="pl-6"
              />
            </div>
            <Chip tone="muted">top-k {status?.config.retrieval.topK ?? "-"}</Chip>
            <Button
              variant="secondary"
              size="sm"
              disabled={!q.trim() || busy === "query"}
              onClick={() => void runQuery()}
            >
              <FileSearch size={12} />
              {busy === "query" ? (
                <span className="text-shimmer">searching</span>
              ) : (
                "search"
              )}
            </Button>
          </div>

          <PanelBody padded={false}>
            {loading ? (
              <EmptyState
                title="Loading RAG data"
                detail="Fetching indexed documents from Encore."
                shimmer
              />
            ) : visibleDocuments.length ? (
              <ul>
                {visibleDocuments.map((document) => {
                  const Icon = iconFor(document.kind);
                  const pendingJob = document.pendingJob;
                  const isActive =
                    pendingJob?.status === "queued" ||
                    pendingJob?.status === "processing";
                  const canDelete = isDeleteableDocument(document);
                  const deleteId = pendingJob?.id ?? document.id;
                  return (
                    <li
                      key={document.id}
                      className="flex items-center gap-gutter px-gutter min-h-11 py-2 border-b border-hairline hover:bg-raised"
                    >
                      <Icon size={14} className="text-outline shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-body-sm text-on-surface truncate">
                          {document.name}
                        </div>
                        <div className="text-mono-label text-outline flex items-center gap-sm">
                          <span>
                            {document.chunks} chunks · {document.tokens.toLocaleString()} tokens
                          </span>
                          {isActive ? <span className="text-shimmer">processing</span> : null}
                        </div>
                        {isActive ? <HorizontalShimmer className="mt-1 max-w-[240px]" /> : null}
                      </div>
                      <Chip tone="muted">{document.kind}</Chip>
                      <Chip tone={chipToneForStatus(pendingJob?.status ?? document.status)}>
                        {pendingJob?.status ?? document.status}
                      </Chip>
                      {canDelete ? (
                        <Button
                          variant="danger"
                          size="sm"
                          className="h-7 px-2"
                          disabled={busy === `delete:${deleteId}`}
                          onClick={() => void deleteDocumentEntry(document)}
                          aria-label={`Delete ${document.name}`}
                        >
                          <Trash2 size={12} />
                          {busy === `delete:${deleteId}` ? (
                            <span className="text-shimmer">deleting</span>
                          ) : (
                            "delete"
                          )}
                        </Button>
                      ) : null}
                      <span className="text-mono-label text-outline w-24 text-right">
                        {relativeTime(document.updatedAt)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                title="No documents indexed"
                detail="Upload a text-like document to index it into the RAG corpus."
              />
            )}

            <div className="p-gutter">
              <button
                type="button"
                disabled={busy === "upload"}
                onClick={() => fileRef.current?.click()}
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "copy";
                  setDragActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  if (event.currentTarget === event.target) {
                    setDragActive(false);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  const files = event.dataTransfer.files;
                  if (files.length) void handleFiles(files);
                }}
                className={`w-full border border-dashed rounded-md py-lg flex flex-col items-center justify-center gap-sm hover:bg-raised disabled:opacity-40 ${
                  dragActive
                    ? "border-hairline-strong bg-raised"
                    : "border-hairline"
                }`}
              >
                <Upload size={16} className="text-outline" />
                <div className="text-body-sm text-on-surface-variant">
                  drop files here or choose files to index
                </div>
                <div className="text-mono-label text-outline">
                  chunker: {status?.config.indexing.chunking.strategy ?? "-"} · embedder:{" "}
                  {status?.config.indexing.embedding.embedder ?? "-"}
                </div>
              </button>
            </div>
          </PanelBody>
        </Panel>

        <Panel className="border-0 border-l border-hairline rounded-none">
          <PanelHeader
            title={
              sidePanel === "retrieval"
                ? "Retrieval"
                : sidePanel === "configuration"
                  ? "Configuration"
                  : "Tools"
            }
            subtitle={
              sidePanel === "retrieval"
                ? retrieval
                  ? retrieval.provider
                  : "query preview"
                : sidePanel === "configuration"
                  ? "RAG settings"
                  : "similarity checker"
            }
            right={
              <>
                <Button
                  variant={sidePanel === "retrieval" ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setSidePanel("retrieval")}
                >
                  <FileSearch size={12} />
                  results
                </Button>
                <Button
                  variant={sidePanel === "tools" ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setSidePanel("tools")}
                >
                  <Wrench size={12} />
                  tools
                </Button>
                <Button
                  variant={sidePanel === "configuration" ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setSidePanel("configuration")}
                >
                  <SlidersHorizontal size={12} />
                  config
                </Button>
              </>
            }
          />
          <PanelBody>
            {sidePanel === "retrieval" ? (
              <RetrievalPanel
                query={q}
                retrieval={retrieval}
                topK={status?.config.retrieval.topK}
                onDownload={(documentId) => void downloadDocument(documentId)}
              />
            ) : sidePanel === "configuration" ? (
              <ConfigurationPanel
                config={configDraft}
                saving={busy === "config"}
                onChange={setConfigDraft}
                onSave={() => void saveConfig()}
              />
            ) : (
              <ToolsPanel
                left={similarityLeft}
                right={similarityRight}
                result={similarityResult}
                checking={busy === "similarity"}
                onLeftChange={setSimilarityLeft}
                onRightChange={setSimilarityRight}
                onCheck={() => void runSimilarityCheck()}
              />
            )}
          </PanelBody>
        </Panel>
      </div>

      <SnackbarStack
        items={snackbars}
        onDismiss={(id) =>
          setSnackbars((current) => current.filter((item) => item.id !== id))
        }
      />
    </>
  );
}

function EmptyState({
  title,
  detail,
  shimmer = false,
}: {
  title: string;
  detail: string;
  shimmer?: boolean;
}) {
  return (
    <div className="p-md text-center">
      <div className={shimmer ? "text-body-sm text-shimmer" : "text-body-sm text-on-surface"}>
        {title}
      </div>
      <div className={shimmer ? "text-body-xs text-shimmer mt-1" : "text-body-xs text-outline mt-1"}>
        {detail}
      </div>
    </div>
  );
}

function HorizontalShimmer({ className = "" }: { className?: string }) {
  return (
    <div className={`h-1 overflow-hidden rounded-full bg-base ${className}`}>
      <div className="horizontal-shimmer h-full w-full rounded-full" />
    </div>
  );
}

function jobToDisplayDocument(job: IndexingJob): DisplayDocument {
  return {
    id: job.documentId ?? job.id,
    name: job.name,
    kind: job.kind,
    sourceType: job.sourceType,
    sourceUri: job.sourceUri,
    contentType: job.contentType,
    sizeBytes: job.sizeBytes,
    tokens: 0,
    chunks: 0,
    status: job.status,
    errorMessage: job.errorMessage,
    metadata: job.metadata,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    pendingJob: job,
  };
}

function chipToneForStatus(status: string | undefined): React.ComponentProps<typeof Chip>["tone"] {
  if (status === "succeeded" || status === "indexed" || status === "stored") {
    return "success";
  }
  if (status === "failed" || status === "error") return "danger";
  if (status === "queued" || status === "processing") return "accent";
  return "muted";
}

function isDeleteableDocument(document: DisplayDocument): boolean {
  const status = document.pendingJob?.status ?? document.status;
  return status === "failed" || status === "error" || status === "indexed" || status === "stored";
}

function RetrievalPanel({
  query,
  retrieval,
  topK,
  onDownload,
}: {
  query: string;
  retrieval: QueryResponse | null;
  topK?: number;
  onDownload: (documentId: string) => void;
}) {
  const [expandedChunks, setExpandedChunks] = React.useState<Set<string>>(
    () => new Set()
  );
  const toggleExpanded = React.useCallback((chunkId: string) => {
    setExpandedChunks((current) => {
      const next = new Set(current);
      if (next.has(chunkId)) {
        next.delete(chunkId);
      } else {
        next.add(chunkId);
      }
      return next;
    });
  }, []);

  return (
    <>
      <div className="flex items-center justify-between gap-sm mb-1">
        <div className="text-mono-label text-outline">query</div>
        <Chip tone="accent">
          <FileSearch size={10} /> top-k {topK ?? "-"}
        </Chip>
      </div>
      <div className="border border-hairline rounded-md p-sm text-body-sm text-on-surface mb-md">
        {query || "Enter a semantic query"}
      </div>

      {retrieval?.warning ? (
        <div className="border border-hairline rounded-md p-sm mb-md text-body-xs text-on-surface-variant">
          {retrieval.warning}
        </div>
      ) : null}

      {retrieval?.matches.length ? (
        <ol className="space-y-sm">
          {retrieval.matches.map((match) => {
            const expanded = expandedChunks.has(match.chunkId);
            return (
              <li
                key={match.chunkId}
                className="border border-hairline rounded-md p-sm hover:bg-raised"
              >
                <div className="flex items-center justify-between gap-sm">
                  <span className="text-body-xs text-on-surface truncate">
                    {match.documentName} · chunk {match.ordinal}
                  </span>
                  <div className="flex items-center gap-xs">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2"
                      onClick={() => onDownload(match.documentId)}
                    >
                      <Download size={10} />
                      download
                    </Button>
                    <Chip tone="success">{match.score.toFixed(2)}</Chip>
                  </div>
                </div>
                <div
                  className={`text-body-xs text-on-surface-variant mt-1 ${
                    expanded ? "whitespace-pre-wrap" : "line-clamp-4"
                  }`}
                >
                  {match.content}
                </div>
                <button
                  type="button"
                  className="mt-1 text-body-xs text-accent underline decoration-accent/40 underline-offset-2 hover:text-on-surface"
                  onClick={() => toggleExpanded(match.chunkId)}
                >
                  {expanded ? "show less" : "show more"}
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState
          title="No retrieval results yet"
          detail="Run a query to retrieve relevant chunks from the RAG service."
        />
      )}
    </>
  );
}

function ToolsPanel({
  left,
  right,
  result,
  checking,
  onLeftChange,
  onRightChange,
  onCheck,
}: {
  left: string;
  right: string;
  result: SimilarityResponse | null;
  checking: boolean;
  onLeftChange: (value: string) => void;
  onRightChange: (value: string) => void;
  onCheck: () => void;
}) {
  const canCheck = left.trim().length > 0 && right.trim().length > 0;

  return (
    <div className="space-y-md">
      <div className="border border-hairline rounded-md p-sm bg-surface-container-low">
        <div className="text-body-sm text-on-surface">Similarity checker</div>
        <div className="text-body-xs text-on-surface-variant mt-1">
          Embeds both inputs with the active RAG embedder and compares them with cosine similarity.
        </div>
      </div>

      <SimilarityTextArea
        label="text A"
        value={left}
        onChange={onLeftChange}
        placeholder="Paste first text..."
      />
      <SimilarityTextArea
        label="text B"
        value={right}
        onChange={onRightChange}
        placeholder="Paste second text..."
      />

      <Button
        variant="primary"
        size="md"
        className="w-full"
        disabled={!canCheck || checking}
        onClick={onCheck}
      >
        <Wrench size={12} />
        {checking ? <span className="text-shimmer">checking</span> : "check similarity"}
      </Button>

      {result ? (
        <div className="border border-hairline rounded-md p-sm">
          <div className="flex items-center justify-between gap-sm">
            <span className="text-mono-label text-outline">cosine similarity</span>
            <Chip tone="success">{result.similarity.toFixed(4)}</Chip>
          </div>
          <div className="mt-sm h-2 overflow-hidden rounded-full bg-base">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${Math.max(0, Math.min(1, result.similarity)) * 100}%` }}
            />
          </div>
          <div className="mt-sm text-mono-label text-outline">
            {result.dimensions} dimensions · {result.embedder}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SimilarityTextArea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="block text-mono-label text-outline mb-1">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-h-32 w-full resize-y rounded-none border border-hairline bg-field p-sm text-body-sm text-on-surface outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}

function ConfigurationPanel({
  config,
  saving,
  onChange,
  onSave,
}: {
  config: RAGConfig | null;
  saving: boolean;
  onChange: React.Dispatch<React.SetStateAction<RAGConfig | null>>;
  onSave: () => void;
}) {
  const updateChunking = <K extends keyof RAGConfig["indexing"]["chunking"]>(
    key: K,
    value: RAGConfig["indexing"]["chunking"][K]
  ) => {
    onChange((current) =>
      current
        ? {
            ...current,
            indexing: {
              ...current.indexing,
              chunking: {
                ...current.indexing.chunking,
                [key]: value,
              },
            },
          }
        : current
    );
  };
  const updateFixedSizeChunking = <
    K extends keyof RAGConfig["indexing"]["chunking"]["fixedSize"],
  >(
    key: K,
    value: RAGConfig["indexing"]["chunking"]["fixedSize"][K]
  ) => {
    onChange((current) =>
      current
        ? {
            ...current,
            indexing: {
              ...current.indexing,
              chunking: {
                ...current.indexing.chunking,
                fixedSize: {
                  ...current.indexing.chunking.fixedSize,
                  [key]: value,
                },
              },
            },
          }
        : current
    );
  };
  const updateTopicChunking = <
    Strategy extends "semantic" | "hybrid",
    K extends keyof RAGConfig["indexing"]["chunking"][Strategy],
  >(
    strategy: Strategy,
    key: K,
    value: RAGConfig["indexing"]["chunking"][Strategy][K]
  ) => {
    onChange((current) =>
      current
        ? {
            ...current,
            indexing: {
              ...current.indexing,
              chunking: {
                ...current.indexing.chunking,
                [strategy]: {
                  ...current.indexing.chunking[strategy],
                  [key]: value,
                },
              },
            },
          }
        : current
    );
  };
  const updateEmbedding = <K extends keyof RAGConfig["indexing"]["embedding"]>(
    key: K,
    value: RAGConfig["indexing"]["embedding"][K]
  ) => {
    onChange((current) =>
      current
        ? {
            ...current,
            indexing: {
              ...current.indexing,
              embedding: {
                ...current.indexing.embedding,
                [key]: value,
              },
            },
          }
        : current
    );
  };
  const updateVectorDB = <K extends keyof RAGConfig["indexing"]["vectorDB"]>(
    key: K,
    value: RAGConfig["indexing"]["vectorDB"][K]
  ) => {
    onChange((current) =>
      current
        ? {
            ...current,
            indexing: {
              ...current.indexing,
              vectorDB: {
                ...current.indexing.vectorDB,
                [key]: value,
              },
            },
          }
        : current
    );
  };
  const updateRetrieval = <K extends keyof RAGConfig["retrieval"]>(
    key: K,
    value: RAGConfig["retrieval"][K]
  ) => {
    onChange((current) =>
      current
        ? {
            ...current,
            retrieval: {
              ...current.retrieval,
              [key]: value,
            },
          }
        : current
    );
  };

  if (!config) {
    return (
      <EmptyState
        title="Configuration unavailable"
        detail="Load the RAG service status before editing settings."
      />
    );
  }

  return (
    <div className="space-y-md">
      <div className="border border-hairline rounded-md p-sm bg-surface-container-low">
        <div className="text-body-xs text-on-surface-variant">
          These settings apply to new indexing and retrieval requests. Existing
          vectors should be re-indexed after changing the embedder or namespace.
        </div>
      </div>

      <div className="text-mono-label text-outline">indexing · chunking</div>
      <ConfigField label="strategy">
        <select
          value={config.indexing.chunking.strategy}
          onChange={(event) =>
            updateChunking(
              "strategy",
              event.target.value as RAGConfig["indexing"]["chunking"]["strategy"]
            )
          }
          className="h-9 w-full bg-field text-body-sm text-on-surface border border-hairline px-sm rounded-none outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        >
          <option value="semantic">semantic</option>
          <option value="fixed-size">fixed-size</option>
          <option value="hybrid">hybrid</option>
        </select>
      </ConfigField>

      {config.indexing.chunking.strategy === "fixed-size" ? (
        <FixedSizeChunkingFields
          config={config.indexing.chunking.fixedSize}
          onChange={updateFixedSizeChunking}
        />
      ) : (
        <TopicChunkingFields
          strategy={config.indexing.chunking.strategy}
          config={config.indexing.chunking[config.indexing.chunking.strategy]}
          onChange={updateTopicChunking}
        />
      )}

      <div className="text-mono-label text-outline">indexing · embedding</div>
      <ConfigField label="embedder">
        <Input
          value={config.indexing.embedding.embedder}
          onChange={(event) => updateEmbedding("embedder", event.target.value)}
          placeholder="Xenova/bge-large-en-v1.5"
        />
      </ConfigField>

      <div className="grid grid-cols-2 gap-sm">
        <ConfigField label="embedding dimensions">
          <Input
            type="number"
            min={1}
            value={config.indexing.embedding.dimensions}
            onChange={(event) =>
              updateEmbedding("dimensions", Number(event.target.value))
            }
          />
        </ConfigField>
        <ConfigField label="pinecone namespace">
          <Input
            value={config.indexing.vectorDB.pineconeNamespace}
            onChange={(event) =>
              updateVectorDB("pineconeNamespace", event.target.value)
            }
            placeholder="docs"
          />
        </ConfigField>
      </div>

      <div className="text-mono-label text-outline">retrieval</div>
      <div className="grid grid-cols-2 gap-sm">
        <ConfigField label="top-k">
          <Input
            type="number"
            min={1}
            value={config.retrieval.topK}
            onChange={(event) => updateRetrieval("topK", Number(event.target.value))}
          />
        </ConfigField>
        <ConfigField label="display threshold">
          <Input
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={config.retrieval.similarityThreshold}
            onChange={(event) =>
              updateRetrieval("similarityThreshold", Number(event.target.value))
            }
          />
        </ConfigField>
      </div>

      <label className="flex items-center justify-between gap-sm border border-hairline rounded-md p-sm">
        <span>
          <span className="block text-mono-label text-outline">
            cross-encoder reranking
          </span>
          <span className="block text-body-xs text-on-surface-variant">
            fetches extra candidates when enabled
          </span>
        </span>
        <input
          type="checkbox"
          checked={config.retrieval.enableCrossEncoderReranking}
          onChange={(event) =>
            updateRetrieval("enableCrossEncoderReranking", event.target.checked)
          }
        />
      </label>

      <div className="flex items-center justify-between gap-sm border border-hairline rounded-md p-sm">
        <div>
          <div className="text-mono-label text-outline">pinecone host</div>
          <div className="text-body-xs text-on-surface-variant">
            {config.indexing.vectorDB.pineconeHostConfigured
              ? "configured"
              : "not configured"}
          </div>
        </div>
        <Chip
          tone={
            config.indexing.vectorDB.pineconeHostConfigured ? "success" : "muted"
          }
        >
          {config.indexing.vectorDB.pineconeHostConfigured
            ? "ready"
            : "index name mode"}
        </Chip>
      </div>

      <Button
        variant="primary"
        size="md"
        className="w-full"
        disabled={saving}
        onClick={onSave}
      >
        <Save size={12} />
        {saving ? <span className="text-shimmer">saving</span> : "save config"}
      </Button>
    </div>
  );
}

function ConfigField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-mono-label text-outline mb-1">{label}</span>
      {children}
    </label>
  );
}

function FixedSizeChunkingFields({
  config,
  onChange,
}: {
  config: RAGConfig["indexing"]["chunking"]["fixedSize"];
  onChange: <K extends keyof RAGConfig["indexing"]["chunking"]["fixedSize"]>(
    key: K,
    value: RAGConfig["indexing"]["chunking"]["fixedSize"][K]
  ) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-sm">
        <ConfigField label="chunk size">
          <Input
            type="number"
            min={1}
            value={config.chunkSize}
            onChange={(event) => onChange("chunkSize", Number(event.target.value))}
          />
        </ConfigField>
        <ConfigField label="overlap">
          <Input
            type="number"
            min={0}
            value={config.overlap}
            onChange={(event) => onChange("overlap", Number(event.target.value))}
          />
          <div className="text-mono-label text-outline mt-1">
            unit: {config.overlapUnit}
          </div>
        </ConfigField>
      </div>
      <ConfigField label="similarity">
        <Input
          type="number"
          min={0}
          max={1}
          step={0.05}
          value={config.similarityThreshold}
          onChange={(event) =>
            onChange("similarityThreshold", Number(event.target.value))
          }
        />
      </ConfigField>
    </>
  );
}

function TopicChunkingFields<Strategy extends "semantic" | "hybrid">({
  strategy,
  config,
  onChange,
}: {
  strategy: Strategy;
  config: RAGConfig["indexing"]["chunking"][Strategy];
  onChange: <
    Field extends keyof RAGConfig["indexing"]["chunking"][Strategy],
  >(
    strategy: Strategy,
    key: Field,
    value: RAGConfig["indexing"]["chunking"][Strategy][Field]
  ) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-sm">
        <ConfigField label="min chunk size">
          <Input
            type="number"
            min={1}
            value={config.minChunkSize}
            onChange={(event) =>
              onChange(strategy, "minChunkSize", Number(event.target.value))
            }
          />
        </ConfigField>
        <ConfigField label="max chunk size">
          <Input
            type="number"
            min={1}
            value={config.maxChunkSize}
            onChange={(event) =>
              onChange(strategy, "maxChunkSize", Number(event.target.value))
            }
          />
        </ConfigField>
      </div>
      <div className="grid grid-cols-2 gap-sm">
        <ConfigField label="overlap">
          <Input
            type="number"
            min={0}
            value={config.overlap}
            onChange={(event) =>
              onChange(strategy, "overlap", Number(event.target.value))
            }
          />
          <div className="text-mono-label text-outline mt-1">
            unit: {config.overlapUnit}
          </div>
        </ConfigField>
        <ConfigField label="similarity">
          <Input
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={config.similarityThreshold}
            onChange={(event) =>
              onChange(
                strategy,
                "similarityThreshold",
                Number(event.target.value)
              )
            }
          />
        </ConfigField>
      </div>
    </>
  );
}

function snackbarForJob(job: IndexingJob): SnackbarItem {
  return {
    id: `job-${job.id}`,
    title: `Indexing ${job.name}`,
    detail:
      job.status === "failed"
        ? job.errorMessage ?? "Indexing failed"
        : job.status === "succeeded"
          ? "Indexed and ready for retrieval"
          : `${job.status} · ${formatBytes(job.sizeBytes)}`,
    status: job.status,
  };
}

function formatBytes(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} MB`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} KB`;
  return `${value} B`;
}

function relativeTime(value: string) {
  const then = new Date(value).getTime();
  const diffMs = Date.now() - then;
  if (!Number.isFinite(diffMs)) return "-";
  const minutes = Math.max(0, Math.round(diffMs / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function downloadBase64File(
  name: string,
  contentType: string,
  contentBase64: string
) {
  const binary = window.atob(contentBase64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const url = window.URL.createObjectURL(
    new Blob([bytes], { type: contentType || "application/octet-stream" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.URL.revokeObjectURL(url);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected error";
}
