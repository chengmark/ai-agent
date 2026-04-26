import type { Chunker } from "../../types";
import { fixedSizeChunks } from "./fixed-size";
import { semanticChunks } from "./semantic";
import { estimateTokens } from "./tokens";

interface ChunkOptions {
  chunker: Chunker;
  chunkSize: number;
  chunkOverlap: number;
  embedder: string;
  similarityThreshold: number;
  minChunkSize?: number;
}

export interface TextChunk {
  ordinal: number;
  content: string;
  tokenCount: number;
}

export async function chunkText(
  text: string,
  options: ChunkOptions
): Promise<TextChunk[]> {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return [];
  }

  const chunks =
    options.chunker === "fixed"
      ? fixedSizeChunks(normalized, options.chunkSize, options.chunkOverlap)
      : await semanticChunks(
          normalized,
          options.chunkSize,
          options.chunkOverlap,
          options.embedder,
          options.similarityThreshold,
          options.minChunkSize ?? Math.max(1, Math.floor(options.chunkSize * 0.25))
        );

  return chunks.map((content, ordinal) => ({
    ordinal,
    content,
    tokenCount: estimateTokens(content),
  }));
}

export { fixedSizeChunks, semanticChunks, estimateTokens };
