import { fixedSizeChunks } from "./fixed-size";
import { estimateTokens } from "./tokens";
import { cosineSimilarity, embedTexts } from "../embedding";
import { splitSentences } from "./sentence";

export async function semanticChunks(
  text: string,
  chunkSize: number,
  overlap: number,
  model: string,
  similarityThreshold: number,
  minChunkSize: number
): Promise<string[]> {
  const sentences = splitSentences(text);
  if (sentences.length <= 1) {
    return fixedSizeChunks(text, chunkSize, overlap);
  }

  const embeddings = await embedTexts(sentences, model);

  const chunks: string[] = [];
  let current = [sentences[0]];
  let currentTokens = estimateTokens(sentences[0]);

  for (let index = 1; index < sentences.length; index += 1) {
    const sentence = sentences[index];
    const sentenceTokens = estimateTokens(sentence);
    const isLastSentence = index === sentences.length - 1;

    if (sentenceTokens > chunkSize) {
      flushCurrent(chunks, current);
      chunks.push(...fixedSizeChunks(sentence, chunkSize, overlap));
      current = [];
      currentTokens = 0;
      continue;
    }

    const similarity = cosineSimilarity(
      embeddings[index - 1],
      embeddings[index]
    );
    const isSimilar = similarity >= similarityThreshold;
    const wouldOverflow = currentTokens + sentenceTokens > chunkSize;

    if (
      isLastSentence &&
      !isSimilar &&
      sentenceTokens >= minChunkSize
    ) {
      flushCurrent(chunks, current);
      chunks.push(sentence);
      current = [];
      currentTokens = 0;
      continue;
    }

    if ((isSimilar || isLastSentence) && !wouldOverflow) {
      current.push(sentence);
      currentTokens += sentenceTokens;
      continue;
    }

    flushCurrent(chunks, current);
    current = [sentence];
    currentTokens = sentenceTokens;
  }

  flushCurrent(chunks, current);

  return chunks;
}

function flushCurrent(chunks: string[], current: string[]): void {
  if (current.length > 0) {
    chunks.push(current.join(" "));
  }
}

