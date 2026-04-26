import { pineconeAPIKey, pineconeHost } from "./secrets";

interface PineconeVector {
  id: string;
  values: number[];
  metadata: Record<string, string | number | boolean>;
}

export interface PineconeMatch {
  id: string;
  score: number;
}

export interface PineconeStatus {
  configured: boolean;
  reason?: string;
}

export function pineconeStatus(): PineconeStatus {
  const config = getPineconeConfig();
  if (!config) {
    return {
      configured: false,
      reason: "PineconeAPIKey and PineconeHost secrets are not configured",
    };
  }

  return { configured: true };
}

export async function upsertVectors(
  namespace: string,
  vectors: PineconeVector[]
): Promise<PineconeStatus> {
  const config = getPineconeConfig();
  if (!config) {
    return pineconeStatus();
  }

  if (vectors.length === 0) {
    return { configured: true };
  }

  await pineconeRequest(config, "/vectors/upsert", {
    vectors,
    namespace,
  });

  return { configured: true };
}

export async function queryVectors(
  namespace: string,
  vector: number[],
  topK: number,
  filter?: Record<string, unknown>
): Promise<PineconeMatch[]> {
  const config = getPineconeConfig();
  if (!config) {
    return [];
  }

  const response = await pineconeRequest<{ matches?: PineconeMatch[] }>(
    config,
    "/query",
    {
      vector,
      topK,
      includeValues: false,
      includeMetadata: false,
      namespace,
      filter,
    }
  );

  return response.matches ?? [];
}

export async function deleteVectors(ids: string[], namespace: string): Promise<void> {
  const config = getPineconeConfig();
  if (!config || ids.length === 0) {
    return;
  }

  await pineconeRequest(config, "/vectors/delete", {
    ids,
    namespace,
  });
}

function getPineconeConfig(): { apiKey: string; host: string } | undefined {
  try {
    const apiKey = pineconeAPIKey();
    const host = pineconeHost();

    if (!apiKey || !host) {
      return undefined;
    }

    return {
      apiKey,
      host: host.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    };
  } catch {
    return undefined;
  }
}

async function pineconeRequest<T = unknown>(
  config: { apiKey: string; host: string },
  path: string,
  body: unknown
): Promise<T> {
  const response = await fetch(`https://${config.host}${path}`, {
    method: "POST",
    headers: {
      "Api-Key": config.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Pinecone request failed: ${response.status} ${message}`);
  }

  return (await response.json()) as T;
}
