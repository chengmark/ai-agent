type FeatureExtractionPipeline = (
  input: string | string[],
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ tolist: () => number[] | number[][] } | number[] | number[][]>;

const extractors = new Map<string, Promise<FeatureExtractionPipeline>>();

export async function embedTexts(
  texts: string[],
  model: string
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const extractor = await getExtractor(model);
  const output = await extractor(texts, { pooling: "mean", normalize: true });
  return normalizeEmbeddingOutput(output);
}

async function getExtractor(model: string): Promise<FeatureExtractionPipeline> {
  let extractor = extractors.get(model);
  if (!extractor) {
    extractor = import("@huggingface/transformers").then(({ pipeline }) =>
      pipeline("feature-extraction", model)
    ) as Promise<FeatureExtractionPipeline>;
    extractors.set(model, extractor);
  }

  return extractor;
}

function normalizeEmbeddingOutput(
  output: { tolist: () => number[] | number[][] } | number[] | number[][]
): number[][] {
  const value = Array.isArray(output) ? output : output.tolist();

  if (value.length === 0) {
    return [];
  }

  if (typeof value[0] === "number") {
    return [value as number[]];
  }

  return value as number[][];
}

export { cosineSimilarity } from "./cosine-similarity";
