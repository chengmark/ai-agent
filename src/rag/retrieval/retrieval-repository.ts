import { ragDB } from "../db";
import type { ChunkSummary } from "../types";
import { mapChunk } from "../document/document-repository";

interface ChunkRow {
  id: string;
  document_id: string;
  collection_id: string;
  ordinal: number;
  content: string;
  token_count: number;
  embedding_id: string;
  metadata: Record<string, unknown> | string;
}

export async function findChunksByEmbeddingIds(
  embeddingIds: string[]
): Promise<ChunkSummary[]> {
  if (embeddingIds.length === 0) {
    return [];
  }

  const placeholders = embeddingIds.map((_, index) => `$${index + 1}`).join(", ");
  const rows = await ragDB.rawQueryAll<ChunkRow>(
    `SELECT id, document_id, collection_id, ordinal, content, token_count, embedding_id, metadata
     FROM rag_chunks
     WHERE embedding_id IN (${placeholders})`,
    ...embeddingIds
  );

  return rows.map(mapChunk);
}

export async function listAllChunks(): Promise<ChunkSummary[]> {
  const rows = await ragDB.rawQueryAll<ChunkRow>(
    `SELECT id, document_id, collection_id, ordinal, content, token_count, embedding_id, metadata
     FROM rag_chunks
     ORDER BY created_at DESC`
  );

  return rows.map(mapChunk);
}
