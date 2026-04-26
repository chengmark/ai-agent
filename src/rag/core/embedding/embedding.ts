import { mkdir } from "node:fs/promises";
import path from "node:path";
import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";

import {
  DEFAULT_NORMALIZE,
  DEFAULT_POOLING_METHOD,
} from "./embedding-constants";
import { renderProgressBar, withTimeout } from "../utils";

type TransformersEnv = {
  cacheDir?: string;
};

type TransformersProgressEvent = {
  status?: string;
  file?: string;
  name?: string;
  progress?: number;
  loaded?: number;
  total?: number;
};

type PipelineFactory = (
  task: string,
  model: string,
  options?: {
    progress_callback?: (event: TransformersProgressEvent) => void;
  }
) => Promise<unknown>;

export interface EmbeddingOptions {
  model?: string;
  fallbackVectorDimensions?: number;
}

interface ModelState {
  embeddingsCache: Map<string, Promise<number[]>>;
  embeddingPipeline: FeatureExtractionPipeline | null;
  pipelinePromise: Promise<FeatureExtractionPipeline> | null;
}

export interface EmbeddingModelInfo {
  model: string;
  loaded: boolean;
  cacheSize: number;
}

export interface EmbeddingCacheStats {
  size: number;
  keys: string[];
}

const modelStates = new Map<string, ModelState>();
const MODEL_LOAD_TIMEOUT_MS = 600 * 1000;
const SLOW_EMBEDDING_LOG_MS = 1000;
const TRANSFORMERS_CACHE_DIR =
  process.env.TRANSFORMERS_CACHE ??
  path.join(process.cwd(), ".cache", "huggingface", "transformers");
let transformersEnvConfigured = false;

export async function embedTexts(
  texts: string[],
  model: string
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const started = Date.now();
  console.info("[rag:embedding]", {
    stage: "start",
    model,
    textCount: texts.length,
    totalChars: texts.reduce((total, text) => total + text.length, 0),
  });
  const embeddings: number[][] = [];
  for (const text of texts) {
    embeddings.push(await embedText(text, { model }));
  }
  console.info("[rag:embedding]", {
    stage: "done",
    model,
    elapsedMs: Date.now() - started,
    embeddingCount: embeddings.length,
    dimensions: embeddings[0]?.length ?? 0,
  });
  return embeddings;
}

export async function prewarmEmbeddingModel(
  model: string,
  reason: string
): Promise<void> {
  const started = Date.now();
  console.info("[rag:embedding]", {
    stage: "prewarm:start",
    model,
    reason,
    cacheDir: TRANSFORMERS_CACHE_DIR,
  });

  await initializePipeline(model);

  console.info("[rag:embedding]", {
    stage: "prewarm:done",
    model,
    reason,
    elapsedMs: Date.now() - started,
  });
}

export async function embedText(
  text: string,
  options: EmbeddingOptions = {}
): Promise<number[]> {
  const model = options.model ?? "Xenova/bge-large-en-v1.5";
  const state = getModelState(model);
  const cached = state.embeddingsCache.get(text);
  if (cached) {
    console.info("[rag:embedding]", {
      stage: "text-cache-hit",
      model,
      textChars: text.length,
    });
    return cached;
  }

  const embeddingPromise = computeEmbedding(text, options).catch((error) => {
    state.embeddingsCache.delete(text);
    throw error;
  });
  state.embeddingsCache.set(text, embeddingPromise);
  return embeddingPromise;
}

export function getModelInfo(model: string): EmbeddingModelInfo {
  const state = getModelState(model);
  return {
    model,
    loaded: Boolean(state.embeddingPipeline),
    cacheSize: state.embeddingsCache.size,
  };
}

export function clearEmbeddingCache(model: string, unloadModel = false): void {
  const state = getModelState(model);
  state.embeddingsCache.clear();
  if (unloadModel) {
    state.embeddingPipeline = null;
    state.pipelinePromise = null;
  }
}

export function getEmbeddingCacheStats(model: string): EmbeddingCacheStats {
  const state = getModelState(model);
  return {
    size: state.embeddingsCache.size,
    keys: Array.from(state.embeddingsCache.keys()),
  };
}

async function computeEmbedding(
  text: string,
  options: EmbeddingOptions
): Promise<number[]> {
  const started = Date.now();
  const model = options.model ?? "Xenova/bge-large-en-v1.5";
  const embeddingPipeline = await initializePipeline(model);

  const result = await embeddingPipeline(text, {
    pooling: DEFAULT_POOLING_METHOD,
    normalize: DEFAULT_NORMALIZE,
  });
  const embedding = normalizeSingleEmbeddingOutput(result);
  const elapsedMs = Date.now() - started;
  if (elapsedMs >= SLOW_EMBEDDING_LOG_MS) {
    console.info("[rag:embedding]", {
      stage: "embed-text:slow",
      model,
      elapsedMs,
      textChars: text.length,
      dimensions: embedding.length,
    });
  }

  if (embedding.length === 0 && options.fallbackVectorDimensions) {
    return Array.from({ length: options.fallbackVectorDimensions }, () => 0);
  }

  return embedding;
}

