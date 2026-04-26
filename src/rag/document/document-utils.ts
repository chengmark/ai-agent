import type { Query } from "encore.dev/api";

export interface ListDocumentsRequest {
  q?: Query<string>;
}

export interface GetDocumentRequest {
  id: string;
}
