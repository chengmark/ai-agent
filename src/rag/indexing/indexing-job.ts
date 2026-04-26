import { randomUUID } from "node:crypto";
import { APIError } from "encore.dev/api";

import { ragDB } from "../db";
import { loadDocument } from "../core/loader";
import { withTimeout } from "../core/utils";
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

const PROCESSING_TIMEOUT_MS = 2 * 60 * 1000;

export async function createIndexingJob(
  input: CreateIndexingJobInput
): Promise<IndexingJob> {
  const content = decodeContent(input);
  if (!content.trim()) {
    throw APIError.invalidArgument("document content is required");
  }

  validateAllowedExtension(input.name);

  const jobId = `job_${randomUUID()}`;
  const objectKey = `indexing-jobs/${jobId}/${safeObjectName(input.name)}`;
  const contentType = input.contentType ?? inferContentType(input.name);
  const kind = input.kind ?? inferKind(input.name, input.sourceUri);
  const sourceType = input.sourceType ?? (input.sourceUri ? "url" : "upload");
  const metadata = input.metadata ?? {};
  logJob(jobId, "create:start", {
    name: input.name,
    kind,
    sourceType,
    contentType,
    sizeBytes: Buffer.byteLength(content, "utf8"),
  });

  await documentsBucket.upload(objectKey, Buffer.from(content, "utf8"), {
    contentType,
  });
  logJob(jobId, "create:uploaded-to-object-storage", { objectKey });

  await ragDB.rawExec(
    `INSERT INTO rag_indexing_jobs (
       id, name, kind, source_type, source_uri, object_key,
       content_type, size_bytes, status, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'queued', $9::jsonb)`,
    jobId,
    input.name,
    kind,
    sourceType,
    input.sourceUri ?? null,
    objectKey,
    contentType,
    Buffer.byteLength(content, "utf8"),
    JSON.stringify(metadata)
  );
  logJob(jobId, "create:inserted-job-row");

  await indexingRequested.publish({ jobId });
  logJob(jobId, "create:published-indexing-event");

  const job = await getIndexingJob(jobId);
  if (!job) {
    throw APIError.internal("indexing job was created but could not be loaded");
  }

  return job;
}

export async function getIndexingJob(
  jobId: string
): Promise<IndexingJob | undefined> {
  let row = await findIndexingJobRow(jobId);

  if (row?.status === "processing" && isTimedOutProcessingJob(row.updated_at)) {
    logJob(jobId, "status:timed-out-processing", {
      updatedAt: formatDate(row.updated_at),
    });
    await markIndexingJobFailed(
      jobId,
      `indexing timed out after ${Math.round(PROCESSING_TIMEOUT_MS / 1000)} seconds`
    );
    row = await findIndexingJobRow(jobId);
  }

  return row ? mapIndexingJob(row) : undefined;
}

export async function deleteFailedIndexingJob(jobId: string): Promise<void> {
  const row = await ragDB.queryRow<
    IndexingJobRow & { object_key: string }
  >`
    SELECT id, document_id, name, kind, source_type, source_uri,
           object_key, content_type, size_bytes, status, error_message, metadata,
           created_at, updated_at, completed_at
    FROM rag_indexing_jobs
    WHERE id = ${jobId}
  `;

  if (!row) {
    throw APIError.notFound("indexing job not found");
  }

  if (row.status !== "failed") {
    throw APIError.failedPrecondition("only failed indexing jobs can be deleted");
  }

  await documentsBucket.remove(row.object_key);
  await ragDB.rawExec("DELETE FROM rag_indexing_jobs WHERE id = $1", jobId);
}

async function findIndexingJobRow(
  jobId: string
): Promise<IndexingJobRow | undefined> {
  const row = await ragDB.queryRow<IndexingJobRow>`
    SELECT id, document_id, name, kind, source_type, source_uri,
           content_type, size_bytes, status, error_message, metadata,
           created_at, updated_at, completed_at
    FROM rag_indexing_jobs
    WHERE id = ${jobId}
  `;

  return row ?? undefined;
}

