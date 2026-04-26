export type DocumentKind = "md" | "pdf" | "code" | "url" | "txt" | "other";
export type SourceType = "upload" | "url" | "inline";
export type Chunker = "fixed-size" | "semantic" | "hybrid";
export type ChunkOverlapUnit = "tokens" | "sentences";

export interface FixedSizeChunkingConfig {
  chunkSize: number;
  overlap: number;
  overlapUnit: "tokens";
  similarityThreshold: number;
}

export interface TopicChunkingConfig {
  minChunkSize: number;
  maxChunkSize: number;
  overlap: number;
  overlapUnit: "sentences";
  similarityThreshold: number;
}

export interface RAGConfig {
  indexing: {
    chunking: {
      strategy: Chunker;
      fixedSize: FixedSizeChunkingConfig;
      semantic: TopicChunkingConfig;
      hybrid: TopicChunkingConfig;
    };
    embedding: {
      embedder: string;
      dimensions: number;
    };
    vectorDB: {
      pineconeNamespace: string;
      pineconeHostConfigured: boolean;
    };
  };
  retrieval: {
    topK: number;
    enableCrossEncoderReranking: boolean;
    similarityThreshold: number;
  };
}

export interface RAGStatus {
  config: RAGConfig;
  pinecone: {
    configured: boolean;
    reason?: string;
  };
}

export interface DocumentSummary {
  id: string;
  name: string;
  kind: DocumentKind;
  sourceType: SourceType;
  sourceUri?: string;
  contentType: string;
  sizeBytes: number;
  tokens: number;
  chunks: number;
  status: string;
  errorMessage?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export type IndexingJobStatus =
  | "queued"
  | "processing"
  | "succeeded"
  | "failed";

export interface IndexingJob {
  id: string;
  documentId?: string;
  name: string;
  kind: DocumentKind;
  sourceType: SourceType;
  sourceUri?: string;
  contentType: string;
  sizeBytes: number;
  status: IndexingJobStatus;
  errorMessage?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface RetrievalMatch {
  chunkId: string;
  documentId: string;
  documentName: string;
  documentDownloadUrl: string;
  sourceUri?: string;
  ordinal: number;
  score: number;
  content: string;
  metadata: Record<string, unknown>;
}

export interface QueryResponse {
  matches: RetrievalMatch[];
  provider: "pinecone" | "local";
  warning?: string;
}

export interface SimilarityResponse {
  similarity: number;
  embedder: string;
  dimensions: number;
}

export interface DownloadDocumentResponse {
  name: string;
  contentType: string;
  contentBase64: string;
}

export interface IndexDocumentInput {
  name: string;
  content?: string;
  contentType?: string;
  kind?: DocumentKind;
  sourceType?: SourceType;
  sourceUri?: string;
  metadata?: Record<string, unknown>;
}

export type UpdateRAGConfigInput = Partial<
  Omit<RAGConfig, "indexing"> & {
    indexing: {
      chunking?: {
        strategy?: Chunker;
        fixedSize?: Partial<FixedSizeChunkingConfig>;
        semantic?: Partial<TopicChunkingConfig>;
        hybrid?: Partial<TopicChunkingConfig>;
      };
      embedding?: Partial<RAGConfig["indexing"]["embedding"]>;
      vectorDB?: Pick<RAGConfig["indexing"]["vectorDB"], "pineconeNamespace">;
    };
  }
>;

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `RAG request failed with ${response.status}`);
  }

  return (await response.json()) as T;
}

export const ragClient = {
  status: () => request<RAGStatus>("/rag/status"),

  documents: async (params?: { q?: string }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);

    const suffix = query.size ? `?${query.toString()}` : "";
    const response = await request<{ documents: DocumentSummary[] }>(
      `/rag/documents${suffix}`
    );
    return response.documents;
  },

  deleteDocument: (documentId: string) =>
    request<{ deleted: boolean }>(`/rag/documents/${documentId}`, {
      method: "DELETE",
    }),

  startIndexing: (input: IndexDocumentInput) =>
    request<{ jobId: string; job: IndexingJob }>(
      "/rag/indexing",
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    ),

  indexingJob: (jobId: string) =>
    request<{ job: IndexingJob }>(`/rag/indexing/jobs/${jobId}`),

  deleteIndexingJob: (jobId: string) =>
    request<{ deleted: boolean }>(`/rag/indexing/jobs/${jobId}`, {
      method: "DELETE",
    }),

  query: (input: {
    query: string;
    topK?: number;
    similarityThreshold?: number;
    enableCrossEncoderReranking?: boolean;
  }) =>
    request<QueryResponse>("/rag/query", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  similarity: (input: { left: string; right: string }) =>
    request<SimilarityResponse>("/rag/similarity", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  downloadDocument: (documentId: string) =>
    request<DownloadDocumentResponse>(
      `/rag/documents/${encodeURIComponent(documentId)}/download`
    ),

  updateConfig: (input: UpdateRAGConfigInput) =>
    request<RAGConfig>("/rag/config", {
      method: "PUT",
      body: JSON.stringify(input),
    }),
};
