import type { DocumentKind } from "../../types";

export interface LoadDocumentInput {
  name: string;
  kind: DocumentKind;
  contentType: string;
  data: Buffer;
}

export interface LoadedDocument {
  text: string;
  metadata: Record<string, unknown>;
}

export interface DocumentLoader {
  load(input: LoadDocumentInput): Promise<LoadedDocument>;
}
