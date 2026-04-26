import { ragDB } from "../db";
import type { Collection } from "../types";

interface CollectionRow {
  id: string;
  name: string;
  description: string | null;
  document_count: number | string;
  token_count: number | string;
  chunk_count: number | string;
  created_at: Date | string;
  updated_at: Date | string;
}

export async function listCollections(): Promise<Collection[]> {
  const rows = await ragDB.queryAll<CollectionRow>`
    SELECT c.id,
           c.name,
           c.description,
           COUNT(d.id) AS document_count,
           COALESCE(SUM(d.token_count), 0) AS token_count,
           COALESCE(SUM(d.chunk_count), 0) AS chunk_count,
           c.created_at,
           c.updated_at
    FROM rag_collections c
    LEFT JOIN rag_documents d ON d.collection_id = c.id
    GROUP BY c.id
    ORDER BY c.name
  `;

  return rows.map(mapCollection);
}

export async function findCollectionById(
  id: string
): Promise<Collection | undefined> {
  const rows = await ragDB.rawQueryAll<CollectionRow>(
    `SELECT c.id,
            c.name,
            c.description,
            COUNT(d.id) AS document_count,
            COALESCE(SUM(d.token_count), 0) AS token_count,
            COALESCE(SUM(d.chunk_count), 0) AS chunk_count,
            c.created_at,
            c.updated_at
     FROM rag_collections c
     LEFT JOIN rag_documents d ON d.collection_id = c.id
     WHERE c.id = $1
     GROUP BY c.id`,
    id
  );

  return rows[0] ? mapCollection(rows[0]) : undefined;
}

function mapCollection(row: CollectionRow): Collection {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    documentCount: Number(row.document_count),
    tokenCount: Number(row.token_count),
    chunkCount: Number(row.chunk_count),
    createdAt: formatDate(row.created_at),
    updatedAt: formatDate(row.updated_at),
  };
}

function formatDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
