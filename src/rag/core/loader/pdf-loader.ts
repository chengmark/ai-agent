import type { DocumentLoader, LoadedDocument, LoadDocumentInput } from "./types";

export const pdfLoader: DocumentLoader = {
  async load(_input: LoadDocumentInput): Promise<LoadedDocument> {
    throw new Error("PDF loading requires a PDF text extraction adapter");
  },
};
