import { APIError } from "encore.dev/api";

import type { Chunker } from "../types";
import {
  MAX_SIMILARITY_THRESHOLD,
  MIN_CHUNK_OVERLAP,
  MIN_CHUNK_SIZE,
  MIN_SIMILARITY_THRESHOLD,
  MIN_TOP_K,
} from "./configuration-constants";

export interface UpdateConfigRequest {
  chunker?: Chunker;
  chunkSize?: number;
  chunkOverlap?: number;
  embedder?: string;
  topK?: number;
  similarityThreshold?: number;
  pineconeNamespace?: string;
}

export function validateConfigUpdate(req: UpdateConfigRequest): void {
  if (req.chunkSize !== undefined && req.chunkSize < MIN_CHUNK_SIZE) {
    throw APIError.invalidArgument("chunkSize must be greater than 0");
  }
  if (req.chunkOverlap !== undefined && req.chunkOverlap < MIN_CHUNK_OVERLAP) {
    throw APIError.invalidArgument("chunkOverlap must be zero or greater");
  }
  if (
    req.chunkSize !== undefined &&
    req.chunkOverlap !== undefined &&
    req.chunkOverlap >= req.chunkSize
  ) {
    throw APIError.invalidArgument("chunkOverlap must be smaller than chunkSize");
  }
  if (req.topK !== undefined && req.topK < MIN_TOP_K) {
    throw APIError.invalidArgument("topK must be greater than 0");
  }
  if (
    req.similarityThreshold !== undefined &&
    (req.similarityThreshold < MIN_SIMILARITY_THRESHOLD ||
      req.similarityThreshold > MAX_SIMILARITY_THRESHOLD)
  ) {
    throw APIError.invalidArgument("similarityThreshold must be between 0 and 1");
  }
}
