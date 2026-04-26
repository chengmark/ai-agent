import { api } from "encore.dev/api";

import {
  createCollection as createCollectionService,
  deleteCollection as deleteCollectionService,
  getCollections,
  purgeCollectionById,
  type DeleteCollectionResponse,
  type ListCollectionsResponse,
  type PurgeCollectionResponse,
} from "./collection-service";
import type {
  CollectionRequest,
  CreateCollectionRequest,
} from "./collection-utils";
import type { Collection } from "../types";

export const collections = api(
  { expose: true, method: "GET", path: "/rag/collections" },
  async (): Promise<ListCollectionsResponse> => getCollections()
);

export const createCollection = api(
  { expose: true, method: "POST", path: "/rag/collections" },
  async (req: CreateCollectionRequest): Promise<Collection> =>
    createCollectionService(req)
);

export const deleteCollection = api(
  { expose: true, method: "DELETE", path: "/rag/collections/:id" },
  async (req: CollectionRequest): Promise<DeleteCollectionResponse> =>
    deleteCollectionService(req.id)
);

export const purgeCollectionEndpoint = api(
  { expose: true, method: "POST", path: "/rag/collections/:id/purge" },
  async (req: CollectionRequest): Promise<PurgeCollectionResponse> =>
    purgeCollectionById(req.id)
);
