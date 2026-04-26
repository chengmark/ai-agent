import { APIError } from "encore.dev/api";

import { getConfig } from "../configuration/configuration-repository";
import { embedTexts } from "../core/embedding";
import { pineconeStatus, queryVectors } from "../pinecone";
import { listChunksForCollection } from "../document/document-repository";
import type { RetrievalMatch } from "../types";
import { findChunksByEmbeddingIds, listAllChunks } from "./retrieval-repository";
import { joinVectorMatches, localLexicalMatches } from "./retrieval-utils";

export interface QueryKnowledgeRequest {
  collectionId?: string;
  query: string;
  topK?: number;
  similarityThreshold?: number;
}

export interface QueryKnowledgeResponse {
  matches: RetrievalMatch[];
  provider: "pinecone" | "local";
  warning?: string;
}

export async function queryKnowledge(
  input: QueryKnowledgeRequest
): Promise<QueryKnowledgeResponse> {
  const config = await getConfig();
  const topK = input.topK ?? config.topK;
  const threshold = input.similarityThreshold ?? config.similarityThreshold;
  const query = input.query.trim();

  if (!query) {
    throw APIError.invalidArgument("query is required");
  }

  const status = pineconeStatus();
  if (status.configured) {
    const [embedding] = await embedTexts([query], config.embedder);
    const filter = input.collectionId
      ? { collectionId: { "$eq": input.collectionId } }
      : undefined;
    const matches = await queryVectors(
      config.pineconeNamespace,
      embedding,
      topK,
      filter
    );
    const chunks = await findChunksByEmbeddingIds(matches.map((match) => match.id));
    return {
      matches: joinVectorMatches(matches, chunks, threshold),
      provider: "pinecone",
    };
  }

  const chunks = input.collectionId
    ? await listChunksForCollection(input.collectionId)
    : await listAllChunks();

  return {
    matches: localLexicalMatches(query, chunks, topK, threshold),
    provider: "local",
    warning: status.reason,
  };
}
