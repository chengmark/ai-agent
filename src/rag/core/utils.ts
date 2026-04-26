export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string
): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}

export function renderProgressBar(progress: number): string {
  const width = 20;
  const completed = Math.max(
    0,
    Math.min(width, Math.round((progress / 100) * width))
  );
  return `[${"#".repeat(completed)}${"-".repeat(width - completed)}] ${progress.toFixed(1)}%`;
}
