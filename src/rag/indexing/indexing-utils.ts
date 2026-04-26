import { APIError } from "encore.dev/api";

import { ALLOWED_INDEXING_EXTENSIONS } from "./indexing-constants";
import type { DocumentKind, SourceType } from "../types";

export interface IndexDocumentInput {
  collectionId: string;
  name: string;
  content?: string;
  contentBase64?: string;
  contentType?: string;
  kind?: DocumentKind;
  sourceType?: SourceType;
  sourceUri?: string;
  metadata?: Record<string, unknown>;
}

export function decodeContent(input: IndexDocumentInput): string {
  if (input.content !== undefined) {
    return input.content;
  }

  if (input.contentBase64 !== undefined) {
    return Buffer.from(input.contentBase64, "base64").toString("utf8");
  }

  return "";
}

export function validateAllowedExtension(name: string): void {
  const lower = name.toLowerCase();
  if (!ALLOWED_INDEXING_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
    throw APIError.invalidArgument("unsupported document extension");
  }
}

export function safeObjectName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 160) || "document.txt";
}

export function inferKind(name: string, sourceUri?: string): DocumentKind {
  if (sourceUri?.startsWith("http")) {
    return "url";
  }

  const lower = name.toLowerCase();
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) {
    return "md";
  }
  if (lower.endsWith(".pdf")) {
    return "pdf";
  }
  if (lower.endsWith(".txt")) {
    return "txt";
  }
  if (/\.(ts|tsx|js|jsx|go|py|rs|java|cs|cpp|c|h|sql|json|yaml|yml)$/.test(lower)) {
    return "code";
  }
  return "other";
}

export function inferContentType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) {
    return "text/markdown; charset=utf-8";
  }
  if (lower.endsWith(".json")) {
    return "application/json; charset=utf-8";
  }
  if (lower.endsWith(".pdf")) {
    return "application/pdf";
  }
  return "text/plain; charset=utf-8";
}

export function parseMetadata(
  value: Record<string, unknown> | string
): Record<string, unknown> {
  return typeof value === "string"
    ? (JSON.parse(value) as Record<string, unknown>)
    : value;
}

export function formatDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
