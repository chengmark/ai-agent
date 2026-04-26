import { api } from "encore.dev/api";

import {
  compareSimilarity,
  type CompareSimilarityRequest,
  type CompareSimilarityResponse,
  queryKnowledge,
  type QueryKnowledgeRequest,
  type QueryKnowledgeResponse,
} from "./retrieval-service";

export const query = api(
  { expose: true, method: "POST", path: "/rag/query" },
  async (req: QueryKnowledgeRequest): Promise<QueryKnowledgeResponse> =>
    queryKnowledge(req)
);

export const similarity = api(
  { expose: true, method: "POST", path: "/rag/similarity" },
  async (req: CompareSimilarityRequest): Promise<CompareSimilarityResponse> =>
    compareSimilarity(req)
);
