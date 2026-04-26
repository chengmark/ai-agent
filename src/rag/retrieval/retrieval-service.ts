import { APIError } from "encore.dev/api";

import { getConfig } from "../configuration/configuration-repository";
import { embedTexts } from "../core/embedding/embedding";
import { cosineSimilarity } from "../core/embedding/cosine-similarity";
import { pineconeStatus, queryVectors } from "../pinecone";
import type { RetrievalMatch } from "../types";
import { findChunksByEmbeddingIds, listAllChunks } from "./retrieval-repository";
import { joinVectorMatches, localLexicalMatches } from "./retrieval-utils";

export interface QueryKnowledgeRequest {
  query: string;
  topK?: number;
  similarityThreshold?: number;
  enableCrossEncoderReranking?: boolean;
}

export interface QueryKnowledgeResponse {
  matches: RetrievalMatch[];
  provider: "pinecone" | "local";
  warning?: string;
}

export interface CompareSimilarityRequest {
  left: string;
  right: string;
}

export interface CompareSimilarityResponse {
  similarity: number;
  embedder: string;
  dimensions: number;
}

export async function queryKnowledge(
  input: QueryKnowledgeRequest
): Promise<QueryKnowledgeResponse> {
  const config = await getConfig();
  const topK = input.topK ?? config.retrieval.topK;
  const threshold =
    input.similarityThreshold ?? config.retrieval.similarityThreshold;
  const enableCrossEncoderReranking =
    input.enableCrossEncoderReranking ??
    config.retrieval.enableCrossEncoderReranking;
  const candidateK = enableCrossEncoderReranking ? topK * 2 : topK;
  const query = input.query.trim();

  if (!query) {
    throw APIError.invalidArgument("query is required");
  }

  const status = pineconeStatus();
  if (status.configured) {
    const [embedding] = await embedTexts([query], config.indexing.embedding.embedder);
    const matches = await queryVectors(
      config.indexing.vectorDB.pineconeNamespace,
      embedding,
      candidateK,
    );
    const chunks = await findChunksByEmbeddingIds(matches.map((match) => match.id));
    return {
      matches: joinVectorMatches(matches, chunks, threshold).slice(0, topK),
      provider: "pinecone",
    };
  }

  return {
    matches: localLexicalMatches(query, await listAllChunks(), topK, threshold),
    provider: "local",
    warning: status.reason,
  };
}

export async function compareSimilarity(
  input: CompareSimilarityRequest
): Promise<CompareSimilarityResponse> {
  const left = input.left.trim();
  const right = input.right.trim();

  if (!left || !right) {
    throw APIError.invalidArgument("both text inputs are required");
  }

  const config = await getConfig();
  const embedder = config.indexing.embedding.embedder;
  const [leftEmbedding, rightEmbedding] = await embedTexts([left, right], embedder);

  return {
    similarity: cosineSimilarity(leftEmbedding, rightEmbedding),
    embedder,
    dimensions: leftEmbedding.length,
  };
}
