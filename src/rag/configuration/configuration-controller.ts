import { api } from "encore.dev/api";

import type { RAGConfig } from "../types";
import {
  getConfig,
  getRAGStatus,
  updateRAGConfig,
  type RAGStatusResponse,
  type UpdateConfigRequest,
} from "./configuration-service";

export const status = api(
  { expose: true, method: "GET", path: "/rag/status" },
  async (): Promise<RAGStatusResponse> => getRAGStatus()
);

export const config = api(
  { expose: true, method: "GET", path: "/rag/config" },
  async (): Promise<RAGConfig> => getConfig()
);

export const updateConfig = api(
  { expose: true, method: "PUT", path: "/rag/config" },
  async (req: UpdateConfigRequest): Promise<RAGConfig> => updateRAGConfig(req)
);
