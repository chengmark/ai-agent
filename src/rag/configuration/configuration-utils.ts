import { APIError } from "encore.dev/api";

import type { Chunker } from "../types";
import {
  MAX_SIMILARITY_THRESHOLD,
  MIN_CHUNK_OVERLAP,
  MIN_CHUNK_SIZE,
  MIN_SIMILARITY_THRESHOLD,
  MIN_TOP_K,
} from "./configuration-constants";

interface FixedSizeChunkingUpdate {
  chunkSize?: number;
  overlap?: number;
  similarityThreshold?: number;
}

interface TopicChunkingUpdate {
  minChunkSize?: number;
  maxChunkSize?: number;
  overlap?: number;
  similarityThreshold?: number;
}

export interface UpdateConfigRequest {
  indexing?: {
    chunking?: {
      strategy?: Chunker;
      fixedSize?: FixedSizeChunkingUpdate;
      semantic?: TopicChunkingUpdate;
      hybrid?: TopicChunkingUpdate;
    };
    embedding?: {
      embedder?: string;
      dimensions?: number;
    };
    vectorDB?: {
      pineconeNamespace?: string;
    };
  };
  retrieval?: {
    topK?: number;
    enableCrossEncoderReranking?: boolean;
    similarityThreshold?: number;
  };
}

export function validateConfigUpdate(req: UpdateConfigRequest): void {
  const chunking = req.indexing?.chunking;
  const embedding = req.indexing?.embedding;
  const retrieval = req.retrieval;

  validateFixedSizeChunking(chunking?.fixedSize);
  validateTopicChunking("semantic", chunking?.semantic);
  validateTopicChunking("hybrid", chunking?.hybrid);

  if (embedding?.dimensions !== undefined && embedding.dimensions < 1) {
    throw APIError.invalidArgument("embedding dimensions must be greater than 0");
  }
  if (retrieval?.topK !== undefined && retrieval.topK < MIN_TOP_K) {
    throw APIError.invalidArgument("topK must be greater than 0");
  }
  validateSimilarity("retrieval", retrieval?.similarityThreshold);
}

function validateFixedSizeChunking(
  config: FixedSizeChunkingUpdate | undefined
): void {
  if (!config) {
    return;
  }
  if (config.chunkSize !== undefined && config.chunkSize < MIN_CHUNK_SIZE) {
    throw APIError.invalidArgument("fixed-size chunkSize must be greater than 0");
  }
  if (config.overlap !== undefined && config.overlap < MIN_CHUNK_OVERLAP) {
    throw APIError.invalidArgument("fixed-size overlap must be zero or greater");
  }
  if (
    config.chunkSize !== undefined &&
    config.overlap !== undefined &&
    config.overlap >= config.chunkSize
  ) {
    throw APIError.invalidArgument("fixed-size overlap must be smaller than chunkSize");
  }
  validateSimilarity("fixed-size", config.similarityThreshold);
}

function validateTopicChunking(
  strategy: "semantic" | "hybrid",
  config: TopicChunkingUpdate | undefined
): void {
  if (!config) {
    return;
  }
  if (config.maxChunkSize !== undefined && config.maxChunkSize < MIN_CHUNK_SIZE) {
    throw APIError.invalidArgument(`${strategy} maxChunkSize must be greater than 0`);
  }
  if (
    config.minChunkSize !== undefined &&
    config.minChunkSize < MIN_CHUNK_SIZE
  ) {
    throw APIError.invalidArgument(`${strategy} minChunkSize must be greater than 0`);
  }
  if (
    config.maxChunkSize !== undefined &&
    config.minChunkSize !== undefined &&
    config.minChunkSize > config.maxChunkSize
  ) {
    throw APIError.invalidArgument(
      `${strategy} minChunkSize must be smaller than maxChunkSize`
    );
  }
  if (config.overlap !== undefined && config.overlap < MIN_CHUNK_OVERLAP) {
    throw APIError.invalidArgument(`${strategy} overlap must be zero or greater`);
  }
  validateSimilarity(strategy, config.similarityThreshold);
}

function validateSimilarity(label: string, value: number | undefined): void {
  if (
    value !== undefined &&
    (value < MIN_SIMILARITY_THRESHOLD || value > MAX_SIMILARITY_THRESHOLD)
  ) {
    throw APIError.invalidArgument(`${label} similarityThreshold must be between 0 and 1`);
  }
}
