import { ragDB } from "../db";
import { pineconeStatus } from "../pinecone";
import { getConfig } from "./configuration-repository";
import type { RAGConfig } from "../types";
import {
  validateConfigUpdate,
  type UpdateConfigRequest,
} from "./configuration-utils";

export interface RAGStatusResponse {
  config: RAGConfig;
  pinecone: {
    configured: boolean;
    reason?: string;
  };
}

export async function getRAGStatus(): Promise<RAGStatusResponse> {
  return {
    config: await getConfig(),
    pinecone: pineconeStatus(),
  };
}

export async function updateRAGConfig(
  req: UpdateConfigRequest
): Promise<RAGConfig> {
  validateConfigUpdate(req);

  const current = await getConfig();
  const next = {
    chunker: req.chunker ?? current.chunker,
    chunkSize: req.chunkSize ?? current.chunkSize,
    chunkOverlap: req.chunkOverlap ?? current.chunkOverlap,
    embedder: req.embedder ?? current.embedder,
    topK: req.topK ?? current.topK,
    similarityThreshold: req.similarityThreshold ?? current.similarityThreshold,
    pineconeNamespace: req.pineconeNamespace ?? current.pineconeNamespace,
  };

  await ragDB.rawExec(
    `UPDATE rag_config
     SET chunker = $1,
         chunk_size = $2,
         chunk_overlap = $3,
         embedder = $4,
         top_k = $5,
         similarity_threshold = $6,
         pinecone_namespace = $7,
         pinecone_host_configured = $8,
         updated_at = now()
     WHERE id = TRUE`,
    next.chunker,
    next.chunkSize,
    next.chunkOverlap,
    next.embedder,
    next.topK,
    next.similarityThreshold,
    next.pineconeNamespace,
    pineconeStatus().configured
  );

  return getConfig();
}

export { getConfig };
export type { UpdateConfigRequest };
