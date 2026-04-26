export type DocumentKind = "md" | "pdf" | "code" | "url" | "txt" | "other";
export type SourceType = "upload" | "url" | "inline";
export type Chunker = "fixed" | "semantic";
export type IndexingJobStatus = "queued" | "processing" | "succeeded" | "failed";

export interface RAGConfig {
  chunker: Chunker;
  chunkSize: number;
  chunkOverlap: number;
  embedder: string;
  topK: number;
  similarityThreshold: number;
  pineconeNamespace: string;
  pineconeHostConfigured: boolean;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  documentCount: number;
  tokenCount: number;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentSummary {
  id: string;
  collectionId: string;
  collection: string;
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
  collectionId: string;
  ordinal: number;
  content: string;
  tokens: number;
  embeddingId: string;
  metadata: Record<string, unknown>;
}

export interface IndexingJob {
  id: string;
  collectionId: string;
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
  collectionId: string;
  collection: string;
  documentName: string;
  sourceUri?: string;
  ordinal: number;
  score: number;
  content: string;
  metadata: Record<string, unknown>;
}
