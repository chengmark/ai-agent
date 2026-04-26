export type DocumentKind = "md" | "pdf" | "code" | "url" | "txt" | "other";
export type SourceType = "upload" | "url" | "inline";
export type Chunker = "fixed-size" | "semantic" | "hybrid";
export type ChunkOverlapUnit = "tokens" | "sentences";
export type IndexingJobStatus = "queued" | "processing" | "succeeded" | "failed";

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

export interface ChunkSummary {
  id: string;
  documentId: string;
  ordinal: number;
  content: string;
  tokens: number;
  embeddingId: string;
  metadata: Record<string, unknown>;
}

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
