import { APIError } from "encore.dev/api";

import { getConfig } from "../configuration/configuration-repository";
import { ragDB } from "../db";
import { deleteVectors } from "../pinecone";
import {
  getDocument,
  listChunksForDocument,
  listDocuments,
} from "./document-repository";
import { documents as documentsBucket } from "../storage";
import type { ChunkSummary, DocumentSummary } from "../types";

export interface ListDocumentsResponse {
  documents: DocumentSummary[];
}

export interface GetDocumentResponse {
  document: DocumentSummary;
  chunks: Array<{
    id: string;
    ordinal: number;
    content: string;
    tokens: number;
  }>;
}

export interface DeleteDocumentResponse {
  deleted: boolean;
}

export interface DownloadDocumentResponse {
  name: string;
  contentType: string;
  contentBase64: string;
}

export async function getDocuments(
  search?: string
): Promise<ListDocumentsResponse> {
  return {
    documents: await listDocuments(search),
  };
}

export async function getDocumentById(id: string): Promise<GetDocumentResponse> {
  const document = await getDocument(id);
  if (!document) {
    throw APIError.notFound("document not found");
  }

  const chunks = await listChunksForDocument(id);
  return {
    document,
    chunks: chunks.map((chunk) => ({
      id: chunk.id,
      ordinal: chunk.ordinal,
      content: chunk.content,
      tokens: chunk.tokens,
    })),
  };
}

export async function removeDocument(id: string): Promise<DeleteDocumentResponse> {
  await deleteDocument(id);
  return { deleted: true };
}

export async function downloadDocument(
  id: string
): Promise<DownloadDocumentResponse> {
  const row = await ragDB.queryRow<{
    name: string;
    object_key: string;
    content_type: string;
  }>`
    SELECT name, object_key, content_type
    FROM rag_documents
    WHERE id = ${id}
  `;

  if (!row) {
    throw APIError.notFound("document not found");
  }

  const data = await documentsBucket.download(row.object_key);
  return {
    name: row.name,
    contentType: row.content_type,
    contentBase64: Buffer.from(data).toString("base64"),
  };
}

export async function deleteDocument(documentId: string): Promise<void> {
  const row = await ragDB.queryRow<{ object_key: string }>`
    SELECT object_key FROM rag_documents WHERE id = ${documentId}
  `;

  if (!row) {
    throw APIError.notFound("document not found");
  }

  const chunks = await listChunksForDocument(documentId);
  await deleteVectorsForChunks(chunks);
  await documentsBucket.remove(row.object_key);
  await deleteIndexingJobsForDocument(documentId);
  await ragDB.rawExec("DELETE FROM rag_documents WHERE id = $1", documentId);
}

async function deleteIndexingJobsForDocument(documentId: string): Promise<void> {
  const jobs = await ragDB.rawQueryAll<{ id: string; object_key: string }>(
    `SELECT id, object_key
     FROM rag_indexing_jobs
     WHERE document_id = $1`,
    documentId
  );

  for (const job of jobs) {
    await documentsBucket.remove(job.object_key);
  }

  await ragDB.rawExec(
    "DELETE FROM rag_indexing_jobs WHERE document_id = $1",
    documentId
  );
}

async function deleteVectorsForChunks(chunks: ChunkSummary[]): Promise<void> {
  const config = await getConfig();
  await deleteVectors(
    chunks.map((chunk) => chunk.embeddingId),
    config.indexing.vectorDB.pineconeNamespace
  );
}
