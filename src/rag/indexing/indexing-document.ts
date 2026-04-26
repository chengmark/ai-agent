import { randomUUID } from "node:crypto";
import { APIError } from "encore.dev/api";

import { chunkText, estimateTokens } from "../core/chunking";
import { embedTexts } from "../core/embedding";
import { loadDocument } from "../core/loader";
import { getConfig } from "../configuration/configuration-repository";
import { getDocument, listChunksForDocument } from "../document/document-repository";
import { ragDB } from "../db";
import { deleteVectors, upsertVectors } from "../pinecone";
import { documents as documentsBucket } from "../storage";
import type { ChunkSummary, DocumentKind, DocumentSummary, SourceType } from "../types";
import {
  decodeContent,
  inferContentType,
  inferKind,
  parseMetadata,
  safeObjectName,
  type IndexDocumentInput,
} from "./indexing-utils";

export type { IndexDocumentInput } from "./indexing-utils";

export interface IndexDocumentResult {
  document: DocumentSummary;
  indexedInPinecone: boolean;
  warning?: string;
}

export async function indexDocument(
  input: IndexDocumentInput
): Promise<IndexDocumentResult> {
  const content = decodeContent(input);
  if (!content.trim()) {
    throw APIError.invalidArgument("document content is required");
  }

  const collection = await ragDB.queryRow<{ id: string; name: string }>`
    SELECT id, name FROM rag_collections WHERE id = ${input.collectionId}
  `;
  if (!collection) {
    throw APIError.notFound("collection not found");
  }

  const config = await getConfig();
  const documentId = `doc_${randomUUID()}`;
  const objectKey = `documents/${documentId}/${safeObjectName(input.name)}`;
  const contentType = input.contentType ?? inferContentType(input.name);
  const kind = input.kind ?? inferKind(input.name, input.sourceUri);
  const sourceType = input.sourceType ?? (input.sourceUri ? "url" : "inline");
  const metadata = input.metadata ?? {};
  const loaded = await loadDocument({
    name: input.name,
    kind,
    contentType,
    data: Buffer.from(content, "utf8"),
  });
  const loadedMetadata = {
    ...metadata,
    loader: loaded.metadata,
  };
  const textChunks = await chunkText(loaded.text, config);
  const tokenCount = estimateTokens(loaded.text);

  await documentsBucket.upload(objectKey, Buffer.from(content, "utf8"), {
    contentType,
  });

  await ragDB.rawExec(
    `INSERT INTO rag_documents (
       id, collection_id, name, kind, source_type, source_uri, object_key,
       content_type, size_bytes, token_count, chunk_count, status, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'indexing', $12::jsonb)`,
    documentId,
    input.collectionId,
    input.name,
    kind,
    sourceType,
    input.sourceUri ?? null,
    objectKey,
    contentType,
    Buffer.byteLength(content, "utf8"),
    tokenCount,
    textChunks.length,
    JSON.stringify(loadedMetadata)
  );

  let indexedInPinecone = false;
  let warning: string | undefined;

  try {
    const embeddings = await embedTexts(
      textChunks.map((chunk) => chunk.content),
      config.embedder
    );
    const vectors = textChunks.map((chunk, index) => {
      const chunkId = `chk_${randomUUID()}`;
      const embeddingId = `${documentId}:${chunk.ordinal}`;
      return {
        chunk,
        chunkId,
        embeddingId,
        embedding: embeddings[index],
      };
    });

    for (const vector of vectors) {
      await ragDB.rawExec(
        `INSERT INTO rag_chunks (
           id, document_id, collection_id, ordinal, content, token_count,
           embedding_id, metadata
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
        vector.chunkId,
        documentId,
        input.collectionId,
        vector.chunk.ordinal,
        vector.chunk.content,
        vector.chunk.tokenCount,
        vector.embeddingId,
        JSON.stringify({
          ...loadedMetadata,
          documentName: input.name,
          collectionName: collection.name,
          sourceUri: input.sourceUri,
        })
      );
    }

    const status = await upsertVectors(
      config.pineconeNamespace,
      vectors.map((vector) => ({
        id: vector.embeddingId,
        values: vector.embedding,
        metadata: {
          documentId,
          chunkId: vector.chunkId,
          collectionId: input.collectionId,
          collectionName: collection.name,
          documentName: input.name,
          ordinal: vector.chunk.ordinal,
        },
      }))
    );

    indexedInPinecone = status.configured;
    warning = status.reason;

    await ragDB.rawExec(
      `UPDATE rag_documents
       SET status = $2,
           error_message = $3,
           updated_at = now()
       WHERE id = $1`,
      documentId,
      status.configured ? "indexed" : "stored",
      status.reason ?? null
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "indexing failed";
    await ragDB.rawExec(
      `UPDATE rag_documents
       SET status = 'error',
           error_message = $2,
           updated_at = now()
       WHERE id = $1`,
      documentId,
      message
    );
    throw APIError.internal(message);
  }

  const document = await getDocument(documentId);
  if (!document) {
    throw APIError.internal("document was indexed but could not be loaded");
  }

  return { document, indexedInPinecone, warning };
}

export async function reindexDocument(documentId: string): Promise<IndexDocumentResult> {
  const row = await ragDB.queryRow<{
    collection_id: string;
    name: string;
    kind: DocumentKind;
    source_type: SourceType;
    source_uri: string | null;
    object_key: string;
    content_type: string;
    metadata: Record<string, unknown> | string;
  }>`
    SELECT collection_id, name, kind, source_type, source_uri, object_key, content_type, metadata
    FROM rag_documents
    WHERE id = ${documentId}
  `;

  if (!row) {
    throw APIError.notFound("document not found");
  }

  const existingChunks = await listChunksForDocument(documentId);
  await deleteVectorsForChunks(existingChunks);
  await ragDB.rawExec("DELETE FROM rag_chunks WHERE document_id = $1", documentId);
  await ragDB.rawExec("DELETE FROM rag_documents WHERE id = $1", documentId);

  const content = Buffer.from(await documentsBucket.download(row.object_key)).toString(
    "utf8"
  );

  return indexDocument({
    collectionId: row.collection_id,
    name: row.name,
    kind: row.kind,
    sourceType: row.source_type,
    sourceUri: row.source_uri ?? undefined,
    contentType: row.content_type,
    content,
    metadata: parseMetadata(row.metadata),
  });
}

export async function reindexCollection(collectionId: string): Promise<{
  indexed: number;
  failed: number;
}> {
  const docs = await ragDB.rawQueryAll<{ id: string }>(
    "SELECT id FROM rag_documents WHERE collection_id = $1 ORDER BY created_at",
    collectionId
  );

  let indexed = 0;
  let failed = 0;
  for (const doc of docs) {
    try {
      await reindexDocument(doc.id);
      indexed += 1;
    } catch {
      failed += 1;
    }
  }

  return { indexed, failed };
}

async function deleteVectorsForChunks(chunks: ChunkSummary[]): Promise<void> {
  const config = await getConfig();
  await deleteVectors(
    chunks.map((chunk) => chunk.embeddingId),
    config.pineconeNamespace
  );
}
