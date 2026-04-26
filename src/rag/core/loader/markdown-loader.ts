import type { DocumentLoader, LoadedDocument, LoadDocumentInput } from "./types";

export const markdownLoader: DocumentLoader = {
  async load(input: LoadDocumentInput): Promise<LoadedDocument> {
    return {
      text: input.data.toString("utf8"),
      metadata: {
        loader: "markdown",
      },
    };
  },
};
