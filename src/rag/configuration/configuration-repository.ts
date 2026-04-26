import { ragDB } from "../db";
import type { RAGConfig } from "../types";

interface ConfigRow {
  chunker: "fixed" | "semantic";
  chunk_size: number;
  chunk_overlap: number;
  embedder: string;
  top_k: number;
  similarity_threshold: number;
  pinecone_namespace: string;
  pinecone_host_configured: boolean;
}

export async function getConfig(): Promise<RAGConfig> {
  const row = await ragDB.queryRow<ConfigRow>`
    SELECT chunker, chunk_size, chunk_overlap, embedder, top_k,
           similarity_threshold, pinecone_namespace, pinecone_host_configured
    FROM rag_config
    WHERE id = TRUE
  `;

  if (!row) {
    throw new Error("RAG config has not been initialized");
  }

  return {
    chunker: row.chunker,
    chunkSize: row.chunk_size,
    chunkOverlap: row.chunk_overlap,
    embedder: row.embedder,
    topK: row.top_k,
    similarityThreshold: row.similarity_threshold,
    pineconeNamespace: row.pinecone_namespace,
    pineconeHostConfigured: row.pinecone_host_configured,
  };
}
