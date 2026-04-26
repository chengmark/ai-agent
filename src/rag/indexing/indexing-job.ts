import { randomUUID } from "node:crypto";
import { APIError } from "encore.dev/api";

import { ragDB } from "../db";
import { loadDocument } from "../core/loader";
import { documents as documentsBucket } from "../storage";
import type { DocumentKind, IndexingJob, IndexingJobStatus, SourceType } from "../types";
import { indexDocument } from "./indexing-document";
import { indexingRequested } from "./indexing-topic";
import {
  decodeContent,
  formatDate,
  inferContentType,
  inferKind,
  parseMetadata,
  safeObjectName,
  validateAllowedExtension,
  type IndexDocumentInput,
} from "./indexing-utils";

export interface CreateIndexingJobInput extends IndexDocumentInput {}

interface IndexingJobRow {
  id: string;
  collection_id: string;
  document_id: string | null;
  name: string;
  kind: DocumentKind;
  source_type: SourceType;
  source_uri: string | null;
  content_type: string;
  size_bytes: number | string;
  status: IndexingJobStatus;
  error_message: string | null;
  metadata: Record<string, unknown> | string;
  created_at: Date | string;
  updated_at: Date | string;
  completed_at: Date | string | null;
}

export async function createIndexingJob(
  input: CreateIndexingJobInput
): Promise<IndexingJob> {
  const content = decodeContent(input);
  if (!content.trim()) {
    throw APIError.invalidArgument("document content is required");
  }

  validateAllowedExtension(input.name);

  const collection = await ragDB.queryRow<{ id: string }>`
    SELECT id FROM rag_collections WHERE id = ${input.collectionId}
  `;
  if (!collection) {
    throw APIError.notFound("collection not found");
  }

  const jobId = `job_${randomUUID()}`;
  const objectKey = `indexing-jobs/${jobId}/${safeObjectName(input.name)}`;
  const contentType = input.contentType ?? inferContentType(input.name);
  const kind = input.kind ?? inferKind(input.name, input.sourceUri);
  const sourceType = input.sourceType ?? (input.sourceUri ? "url" : "upload");
  const metadata = input.metadata ?? {};

  await documentsBucket.upload(objectKey, Buffer.from(content, "utf8"), {
    contentType,
  });

  await ragDB.rawExec(
    `INSERT INTO rag_indexing_jobs (
       id, collection_id, name, kind, source_type, source_uri, object_key,
       content_type, size_bytes, status, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'queued', $10::jsonb)`,
    jobId,
    input.collectionId,
    input.name,
    kind,
    sourceType,
    input.sourceUri ?? null,
    objectKey,
    contentType,
    Buffer.byteLength(content, "utf8"),
    JSON.stringify(metadata)
  );

  await indexingRequested.publish({ jobId });

  const job = await getIndexingJob(jobId);
  if (!job) {
    throw APIError.internal("indexing job was created but could not be loaded");
  }

  return job;
}

export async function getIndexingJob(
  jobId: string
): Promise<IndexingJob | undefined> {
  const row = await ragDB.queryRow<IndexingJobRow>`
    SELECT id, collection_id, document_id, name, kind, source_type, source_uri,
           content_type, size_bytes, status, error_message, metadata,
           created_at, updated_at, completed_at
    FROM rag_indexing_jobs
    WHERE id = ${jobId}
  `;

  return row ? mapIndexingJob(row) : undefined;
}

export async function processIndexingJob(jobId: string): Promise<void> {
  const row = await ragDB.queryRow<
    IndexingJobRow & { object_key: string }
  >`
    SELECT id, collection_id, document_id, name, kind, source_type, source_uri,
           object_key, content_type, size_bytes, status, error_message, metadata,
           created_at, updated_at, completed_at
    FROM rag_indexing_jobs
    WHERE id = ${jobId}
  `;

  if (!row || row.status === "succeeded" || row.status === "processing") {
    return;
  }

  await ragDB.rawExec(
    `UPDATE rag_indexing_jobs
     SET status = 'processing', error_message = NULL, updated_at = now()
     WHERE id = $1`,
    jobId
  );

  try {
    const loaded = await loadDocument({
      name: row.name,
      kind: row.kind,
      contentType: row.content_type,
      data: Buffer.from(await documentsBucket.download(row.object_key)),
    });
    const metadata = {
      ...parseMetadata(row.metadata),
      loader: loaded.metadata,
    };
    const result = await indexDocument({
      collectionId: row.collection_id,
      name: row.name,
      kind: row.kind,
      sourceType: row.source_type,
      sourceUri: row.source_uri ?? undefined,
      contentType: row.content_type,
      content: loaded.text,
      metadata,
    });

    await ragDB.rawExec(
      `UPDATE rag_indexing_jobs
       SET status = 'succeeded',
           document_id = $2,
           error_message = NULL,
           updated_at = now(),
           completed_at = now()
       WHERE id = $1`,
      jobId,
      result.document.id
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "indexing failed";
    await ragDB.rawExec(
      `UPDATE rag_indexing_jobs
       SET status = 'failed',
           error_message = $2,
           updated_at = now(),
           completed_at = now()
       WHERE id = $1`,
      jobId,
      message
    );
  }
}

function mapIndexingJob(row: IndexingJobRow): IndexingJob {
  return {
    id: row.id,
    collectionId: row.collection_id,
    documentId: row.document_id ?? undefined,
    name: row.name,
    kind: row.kind,
    sourceType: row.source_type,
    sourceUri: row.source_uri ?? undefined,
    contentType: row.content_type,
    sizeBytes: Number(row.size_bytes),
    status: row.status,
    errorMessage: row.error_message ?? undefined,
    metadata: parseMetadata(row.metadata),
    createdAt: formatDate(row.created_at),
    updatedAt: formatDate(row.updated_at),
    completedAt: row.completed_at ? formatDate(row.completed_at) : undefined,
  };
}
