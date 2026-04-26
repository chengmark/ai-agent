export function fixedSizeChunks(
  text: string,
  chunkSize: number,
  overlap: number
): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  const step = Math.max(1, chunkSize - overlap);

  for (let start = 0; start < words.length; start += step) {
    const chunk = words.slice(start, start + chunkSize).join(" ").trim();
    if (chunk) {
      chunks.push(chunk);
    }
    if (start + chunkSize >= words.length) {
      break;
    }
  }

  return chunks;
}
