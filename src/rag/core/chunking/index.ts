import type { Chunker } from "../../types";
import { fixedSizeChunks } from "./fixed-size";
import { hybridChunks } from "./hybrid";
import { semanticChunks } from "./semantic";
import { estimateTokens } from "./tokens";

export interface ChunkOptions {
  indexing: {
    chunking: {
      strategy: Chunker;
      fixedSize: {
        chunkSize: number;
        overlap: number;
        similarityThreshold: number;
      };
      semantic: {
        minChunkSize: number;
        maxChunkSize: number;
        overlap: number;
        similarityThreshold: number;
      };
      hybrid: {
        minChunkSize: number;
        maxChunkSize: number;
        overlap: number;
        similarityThreshold: number;
      };
    };
    embedding: {
      embedder: string;
    };
  };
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

  const chunking = options.indexing.chunking;
  const embedding = options.indexing.embedding;
  const active = activeChunkingConfig(chunking);
  const chunks = await chunkByStrategy(normalized, {
    ...active,
    strategy: chunking.strategy,
    embedder: embedding.embedder,
  });
  const sizedChunks =
    active.minChunkSize && active.maxChunkSize
      ? mergeSmallChunks(chunks, active.minChunkSize, active.maxChunkSize)
      : chunks;

  return sizedChunks.map((content, ordinal) => ({
    ordinal,
    content,
    tokenCount: estimateTokens(content),
  }));
}

async function chunkByStrategy(
  text: string,
  options: {
    strategy: Chunker;
    chunkSize?: number;
    maxChunkSize?: number;
    minChunkSize?: number;
    overlap: number;
    embedder: string;
    similarityThreshold: number;
  }
): Promise<string[]> {
  if (options.strategy === "fixed-size") {
    return fixedSizeChunks(text, options.chunkSize ?? 1, options.overlap);
  }

  if (options.strategy === "hybrid") {
    return hybridChunks(
      text,
      options.maxChunkSize ?? 1,
      options.overlap,
      options.embedder,
      options.similarityThreshold,
      options.minChunkSize ?? 1
    );
  }

  return semanticChunks(
    text,
    options.maxChunkSize ?? 1,
    options.overlap,
    options.embedder,
    options.similarityThreshold,
    options.minChunkSize ?? 1
  );
}

function activeChunkingConfig(
  chunking: ChunkOptions["indexing"]["chunking"]
):
  | {
      chunkSize: number;
      overlap: number;
      similarityThreshold: number;
      minChunkSize?: undefined;
      maxChunkSize?: undefined;
    }
  | {
      minChunkSize: number;
      maxChunkSize: number;
      overlap: number;
      similarityThreshold: number;
      chunkSize?: undefined;
    } {
  if (chunking.strategy === "fixed-size") {
    return chunking.fixedSize;
  }

  return chunking.strategy === "semantic" ? chunking.semantic : chunking.hybrid;
}

function mergeSmallChunks(
  chunks: string[],
  minChunkSize: number,
  maxChunkSize: number
): string[] {
  const merged: string[] = [];

  for (const chunk of chunks) {
    const normalized = chunk.trim();
    if (!normalized) {
      continue;
    }

    const tokenCount = estimateTokens(normalized);
    const previous = merged[merged.length - 1];
    if (!previous || tokenCount >= minChunkSize) {
      merged.push(normalized);
      continue;
    }

    const combined = `${previous} ${normalized}`.trim();
    if (estimateTokens(combined) <= maxChunkSize) {
      merged[merged.length - 1] = combined;
      continue;
    }

    merged.push(normalized);
  }

  return merged;
}

export { fixedSizeChunks, hybridChunks, semanticChunks, estimateTokens };
