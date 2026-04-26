import { cosineSimilarity } from "../embedding/cosine-similarity";
import { embedTexts } from "../embedding/embedding";
import { fixedSizeChunks } from "./fixed-size";
import { splitSentences } from "./sentence";
import { estimateTokens } from "./tokens";

export async function hybridChunks(
  text: string,
  maxChunkSize: number,
  overlapSentences: number,
  model: string,
  similarityThreshold: number,
  minChunkSize: number
): Promise<string[]> {
  const sentences = splitSentences(text);
  if (sentences.length <= 1) {
    return fixedSizeChunks(text, maxChunkSize, 0);
  }

  const topicParagraphs = await groupSentencesByTopic(
    sentences,
    model,
    similarityThreshold,
    minChunkSize
  );
  const baseChunks = splitParagraphsBySize(topicParagraphs, maxChunkSize);

  return applySentenceOverlap(baseChunks, overlapSentences);
}

async function groupSentencesByTopic(
  sentences: string[],
  model: string,
  similarityThreshold: number,
  minChunkSize: number
): Promise<string[][]> {
  const embeddings = await embedTexts(sentences, model);
  const paragraphs: string[][] = [];
  let current = [sentences[0]];

  for (let index = 1; index < sentences.length; index += 1) {
    const similarity = cosineSimilarity(embeddings[index - 1], embeddings[index]);
    if (similarity >= similarityThreshold) {
      current.push(sentences[index]);
      continue;
    }

    flushTopicParagraph(paragraphs, current, minChunkSize);
    current = [sentences[index]];
  }

  flushTopicParagraph(paragraphs, current, minChunkSize);
  return paragraphs;
}

function flushTopicParagraph(
  paragraphs: string[][],
  current: string[],
  minChunkSize: number
): void {
  if (current.length === 0) {
    return;
  }

  const currentTokens = estimateTokens(current.join(" "));
  const previous = paragraphs[paragraphs.length - 1];
  if (previous && currentTokens < minChunkSize) {
    previous.push(...current);
    return;
  }

  paragraphs.push([...current]);
}

function splitParagraphsBySize(
  paragraphs: string[][],
  maxChunkSize: number
): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentTokens = 0;

  for (const paragraph of paragraphs) {
    const paragraphTokens = estimateTokens(paragraph.join(" "));
    if (paragraphTokens > maxChunkSize) {
      flushChunk(chunks, current);
      current = [];
      currentTokens = 0;
      chunks.push(...splitOversizedParagraph(paragraph, maxChunkSize));
      continue;
    }

    if (currentTokens > 0 && currentTokens + paragraphTokens > maxChunkSize) {
      flushChunk(chunks, current);
      current = [];
      currentTokens = 0;
    }

    current.push(...paragraph);
    currentTokens += paragraphTokens;
  }

  flushChunk(chunks, current);
  return chunks;
}

function splitOversizedParagraph(
  paragraph: string[],
  maxChunkSize: number
): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentTokens = 0;

  for (const sentence of paragraph) {
    const sentenceTokens = estimateTokens(sentence);
    if (sentenceTokens > maxChunkSize) {
      flushChunk(chunks, current);
      current = [];
      currentTokens = 0;
      chunks.push(...fixedSizeChunks(sentence, maxChunkSize, 0).map((chunk) => [chunk]));
      continue;
    }

    if (currentTokens > 0 && currentTokens + sentenceTokens > maxChunkSize) {
      flushChunk(chunks, current);
      current = [];
      currentTokens = 0;
    }

    current.push(sentence);
    currentTokens += sentenceTokens;
  }

  flushChunk(chunks, current);
  return chunks;
}

function applySentenceOverlap(
  chunks: string[][],
  overlapSentences: number
): string[] {
  const overlapCount = Math.max(0, Math.floor(overlapSentences));
  return chunks
    .map((chunk, index) => {
      const previous = chunks[index - 1] ?? [];
      const overlap = overlapCount > 0 ? previous.slice(-overlapCount) : [];
      return [...overlap, ...chunk].join(" ").trim();
    })
    .filter(Boolean);
}

function flushChunk(chunks: string[][], current: string[]): void {
  if (current.length > 0) {
    chunks.push([...current]);
  }
}
