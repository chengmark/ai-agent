import type { Query } from "encore.dev/api";

export interface ListDocumentsRequest {
  collectionId?: Query<string>;
  q?: Query<string>;
}

export interface GetDocumentRequest {
  id: string;
}
