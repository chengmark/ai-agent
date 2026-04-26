import { ragDB } from "../db";
import type { Chunker, RAGConfig } from "../types";

interface ConfigRow {
  chunker: "fixed" | Chunker;
  fixed_chunk_size: number;
  fixed_chunk_overlap: number;
  fixed_similarity_threshold: number;
  semantic_min_chunk_size: number;
  semantic_max_chunk_size: number;
  semantic_overlap: number;
  semantic_similarity_threshold: number;
  hybrid_min_chunk_size: number;
  hybrid_max_chunk_size: number;
  hybrid_overlap: number;
  hybrid_similarity_threshold: number;
  embedder: string;
  embedding_dimensions: number;
  top_k: number;
  retrieval_similarity_threshold: number;
  enable_cross_encoder_reranking: boolean;
  pinecone_namespace: string;
  pinecone_host_configured: boolean;
}

export async function getConfig(): Promise<RAGConfig> {
  const row = await ragDB.queryRow<ConfigRow>`
    SELECT chunker,
           fixed_chunk_size, fixed_chunk_overlap, fixed_similarity_threshold,
           semantic_min_chunk_size, semantic_max_chunk_size, semantic_overlap,
           semantic_similarity_threshold, hybrid_min_chunk_size,
           hybrid_max_chunk_size, hybrid_overlap, hybrid_similarity_threshold,
           embedder, embedding_dimensions, top_k,
           retrieval_similarity_threshold, enable_cross_encoder_reranking,
           pinecone_namespace, pinecone_host_configured
    FROM rag_config
    WHERE id = TRUE
  `;

  if (!row) {
    throw new Error("RAG config has not been initialized");
  }

  return {
    indexing: {
      chunking: {
        strategy: normalizeChunker(row.chunker),
        fixedSize: {
          chunkSize: row.fixed_chunk_size,
          overlap: row.fixed_chunk_overlap,
          overlapUnit: "tokens",
          similarityThreshold: row.fixed_similarity_threshold,
        },
        semantic: {
          minChunkSize: row.semantic_min_chunk_size,
          maxChunkSize: row.semantic_max_chunk_size,
          overlap: row.semantic_overlap,
          overlapUnit: "sentences",
          similarityThreshold: row.semantic_similarity_threshold,
        },
        hybrid: {
          minChunkSize: row.hybrid_min_chunk_size,
          maxChunkSize: row.hybrid_max_chunk_size,
          overlap: row.hybrid_overlap,
          overlapUnit: "sentences",
          similarityThreshold: row.hybrid_similarity_threshold,
        },
      },
      embedding: {
        embedder: row.embedder,
        dimensions: row.embedding_dimensions,
      },
      vectorDB: {
        pineconeNamespace: row.pinecone_namespace,
        pineconeHostConfigured: row.pinecone_host_configured,
      },
    },
    retrieval: {
      topK: row.top_k,
      enableCrossEncoderReranking: row.enable_cross_encoder_reranking,
      similarityThreshold: row.retrieval_similarity_threshold,
    },
  };
}

function normalizeChunker(chunker: "fixed" | Chunker): Chunker {
  return chunker === "fixed" ? "fixed-size" : chunker;
}
