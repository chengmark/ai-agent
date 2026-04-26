import {
  pineconeAPIKey,
  pineconeCloud,
  pineconeDimension,
  pineconeHost,
  pineconeIndexName,
  pineconeRegion,
} from "./secrets";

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

interface PineconeConfig {
  apiKey: string;
  host?: string;
  indexName?: string;
  cloud: string;
  region: string;
  dimension: number;
  metric: "cosine";
}

interface PineconeIndexDescription {
  name: string;
  dimension?: number;
  metric?: string;
  host?: string;
  status?: {
    ready?: boolean;
    state?: string;
  };
}

const PINECONE_API_VERSION = "2025-04";
const DEFAULT_PINECONE_CLOUD = "aws";
const DEFAULT_PINECONE_REGION = "us-east-1";
const DEFAULT_EMBEDDING_DIMENSION = 1024;

let cachedAutoCreatedHost: string | undefined;
let ensureIndexPromise: Promise<string> | undefined;

export function pineconeStatus(): PineconeStatus {
  const config = getPineconeConfig();
  if (!config) {
    return {
      configured: false,
      reason:
        "PineconeAPIKey and either PineconeHost or PineconeIndexName secrets are not configured",
    };
  }

  return { configured: true };
}

export async function upsertVectors(
  namespace: string,
  vectors: PineconeVector[]
): Promise<PineconeStatus> {
  const started = Date.now();
  const config = getPineconeConfig();
  if (!config) {
    console.info("[rag:pinecone]", {
      stage: "upsert:skip-not-configured",
      namespace,
      vectorCount: vectors.length,
    });
    return pineconeStatus();
  }

  if (vectors.length === 0) {
    console.info("[rag:pinecone]", {
      stage: "upsert:skip-empty",
      namespace,
    });
    return { configured: true };
  }

  console.info("[rag:pinecone]", {
    stage: "upsert:start",
    namespace,
    vectorCount: vectors.length,
    dimensions: vectors[0]?.values.length ?? 0,
  });
  await pineconeDataPlaneRequest(config, "/vectors/upsert", {
    vectors,
    namespace,
  });
  console.info("[rag:pinecone]", {
    stage: "upsert:done",
    namespace,
    elapsedMs: Date.now() - started,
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

  const response = await pineconeDataPlaneRequest<{ matches?: PineconeMatch[] }>(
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

  await pineconeDataPlaneRequest(config, "/vectors/delete", {
    ids,
    namespace,
  });
}

function getPineconeConfig(): PineconeConfig | undefined {
  const apiKey = readOptionalSecret(pineconeAPIKey);
  const host = readOptionalSecret(pineconeHost);
  const indexName = readOptionalSecret(pineconeIndexName);

  if (!apiKey || (!host && !indexName)) {
    return undefined;
  }

  return {
    apiKey,
    host: host ? normalizeHost(host) : undefined,
    indexName,
    cloud: readOptionalSecret(pineconeCloud) ?? DEFAULT_PINECONE_CLOUD,
    region: readOptionalSecret(pineconeRegion) ?? DEFAULT_PINECONE_REGION,
    dimension: parseDimension(readOptionalSecret(pineconeDimension)),
    metric: "cosine",
  };
}

async function pineconeDataPlaneRequest<T = unknown>(
  config: PineconeConfig,
  path: string,
  body: unknown
): Promise<T> {
  const started = Date.now();
  console.info("[rag:pinecone]", {
    stage: "data-plane:resolve-host:start",
    path,
  });
  const host = await getPineconeHost(config);
  console.info("[rag:pinecone]", {
    stage: "data-plane:fetch:start",
    path,
    host,
  });
  const response = await fetch(`https://${host}${path}`, {
    method: "POST",
    headers: {
      "Api-Key": config.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const message = await response.text();
    console.error("[rag:pinecone]", {
      stage: "data-plane:fetch:failed",
      path,
      status: response.status,
      elapsedMs: Date.now() - started,
      message,
    });
    throw new Error(`Pinecone request failed: ${response.status} ${message}`);
  }

  console.info("[rag:pinecone]", {
    stage: "data-plane:fetch:done",
    path,
    status: response.status,
    elapsedMs: Date.now() - started,
  });
  return (await response.json()) as T;
}

async function getPineconeHost(config: PineconeConfig): Promise<string> {
  if (config.host) {
    console.info("[rag:pinecone]", {
      stage: "host:configured",
      host: config.host,
    });
    return config.host;
  }

  if (cachedAutoCreatedHost) {
    console.info("[rag:pinecone]", {
      stage: "host:cache-hit",
      host: cachedAutoCreatedHost,
    });
    return cachedAutoCreatedHost;
  }

  ensureIndexPromise ??= ensureIndex(config).finally(() => {
    ensureIndexPromise = undefined;
  });

  cachedAutoCreatedHost = await ensureIndexPromise;
  return cachedAutoCreatedHost;
}

async function ensureIndex(config: PineconeConfig): Promise<string> {
  if (!config.indexName) {
    throw new Error("PineconeIndexName secret is required when PineconeHost is not set");
  }

  console.info("[rag:pinecone]", {
    stage: "ensure-index:describe:start",
    indexName: config.indexName,
    dimension: config.dimension,
  });
  const existing = await describeIndex(config, config.indexName);
  if (!existing) {
    console.info("[rag:pinecone]", {
      stage: "ensure-index:create:start",
      indexName: config.indexName,
      dimension: config.dimension,
      cloud: config.cloud,
      region: config.region,
    });
    await createIndex(config);
    return waitForIndexReady(config);
  }

  validateIndex(config, existing);
  if (existing.status?.ready && existing.host) {
    console.info("[rag:pinecone]", {
      stage: "ensure-index:ready",
      indexName: config.indexName,
      host: existing.host,
    });
    return normalizeHost(existing.host);
  }

  return waitForIndexReady(config);
}

async function createIndex(config: PineconeConfig): Promise<void> {
  await pineconeControlPlaneRequest(config, "/indexes", {
    name: config.indexName,
    dimension: config.dimension,
    metric: config.metric,
    spec: {
      serverless: {
        cloud: config.cloud,
        region: config.region,
      },
    },
  });
}

async function waitForIndexReady(config: PineconeConfig): Promise<string> {
  if (!config.indexName) {
    throw new Error("PineconeIndexName secret is required when PineconeHost is not set");
  }

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const index = await describeIndex(config, config.indexName);
    if (index) {
      validateIndex(config, index);
      if (index.status?.ready && index.host) {
        return normalizeHost(index.host);
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 5000));
  }

  throw new Error(`Pinecone index "${config.indexName}" was not ready after 120 seconds`);
}

async function describeIndex(
  config: PineconeConfig,
  indexName: string
): Promise<PineconeIndexDescription | undefined> {
  const response = await fetch(
    `https://api.pinecone.io/indexes/${encodeURIComponent(indexName)}`,
    {
      method: "GET",
      headers: pineconeControlPlaneHeaders(config),
    }
  );

  if (response.status === 404) {
    return undefined;
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Pinecone describe index failed: ${response.status} ${message}`);
  }

  return (await response.json()) as PineconeIndexDescription;
}

async function pineconeControlPlaneRequest(
  config: PineconeConfig,
  path: string,
  body: unknown
): Promise<void> {
  const response = await fetch(`https://api.pinecone.io${path}`, {
    method: "POST",
    headers: pineconeControlPlaneHeaders(config),
    body: JSON.stringify(body),
  });

  if (response.status === 409) {
    return;
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Pinecone control plane request failed: ${response.status} ${message}`);
  }
}

function pineconeControlPlaneHeaders(config: PineconeConfig): HeadersInit {
  return {
    "Api-Key": config.apiKey,
    "Content-Type": "application/json",
    "X-Pinecone-API-Version": PINECONE_API_VERSION,
  };
}

function validateIndex(config: PineconeConfig, index: PineconeIndexDescription): void {
  if (index.dimension !== undefined && index.dimension !== config.dimension) {
    throw new Error(
      `Pinecone index "${index.name}" has dimension ${index.dimension}, expected ${config.dimension}`
    );
  }

  if (index.metric && index.metric !== config.metric) {
    throw new Error(
      `Pinecone index "${index.name}" uses metric "${index.metric}", expected "${config.metric}"`
    );
  }
}

function readOptionalSecret(secretValue: () => string): string | undefined {
  try {
    const value = secretValue().trim();
    return value.length > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

function normalizeHost(host: string): string {
  return host.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function parseDimension(value: string | undefined): number {
  if (!value) {
    return DEFAULT_EMBEDDING_DIMENSION;
  }

  const dimension = Number.parseInt(value, 10);
  return Number.isFinite(dimension) && dimension > 0
    ? dimension
    : DEFAULT_EMBEDDING_DIMENSION;
}
