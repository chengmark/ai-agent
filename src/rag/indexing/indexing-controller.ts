import { api, APIError } from "encore.dev/api";

import type { DocumentSummary, IndexingJob } from "../types";
import {
  reindexDocument,
} from "./indexing-document";
import {
  createIndexingJob,
  deleteFailedIndexingJob,
  getIndexingJob,
} from "./indexing-job";
import type { IndexDocumentInput } from "./indexing-utils";

interface StartIndexingResponse {
  jobId: string;
  job: IndexingJob;
}

interface GetIndexingJobRequest {
  jobId: string;
}

interface GetIndexingJobResponse {
  job: IndexingJob;
}

interface DeleteIndexingJobResponse {
  deleted: boolean;
}

interface GetDocumentRequest {
  id: string;
}

interface ReindexDocumentResponse {
  document: DocumentSummary;
  indexedInPinecone: boolean;
  warning?: string;
}

export const startIndexing = api(
  { expose: true, method: "POST", path: "/rag/indexing" },
  async (req: IndexDocumentInput): Promise<StartIndexingResponse> => {
    const job = await createIndexingJob(req);
    return { jobId: job.id, job };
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

export const deleteFailedJob = api(
  { expose: true, method: "DELETE", path: "/rag/indexing/jobs/:jobId" },
  async (req: GetIndexingJobRequest): Promise<DeleteIndexingJobResponse> => {
    await deleteFailedIndexingJob(req.jobId);
    return { deleted: true };
  }
);

export const reindex = api(
  { expose: true, method: "POST", path: "/rag/documents/:id/reindex" },
  async (req: GetDocumentRequest): Promise<ReindexDocumentResponse> =>
    reindexDocument(req.id)
);