export async function processIndexingJob(jobId: string): Promise<void> {
  const started = Date.now();
  logJob(jobId, "process:start");
  const row = await ragDB.queryRow<
    IndexingJobRow & { object_key: string }
  >`
    SELECT id, document_id, name, kind, source_type, source_uri,
           object_key, content_type, size_bytes, status, error_message, metadata,
           created_at, updated_at, completed_at
    FROM rag_indexing_jobs
    WHERE id = ${jobId}
  `;

  if (!row || row.status === "succeeded") {
    logJob(jobId, "process:skip", { reason: !row ? "not-found" : row.status });
    return;
  }

  if (row.status === "processing" && !isTimedOutProcessingJob(row.updated_at)) {
    logJob(jobId, "process:already-processing", {
      updatedAt: formatDate(row.updated_at),
    });
    throw new Error("indexing job is already processing");
  }

  logJob(jobId, "process:claim", {
    previousStatus: row.status,
    name: row.name,
    kind: row.kind,
    sourceType: row.source_type,
    sizeBytes: Number(row.size_bytes),
  });
  await ragDB.rawExec(
    `UPDATE rag_indexing_jobs
     SET status = 'processing', error_message = NULL, updated_at = now()
     WHERE id = $1`,
    jobId
  );

  try {
    const result = await withTimeout(
      runIndexingAttempt(row),
      PROCESSING_TIMEOUT_MS,
      `indexing timed out after ${Math.round(PROCESSING_TIMEOUT_MS / 1000)} seconds`
    );
    logJob(jobId, "process:indexing-attempt-finished", {
      elapsedMs: Date.now() - started,
      documentId: result.document.id,
      indexedInPinecone: result.indexedInPinecone,
      warning: result.warning,
    });

    await ragDB.rawExec(
      `UPDATE rag_indexing_jobs
       SET status = 'succeeded',
           document_id = $2,
           error_message = NULL,
           updated_at = now(),
           completed_at = now()
       WHERE id = $1
         AND status = 'processing'`,
      jobId,
      result.document.id
    );
    logJob(jobId, "process:succeeded", {
      elapsedMs: Date.now() - started,
      documentId: result.document.id,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "indexing failed";
    logJobError(jobId, "process:failed", error, { elapsedMs: Date.now() - started });
    await markIndexingJobFailed(jobId, message);
  }
}

async function markIndexingJobFailed(
  jobId: string,
  message: string
): Promise<void> {
  logJob(jobId, "status:mark-failed", { message });
  await ragDB.rawExec(
    `UPDATE rag_indexing_jobs
     SET status = 'failed',
         error_message = $2,
         updated_at = now(),
         completed_at = now()
     WHERE id = $1
       AND status != 'succeeded'`,
    jobId,
    message
  );
}

async function runIndexingAttempt(
  row: IndexingJobRow & { object_key: string }
) {
  const started = Date.now();
  logJob(row.id, "attempt:download-object:start", { objectKey: row.object_key });
  const objectData = await documentsBucket.download(row.object_key);
  logJob(row.id, "attempt:download-object:done", {
    elapsedMs: Date.now() - started,
    bytes: objectData.byteLength,
  });

  logJob(row.id, "attempt:load-document:start", {
    kind: row.kind,
    contentType: row.content_type,
  });
  const loaded = await loadDocument({
    name: row.name,
    kind: row.kind,
    contentType: row.content_type,
    data: Buffer.from(objectData),
  });
  logJob(row.id, "attempt:load-document:done", {
    elapsedMs: Date.now() - started,
    textChars: loaded.text.length,
  });
  const metadata = {
    ...parseMetadata(row.metadata),
    loader: loaded.metadata,
  };

  logJob(row.id, "attempt:index-document:start");
  return indexDocument({
    name: row.name,
    kind: row.kind,
    sourceType: row.source_type,
    sourceUri: row.source_uri ?? undefined,
    contentType: row.content_type,
    content: loaded.text,
    metadata,
  });
}

function isTimedOutProcessingJob(updatedAt: Date | string): boolean {
  const updatedMs = updatedAt instanceof Date
    ? updatedAt.getTime()
    : new Date(updatedAt).getTime();
  return Number.isFinite(updatedMs) && Date.now() - updatedMs > PROCESSING_TIMEOUT_MS;
}

function logJob(
  jobId: string,
  stage: string,
  data?: Record<string, unknown>
): void {
  console.info("[rag:indexing-job]", {
    jobId,
    stage,
    ...data,
  });
}

function logJobError(
  jobId: string,
  stage: string,
  error: unknown,
  data?: Record<string, unknown>
): void {
  console.error("[rag:indexing-job]", {
    jobId,
    stage,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    ...data,
  });
}

function mapIndexingJob(row: IndexingJobRow): IndexingJob {
  return {
    id: row.id,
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
