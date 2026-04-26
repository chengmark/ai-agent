import { randomUUID } from "node:crypto";
import { APIError } from "encore.dev/api";

import { chunkText, estimateTokens } from "../core/chunking";
import { embedTexts } from "../core/embedding/embedding";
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
  const started = Date.now();
  const content = decodeContent(input);
  if (!content.trim()) {
    throw APIError.invalidArgument("document content is required");
  }

  console.info("[rag:index-document]", {
    stage: "start",
    name: input.name,
    contentChars: content.length,
  });
  const config = await getConfig();
  const documentId = `doc_${randomUUID()}`;
  const objectKey = `documents/${documentId}/${safeObjectName(input.name)}`;
  const contentType = input.contentType ?? inferContentType(input.name);
  const kind = input.kind ?? inferKind(input.name, input.sourceUri);
  const sourceType = input.sourceType ?? (input.sourceUri ? "url" : "inline");
  const metadata = input.metadata ?? {};
  console.info("[rag:index-document]", {
    documentId,
    stage: "config-loaded",
    chunker: config.indexing.chunking.strategy,
    embedder: config.indexing.embedding.embedder,
    namespace: config.indexing.vectorDB.pineconeNamespace,
  });

  console.info("[rag:index-document]", {
    documentId,
    stage: "load-document:start",
    kind,
    contentType,
  });
  const loaded = await loadDocument({
    name: input.name,
    kind,
    contentType,
    data: Buffer.from(content, "utf8"),
  });
  console.info("[rag:index-document]", {
    documentId,
    stage: "load-document:done",
    elapsedMs: Date.now() - started,
    textChars: loaded.text.length,
  });
  const loadedMetadata = {
    ...metadata,
    loader: loaded.metadata,
  };
  console.info("[rag:index-document]", {
    documentId,
    stage: "chunk:start",
  });
  const textChunks = await chunkText(loaded.text, config);
  const tokenCount = estimateTokens(loaded.text);
  console.info("[rag:index-document]", {
    documentId,
    stage: "chunk:done",
    elapsedMs: Date.now() - started,
    chunkCount: textChunks.length,
    tokenCount,
  });

  console.info("[rag:index-document]", {
    documentId,
    stage: "upload-document:start",
    objectKey,
  });
  await documentsBucket.upload(objectKey, Buffer.from(content, "utf8"), {
    contentType,
  });
  console.info("[rag:index-document]", {
    documentId,
    stage: "upload-document:done",
    elapsedMs: Date.now() - started,
  });

  console.info("[rag:index-document]", {
    documentId,
    stage: "insert-document-row:start",
  });
  await ragDB.rawExec(
    `INSERT INTO rag_documents (
       id, name, kind, source_type, source_uri, object_key,
       content_type, size_bytes, token_count, chunk_count, status, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'indexing', $11::jsonb)`,
    documentId,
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
  console.info("[rag:index-document]", {
    documentId,
    stage: "insert-document-row:done",
    elapsedMs: Date.now() - started,
  });

  let indexedInPinecone = false;
  let warning: string | undefined;

  try {
    console.info("[rag:index-document]", {
      documentId,
      stage: "embed:start",
      chunkCount: textChunks.length,
      embedder: config.indexing.embedding.embedder,
    });
    const embeddings = await embedTexts(
      textChunks.map((chunk) => chunk.content),
      config.indexing.embedding.embedder
    );
    console.info("[rag:index-document]", {
      documentId,
      stage: "embed:done",
      elapsedMs: Date.now() - started,
      embeddingCount: embeddings.length,
      dimensions: embeddings[0]?.length ?? 0,
    });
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

    console.info("[rag:index-document]", {
      documentId,
      stage: "insert-chunks:start",
      chunkCount: vectors.length,
    });
    for (const vector of vectors) {
      await ragDB.rawExec(
        `INSERT INTO rag_chunks (
           id, document_id, ordinal, content, token_count,
           embedding_id, metadata
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        vector.chunkId,
        documentId,
        vector.chunk.ordinal,
        vector.chunk.content,
        vector.chunk.tokenCount,
        vector.embeddingId,
        JSON.stringify({
          ...loadedMetadata,
          documentName: input.name,
          sourceUri: input.sourceUri,
        })
      );
    }
    console.info("[rag:index-document]", {
      documentId,
      stage: "insert-chunks:done",
      elapsedMs: Date.now() - started,
    });

    console.info("[rag:index-document]", {
      documentId,
      stage: "pinecone-upsert:start",
      vectorCount: vectors.length,
      dimensions: vectors[0]?.embedding.length ?? 0,
      namespace: config.indexing.vectorDB.pineconeNamespace,
    });
    const status = await upsertVectors(
      config.indexing.vectorDB.pineconeNamespace,
      vectors.map((vector) => ({
        id: vector.embeddingId,
        values: vector.embedding,
        metadata: {
          documentId,
          chunkId: vector.chunkId,
          documentName: input.name,
          ordinal: vector.chunk.ordinal,
        },
      }))
    );

    indexedInPinecone = status.configured;
    warning = status.reason;
    console.info("[rag:index-document]", {
      documentId,
      stage: "pinecone-upsert:done",
      elapsedMs: Date.now() - started,
      indexedInPinecone,
      warning,
    });

    console.info("[rag:index-document]", {
      documentId,
      stage: "update-document-status:start",
    });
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
    console.info("[rag:index-document]", {
      documentId,
      stage: "update-document-status:done",
      elapsedMs: Date.now() - started,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "indexing failed";
    console.error("[rag:index-document]", {
      documentId,
      stage: "failed",
      elapsedMs: Date.now() - started,
      message,
      stack: error instanceof Error ? error.stack : undefined,
    });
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

  console.info("[rag:index-document]", {
    documentId,
    stage: "done",
    elapsedMs: Date.now() - started,
    status: document.status,
  });
  return { document, indexedInPinecone, warning };
}

export async function reindexDocument(documentId: string): Promise<IndexDocumentResult> {
  const row = await ragDB.queryRow<{
    name: string;
    kind: DocumentKind;
    source_type: SourceType;
    source_uri: string | null;
    object_key: string;
    content_type: string;
    metadata: Record<string, unknown> | string;
  }>`
    SELECT name, kind, source_type, source_uri, object_key, content_type, metadata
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
    name: row.name,
    kind: row.kind,
    sourceType: row.source_type,
    sourceUri: row.source_uri ?? undefined,
    contentType: row.content_type,
    content,
    metadata: parseMetadata(row.metadata),
  });
}

async function deleteVectorsForChunks(chunks: ChunkSummary[]): Promise<void> {
  const config = await getConfig();
  await deleteVectors(
    chunks.map((chunk) => chunk.embeddingId),
    config.indexing.vectorDB.pineconeNamespace
  );
}
