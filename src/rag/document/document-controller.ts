import { api } from "encore.dev/api";

import {
  downloadDocument,
  getDocumentById as getDocumentByIdService,
  getDocuments,
  removeDocument as removeDocumentService,
  type DeleteDocumentResponse,
  type DownloadDocumentResponse,
  type GetDocumentResponse,
  type ListDocumentsResponse,
} from "./document-service";
import type { GetDocumentRequest, ListDocumentsRequest } from "./document-utils";

export const documents = api(
  { expose: true, method: "GET", path: "/rag/documents" },
  async (req: ListDocumentsRequest): Promise<ListDocumentsResponse> =>
    getDocuments(req.q)
);

export const getDocumentById = api(
  { expose: true, method: "GET", path: "/rag/documents/:id" },
  async (req: GetDocumentRequest): Promise<GetDocumentResponse> =>
    getDocumentByIdService(req.id)
);

export const downloadDocumentById = api(
  { expose: true, method: "GET", path: "/rag/documents/:id/download" },
  async (req: GetDocumentRequest): Promise<DownloadDocumentResponse> =>
    downloadDocument(req.id)
);

export const removeDocument = api(
  { expose: true, method: "DELETE", path: "/rag/documents/:id" },
  async (req: GetDocumentRequest): Promise<DeleteDocumentResponse> =>
    removeDocumentService(req.id)
);
