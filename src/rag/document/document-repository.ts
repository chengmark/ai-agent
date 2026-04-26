import { ragDB } from "../db";
import type { ChunkSummary, DocumentKind, DocumentSummary, SourceType } from "../types";

type SQLParam =
  | string
  | number
  | boolean
  | Date
  | Buffer
  | Record<string, unknown>
  | null
  | undefined;

interface DocumentRow {
  id: string;
  collection_id: string;
  collection: string;
  name: string;
  kind: DocumentKind;
  source_type: SourceType;
  source_uri: string | null;
  content_type: string;
  size_bytes: number | string;
  token_count: number;
  chunk_count: number;
  status: string;
  error_message: string | null;
  metadata: Record<string, unknown> | string;
  created_at: Date | string;
  updated_at: Date | string;
}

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

export async function listDocuments(
  collectionId?: string,
  search?: string
): Promise<DocumentSummary[]> {
  const where: string[] = [];
  const params: SQLParam[] = [];

  if (collectionId) {
    params.push(collectionId);
    where.push(`d.collection_id = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    where.push(`d.name ILIKE $${params.length}`);
  }

  const rows = await ragDB.rawQueryAll<DocumentRow>(
    `SELECT d.id,
            d.collection_id,
            c.name AS collection,
            d.name,
            d.kind,
            d.source_type,
            d.source_uri,
            d.content_type,
            d.size_bytes,
            d.token_count,
            d.chunk_count,
            d.status,
            d.error_message,
            d.metadata,
            d.created_at,
            d.updated_at
     FROM rag_documents d
     JOIN rag_collections c ON c.id = d.collection_id
     ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY d.updated_at DESC`,
    ...params
  );

  return rows.map(mapDocument);
}

export async function getDocument(
  id: string
): Promise<DocumentSummary | undefined> {
  const rows = await ragDB.rawQueryAll<DocumentRow>(
    `SELECT d.id,
            d.collection_id,
            c.name AS collection,
            d.name,
            d.kind,
            d.source_type,
            d.source_uri,
            d.content_type,
            d.size_bytes,
            d.token_count,
            d.chunk_count,
            d.status,
            d.error_message,
            d.metadata,
            d.created_at,
            d.updated_at
     FROM rag_documents d
     JOIN rag_collections c ON c.id = d.collection_id
     WHERE d.id = $1`,
    id
  );

  return rows[0] ? mapDocument(rows[0]) : undefined;
}

export async function listChunksForDocument(
  documentId: string
): Promise<ChunkSummary[]> {
  const rows = await ragDB.rawQueryAll<ChunkRow>(
    `SELECT id, document_id, collection_id, ordinal, content, token_count, embedding_id, metadata
     FROM rag_chunks
     WHERE document_id = $1
     ORDER BY ordinal`,
    documentId
  );

  return rows.map(mapChunk);
}

export async function listChunksForCollection(
  collectionId: string
): Promise<ChunkSummary[]> {
  const rows = await ragDB.rawQueryAll<ChunkRow>(
    `SELECT id, document_id, collection_id, ordinal, content, token_count, embedding_id, metadata
     FROM rag_chunks
     WHERE collection_id = $1
     ORDER BY document_id, ordinal`,
    collectionId
  );

  return rows.map(mapChunk);
}

export function mapChunk(row: ChunkRow): ChunkSummary {
  return {
    id: row.id,
    documentId: row.document_id,
    collectionId: row.collection_id,
    ordinal: row.ordinal,
    content: row.content,
    tokens: row.token_count,
    embeddingId: row.embedding_id,
    metadata: parseJSON(row.metadata),
  };
}

function mapDocument(row: DocumentRow): DocumentSummary {
  return {
    id: row.id,
    collectionId: row.collection_id,
    collection: row.collection,
    name: row.name,
    kind: row.kind,
    sourceType: row.source_type,
    sourceUri: row.source_uri ?? undefined,
    contentType: row.content_type,
    sizeBytes: Number(row.size_bytes),
    tokens: row.token_count,
    chunks: row.chunk_count,
    status: row.status,
    errorMessage: row.error_message ?? undefined,
    metadata: parseJSON(row.metadata),
    createdAt: formatDate(row.created_at),
    updatedAt: formatDate(row.updated_at),
  };
}

function parseJSON(value: Record<string, unknown> | string): Record<string, unknown> {
  return typeof value === "string"
    ? (JSON.parse(value) as Record<string, unknown>)
    : value;
}

function formatDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
