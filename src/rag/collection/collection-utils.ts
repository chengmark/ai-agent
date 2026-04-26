import { APIError } from "encore.dev/api";

import { COLLECTION_ID_PREFIX } from "./collection-constants";

export interface CreateCollectionRequest {
  name: string;
  description?: string;
}

export interface CollectionRequest {
  id: string;
}

export function normalizeCollectionName(name: string): string {
  const normalized = name.trim();
  if (!normalized) {
    throw APIError.invalidArgument("collection name is required");
  }

  return normalized;
}

export function collectionIdForName(name: string): string {
  return `${COLLECTION_ID_PREFIX}${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
}
