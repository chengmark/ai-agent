import type { ChunkSummary, RetrievalMatch } from "../types";
import { DEFAULT_LOCAL_TOKEN_MIN_LENGTH } from "./retrieval-constants";

export function joinVectorMatches(
  matches: { id: string; score: number }[],
  chunks: ChunkSummary[],
  threshold: number
): RetrievalMatch[] {
  const scoreById = new Map(matches.map((match) => [match.id, match.score]));
  return chunks
    .map((chunk) => toRetrievalMatch(chunk, scoreById.get(chunk.embeddingId) ?? 0))
    .filter((match) => match.score >= threshold)
    .sort((a, b) => b.score - a.score);
}

export function localLexicalMatches(
  query: string,
  chunks: ChunkSummary[],
  topK: number,
  threshold: number
): RetrievalMatch[] {
  const queryTokens = tokenize(query);

  return chunks
    .map((chunk) => {
      const chunkTokens = tokenize(chunk.content);
      const shared = [...queryTokens].filter((token) => chunkTokens.has(token)).length;
      const score =
        queryTokens.size === 0 ? 0 : Math.min(1, shared / queryTokens.size);
      return toRetrievalMatch(chunk, score);
    })
    .filter((match) => match.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

function toRetrievalMatch(chunk: ChunkSummary, score: number): RetrievalMatch {
  return {
    chunkId: chunk.id,
    documentId: chunk.documentId,
    collectionId: chunk.collectionId,
    collection: stringMetadata(chunk.metadata.collectionName),
    documentName: stringMetadata(chunk.metadata.documentName),
    sourceUri: optionalStringMetadata(chunk.metadata.sourceUri),
    ordinal: chunk.ordinal,
    score,
    content: chunk.content,
    metadata: chunk.metadata,
  };
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9_]+/)
      .map((token) => token.trim())
      .filter((token) => token.length >= DEFAULT_LOCAL_TOKEN_MIN_LENGTH)
  );
}

function stringMetadata(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function optionalStringMetadata(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