async function initializePipeline(model: string): Promise<FeatureExtractionPipeline> {
  const state = getModelState(model);
  if (state.embeddingPipeline) {
    console.info("[rag:embedding]", {
      stage: "load-extractor:cache-hit-ready",
      model,
    });
    return state.embeddingPipeline;
  }

  if (state.pipelinePromise) {
    console.info("[rag:embedding]", {
      stage: "load-extractor:reuse-inflight",
      model,
    });
    return state.pipelinePromise;
  }

  const started = Date.now();
  console.info("[rag:embedding]", {
    stage: "load-extractor:start",
    model,
    timeoutMs: MODEL_LOAD_TIMEOUT_MS,
  });

  state.pipelinePromise = withTimeout(
    loadPipeline(model, started),
    MODEL_LOAD_TIMEOUT_MS,
    `embedding model "${model}" did not load within ${Math.round(
      MODEL_LOAD_TIMEOUT_MS / 1000
    )} seconds`
  ).catch((error) => {
    state.pipelinePromise = null;
    console.error("[rag:embedding]", {
      stage: "load-extractor:failed",
      model,
      elapsedMs: Date.now() - started,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  });

  return state.pipelinePromise;
}

async function loadPipeline(
  model: string,
  started: number
): Promise<FeatureExtractionPipeline> {
  await configureTransformersEnv();
  const loaded = await (pipeline as unknown as PipelineFactory)(
    "feature-extraction",
    model,
    {
      device: "cpu",
      progress_callback: createModelLoadProgressLogger(model, started),
    } as {
      device: "cpu";
      progress_callback: (event: TransformersProgressEvent) => void;
    }
  );

  const state = getModelState(model);
  state.embeddingPipeline = loaded as FeatureExtractionPipeline;
  console.info("[rag:embedding]", {
    stage: "load-extractor:done",
    model,
    elapsedMs: Date.now() - started,
  });
  return state.embeddingPipeline;
}

function getModelState(model: string): ModelState {
  let state = modelStates.get(model);
  if (!state) {
    state = {
      embeddingsCache: new Map<string, Promise<number[]>>(),
      embeddingPipeline: null,
      pipelinePromise: null,
    };
    modelStates.set(model, state);
  }
  return state;
}

function createModelLoadProgressLogger(
  model: string,
  started: number
): (event: TransformersProgressEvent) => void {
  const loggedMilestonesByFile = new Map<string, Set<number>>();

  return (event) => {
    if (event.status !== "progress" || event.progress === undefined) {
      return;
    }

    const file = event.file ?? event.name ?? "model";
    const progress = normalizeProgress(event.progress);
    const milestone = Math.min(100, Math.floor(progress / 10) * 10);
    const loggedMilestones = loggedMilestonesByFile.get(file) ?? new Set<number>();

    if (milestone === 0 || loggedMilestones.has(milestone)) {
      return;
    }

    loggedMilestones.add(milestone);
    loggedMilestonesByFile.set(file, loggedMilestones);
    console.info("[rag:embedding]", {
      stage: "load-extractor:progress",
      model,
      file,
      progressBar: renderProgressBar(progress),
      progressPercent: progress,
      loadedBytes: event.loaded,
      totalBytes: event.total,
      elapsedMs: Date.now() - started,
    });
  };
}

function normalizeProgress(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return 0;
  }

  return Math.round(value * 10) / 10;
}

async function configureTransformersEnv(): Promise<void> {
  if (transformersEnvConfigured) {
    return;
  }

  await mkdir(TRANSFORMERS_CACHE_DIR, { recursive: true });
  env.cacheDir = TRANSFORMERS_CACHE_DIR;
  transformersEnvConfigured = true;
  console.info("[rag:embedding]", {
    stage: "cache:configured",
    cacheDir: TRANSFORMERS_CACHE_DIR,
  });
}

function normalizeSingleEmbeddingOutput(
  output: { tolist: () => number[] | number[][] } | number[] | number[][]
): number[] {
  const value = Array.isArray(output) ? output : output.tolist();

  if (value.length === 0) {
    return [];
  }

  if (typeof value[0] === "number") {
    return value as number[];
  }

  return (value as number[][])[0] ?? [];
}

