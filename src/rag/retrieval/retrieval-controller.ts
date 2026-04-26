import { api } from "encore.dev/api";

import {
  queryKnowledge,
  type QueryKnowledgeRequest,
  type QueryKnowledgeResponse,
} from "./retrieval-service";

export const query = api(
  { expose: true, method: "POST", path: "/rag/query" },
  async (req: QueryKnowledgeRequest): Promise<QueryKnowledgeResponse> =>
    queryKnowledge(req)
);
