import { APIError } from "encore.dev/api";

import { getConfig } from "../configuration/configuration-repository";
import { ragDB } from "../db";
import { deleteVectors } from "../pinecone";
import {
  getDocument,
  listChunksForCollection,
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

export async function getDocuments(
  collectionId?: string,
  search?: string
): Promise<ListDocumentsResponse> {
  return {
    documents: await listDocuments(collectionId, search),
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
  await ragDB.rawExec("DELETE FROM rag_documents WHERE id = $1", documentId);
}

export async function purgeDocumentsForCollection(collectionId: string): Promise<void> {
  const chunks = await listChunksForCollection(collectionId);
  await deleteVectorsForChunks(chunks);

  const docs = await ragDB.rawQueryAll<{ object_key: string }>(
    "SELECT object_key FROM rag_documents WHERE collection_id = $1",
    collectionId
  );
  for (const doc of docs) {
    await documentsBucket.remove(doc.object_key);
  }

  await ragDB.rawExec("DELETE FROM rag_documents WHERE collection_id = $1", collectionId);
}

async function deleteVectorsForChunks(chunks: ChunkSummary[]): Promise<void> {
  const config = await getConfig();
  await deleteVectors(
    chunks.map((chunk) => chunk.embeddingId),
    config.pineconeNamespace
  );
}
