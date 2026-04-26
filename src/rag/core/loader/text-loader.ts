import type { DocumentLoader, LoadedDocument, LoadDocumentInput } from "./types";

export const textLoader: DocumentLoader = {
  async load(input: LoadDocumentInput): Promise<LoadedDocument> {
    return {
      text: input.data.toString("utf8"),
      metadata: {
        loader: "text",
      },
    };
  },
};
