
export function splitSentences(text: string): string[] {
    const segmenter = getSentenceSegmenter();
    if (segmenter) {
        return [...segmenter.segment(text)]
            .map((segment) => segment.segment.trim())
            .filter(Boolean);
    }

    return text
        .split(/(?<=[.!?。！？।])\s+|(?<=[。！？।])|[\r\n]+/)
        .map((sentence) => sentence.trim())
        .filter(Boolean);
}

function getSentenceSegmenter():
    | { segment: (input: string) => Iterable<{ segment: string }> }
    | undefined {
    const intlWithSegmenter = Intl as typeof Intl & {
        Segmenter?: new (
            locale?: string,
            options?: { granularity: "sentence" }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
    };

    if (!intlWithSegmenter.Segmenter) {
        return undefined;
    }

    return new intlWithSegmenter.Segmenter(undefined, {
        granularity: "sentence",
    });
}