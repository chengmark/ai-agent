import { api, APIError } from "encore.dev/api";

import type { DocumentSummary, IndexingJob } from "../types";
import {
  indexDocument,
  reindexCollection,
  reindexDocument,
} from "./indexing-document";
import { createIndexingJob, getIndexingJob } from "./indexing-job";
import type { IndexDocumentInput } from "./indexing-utils";

interface StartIndexingResponse {
  jobId: string;
}

interface GetIndexingJobRequest {
  jobId: string;
}

interface GetIndexingJobResponse {
  job: IndexingJob;
}

interface GetDocumentRequest {
  id: string;
}

interface CollectionRequest {
  id: string;
}

interface IndexDocumentResponse {
  document: DocumentSummary;
  indexedInPinecone: boolean;
  warning?: string;
}

interface ReindexDocumentResponse {
  document: DocumentSummary;
  indexedInPinecone: boolean;
  warning?: string;
}

interface ReindexCollectionResponse {
  indexed: number;
  failed: number;
}

export const startIndexing = api(
  { expose: true, method: "POST", path: "/rag/indexing" },
  async (req: IndexDocumentInput): Promise<StartIndexingResponse> => {
    const job = await createIndexingJob(req);
    return { jobId: job.id };
  }
);

export const getIndexingJobStatus = api(
  { expose: true, method: "GET", path: "/rag/indexing/jobs/:jobId" },
  async (req: GetIndexingJobRequest): Promise<GetIndexingJobResponse> => {
    const job = await getIndexingJob(req.jobId);
    if (!job) {
      throw APIError.notFound("indexing job not found");
    }

    return { job };
  }
);

export const index = api(
  { expose: true, method: "POST", path: "/rag/documents" },
  async (req: IndexDocumentInput): Promise<IndexDocumentResponse> =>
    indexDocument(req)
);

export const reindex = api(
  { expose: true, method: "POST", path: "/rag/documents/:id/reindex" },
  async (req: GetDocumentRequest): Promise<ReindexDocumentResponse> =>
    reindexDocument(req.id)
);

export const reindexCollectionEndpoint = api(
  { expose: true, method: "POST", path: "/rag/collections/:id/reindex" },
  async (req: CollectionRequest): Promise<ReindexCollectionResponse> =>
    reindexCollection(req.id)
);
