import { APIError } from "encore.dev/api";

import { ragDB } from "../db";
import { purgeDocumentsForCollection } from "../document/document-service";
import type { Collection } from "../types";
import { findCollectionById, listCollections } from "./collection-repository";
import {
  collectionIdForName,
  normalizeCollectionName,
  type CreateCollectionRequest,
} from "./collection-utils";

export interface ListCollectionsResponse {
  collections: Collection[];
}

export interface DeleteCollectionResponse {
  deleted: boolean;
}

export interface PurgeCollectionResponse {
  purged: boolean;
}

export async function getCollections(): Promise<ListCollectionsResponse> {
  return {
    collections: await listCollections(),
  };
}

export async function createCollection(
  req: CreateCollectionRequest
): Promise<Collection> {
  const name = normalizeCollectionName(req.name);
  const id = collectionIdForName(name);

  await ragDB.rawExec(
    `INSERT INTO rag_collections (id, name, description)
     VALUES ($1, $2, $3)
     ON CONFLICT (name)
     DO UPDATE SET description = EXCLUDED.description, updated_at = now()`,
    id,
    name,
    req.description ?? null
  );

  const collection = await findCollectionById(id);
  if (!collection) {
    throw APIError.internal("collection was saved but could not be loaded");
  }

  return collection;
}

export async function deleteCollection(id: string): Promise<DeleteCollectionResponse> {
  await purgeDocumentsForCollection(id);
  await ragDB.rawExec("DELETE FROM rag_collections WHERE id = $1", id);
  return { deleted: true };
}

export async function purgeCollectionById(id: string): Promise<PurgeCollectionResponse> {
  await purgeDocumentsForCollection(id);
  return { purged: true };
}
