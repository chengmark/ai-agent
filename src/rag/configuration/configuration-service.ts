import { ragDB } from "../db";
import { prewarmEmbeddingModel } from "../core/embedding/embedding";
import { pineconeStatus } from "../pinecone";
import { getConfig } from "./configuration-repository";
import type { RAGConfig } from "../types";
import {
  validateConfigUpdate,
  type UpdateConfigRequest,
} from "./configuration-utils";

export interface RAGStatusResponse {
  config: RAGConfig;
  pinecone: {
    configured: boolean;
    reason?: string;
  };
}

let configuredWarmupPromise: Promise<void> | undefined;
let lastConfiguredWarmupModel: string | undefined;

export async function getRAGStatus(): Promise<RAGStatusResponse> {
  prewarmConfiguredEmbeddingModel("status-check");

  return {
    config: await getConfig(),
    pinecone: pineconeStatus(),
  };
}

export async function updateRAGConfig(
  req: UpdateConfigRequest
): Promise<RAGConfig> {
  const current = await getConfig();
  const next = {
    indexing: {
      chunking: {
        strategy:
          req.indexing?.chunking?.strategy ?? current.indexing.chunking.strategy,
        fixedSize: {
          ...current.indexing.chunking.fixedSize,
          ...req.indexing?.chunking?.fixedSize,
          overlapUnit: "tokens" as const,
        },
        semantic: {
          ...current.indexing.chunking.semantic,
          ...req.indexing?.chunking?.semantic,
          overlapUnit: "sentences" as const,
        },
        hybrid: {
          ...current.indexing.chunking.hybrid,
          ...req.indexing?.chunking?.hybrid,
          overlapUnit: "sentences" as const,
        },
      },
      embedding: {
        embedder: req.indexing?.embedding?.embedder ?? current.indexing.embedding.embedder,
        dimensions:
          req.indexing?.embedding?.dimensions ?? current.indexing.embedding.dimensions,
      },
      vectorDB: {
        pineconeNamespace:
          req.indexing?.vectorDB?.pineconeNamespace ??
          current.indexing.vectorDB.pineconeNamespace,
      },
    },
    retrieval: {
      topK: req.retrieval?.topK ?? current.retrieval.topK,
      enableCrossEncoderReranking:
        req.retrieval?.enableCrossEncoderReranking ??
        current.retrieval.enableCrossEncoderReranking,
      similarityThreshold:
        req.retrieval?.similarityThreshold ??
        current.retrieval.similarityThreshold,
    },
  };
  validateConfigUpdate(next);

  await ragDB.rawExec(
    `UPDATE rag_config
     SET chunker = $1,
         fixed_chunk_size = $2,
         fixed_chunk_overlap = $3,
         fixed_similarity_threshold = $4,
         semantic_min_chunk_size = $5,
         semantic_max_chunk_size = $6,
         semantic_overlap = $7,
         semantic_similarity_threshold = $8,
         hybrid_min_chunk_size = $9,
         hybrid_max_chunk_size = $10,
         hybrid_overlap = $11,
         hybrid_similarity_threshold = $12,
         embedder = $13,
         embedding_dimensions = $14,
         top_k = $15,
         retrieval_similarity_threshold = $16,
         enable_cross_encoder_reranking = $17,
         pinecone_namespace = $18,
         pinecone_host_configured = $19,
         updated_at = now()
     WHERE id = TRUE`,
    next.indexing.chunking.strategy,
    next.indexing.chunking.fixedSize.chunkSize,
    next.indexing.chunking.fixedSize.overlap,
    next.indexing.chunking.fixedSize.similarityThreshold,
    next.indexing.chunking.semantic.minChunkSize,
    next.indexing.chunking.semantic.maxChunkSize,
    next.indexing.chunking.semantic.overlap,
    next.indexing.chunking.semantic.similarityThreshold,
    next.indexing.chunking.hybrid.minChunkSize,
    next.indexing.chunking.hybrid.maxChunkSize,
    next.indexing.chunking.hybrid.overlap,
    next.indexing.chunking.hybrid.similarityThreshold,
    next.indexing.embedding.embedder,
    next.indexing.embedding.dimensions,
    next.retrieval.topK,
    next.retrieval.similarityThreshold,
    next.retrieval.enableCrossEncoderReranking,
    next.indexing.vectorDB.pineconeNamespace,
    pineconeStatus().configured
  );

  void prewarmEmbeddingModel(next.indexing.embedding.embedder, "config-change").catch((error) => {
    console.error("[rag:embedding]", {
      stage: "prewarm:failed",
      reason: "config-change",
      model: next.indexing.embedding.embedder,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
  });

  return getConfig();
}

function prewarmConfiguredEmbeddingModel(reason: string): void {
  if (configuredWarmupPromise) {
    return;
  }

  configuredWarmupPromise = getConfig()
    .then(async (config) => {
      if (config.indexing.embedding.embedder === lastConfiguredWarmupModel) {
        return;
      }
      await prewarmEmbeddingModel(config.indexing.embedding.embedder, reason);
      lastConfiguredWarmupModel = config.indexing.embedding.embedder;
    })
    .catch((error) => {
      console.error("[rag:embedding]", {
        stage: "prewarm:failed",
        reason,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    })
    .finally(() => {
      configuredWarmupPromise = undefined;
    });
}

prewarmConfiguredEmbeddingModel("service-startup");

export { getConfig };
export type { UpdateConfigRequest };
