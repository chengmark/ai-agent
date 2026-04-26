"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Copy,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export type SnackbarStatus =
  | "queued"
  | "processing"
  | "succeeded"
  | "failed"
  | "error";

export interface SnackbarItem {
  id: string;
  title: string;
  detail?: string;
  errorDetails?: string;
  status: SnackbarStatus;
}

export function SnackbarStack({
  items,
  onDismiss,
}: {
  items: SnackbarItem[];
  onDismiss: (id: string) => void;
}) {
  const [expanded, setExpanded] = React.useState(true);
  const [detailsItem, setDetailsItem] = React.useState<SnackbarItem | null>(null);
  const [copied, setCopied] = React.useState(false);

  if (!items.length) return null;

  const activeCount = items.filter(
    (item) => item.status === "queued" || item.status === "processing"
  ).length;

  const detailsText = detailsItem
    ? detailsItem.errorDetails ?? detailsItem.detail ?? detailsItem.title
    : "";
  const formattedDetailsText = formatErrorDetails(detailsText);

  const copyDetails = async () => {
    if (!formattedDetailsText) return;
    await navigator.clipboard.writeText(formattedDetailsText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <>
    <div className="fixed bottom-md right-md z-50 w-[360px] rounded-md border border-hairline-strong bg-panel shadow-2xl shadow-black/35">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="flex min-h-10 w-full items-center gap-sm border-b border-hairline px-gutter text-left hover:bg-raised"
      >
        {activeCount ? (
          <Loader2 size={14} className="animate-spin text-outline" />
        ) : (
          <CheckCircle2 size={14} className="text-outline" />
        )}
        <span className="text-body-sm font-medium text-on-surface">
          Background activity
        </span>
        <span className="text-mono-label text-outline">
          {activeCount ? `${activeCount} running` : `${items.length} recent`}
        </span>
        <span className="ml-auto text-outline">
          {expanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </span>
      </button>

      {expanded ? (
        <div className="max-h-[320px] overflow-auto p-sm">
          <ol className="space-y-sm">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-md border border-hairline bg-surface-container-low p-sm"
              >
                <div className="flex items-start gap-sm">
                  <StatusIcon status={item.status} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-body-sm text-on-surface">
                      {item.title}
                    </div>
                    {item.detail ? (
                      <div className="mt-0.5 line-clamp-2 text-body-xs text-outline">
                        {item.detail}
                      </div>
                    ) : null}
                    {isErrorItem(item) ? (
                      <button
                        type="button"
                        className="mt-1 text-body-xs text-error underline decoration-error/40 underline-offset-2 hover:text-on-surface"
                        onClick={() => {
                          setCopied(false);
                          setDetailsItem(item);
                        }}
                      >
                        view details
                      </button>
                    ) : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1"
                    onClick={() => onDismiss(item.id)}
                    aria-label="Dismiss"
                  >
                    <X size={12} />
                  </Button>
                </div>
                {item.status === "queued" || item.status === "processing" ? (
                  <div className="mt-sm h-1 overflow-hidden rounded-full bg-base">
                    <div className="horizontal-shimmer h-full w-full rounded-full" />
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
    {detailsItem ? (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="error-details-title"
      >
        <div className="flex max-h-[80vh] w-full max-w-[720px] flex-col rounded-md border border-hairline-strong bg-panel shadow-2xl shadow-black/40">
          <div className="flex min-h-10 items-center gap-sm border-b border-hairline px-gutter">
            <CircleAlert size={14} className="text-error" />
            <div className="min-w-0 flex-1">
              <div
                id="error-details-title"
                className="truncate text-body-sm font-medium text-on-surface"
              >
                {detailsItem.title}
              </div>
              <div className="text-body-xs text-outline">Error details</div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void copyDetails()}
            >
              <Copy size={12} />
              {copied ? "copied" : "copy"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="px-2"
              onClick={() => setDetailsItem(null)}
              aria-label="Close error details"
            >
              <X size={12} />
            </Button>
          </div>
          <div className="overflow-auto p-gutter">
            <pre className="whitespace-pre-wrap rounded-md border border-hairline bg-base p-sm font-mono text-body-xs text-on-surface">
              {formattedDetailsText}
            </pre>
          </div>
        </div>
      </div>
    ) : null}
    </>
  );
}

function isErrorItem(item: SnackbarItem) {
  return (
    (item.status === "error" || item.status === "failed") &&
    Boolean(item.errorDetails ?? item.detail)
  );
}

function formatErrorDetails(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const parsed = tryParseJSON(trimmed);
  if (parsed.ok) {
    return formatStructuredValue(parsed.value);
  }

  const jsonStart = findJSONStart(trimmed);
  if (jsonStart > 0) {
    const prefix = trimmed.slice(0, jsonStart).trimEnd();
    const jsonText = trimmed.slice(jsonStart);
    const embedded = tryParseJSON(jsonText);
    if (embedded.ok) {
      return `${prefix}\n${formatStructuredValue(embedded.value)}`;
    }
  }

  return value;
}

function formatStructuredValue(value: unknown, indent = 0): string {
  const pad = " ".repeat(indent);
  const childIndent = indent + 2;

  if (value === null) return "null";

  if (typeof value === "string") {
    return formatStringValue(value, childIndent);
  }

  if (typeof value !== "object") {
    return String(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return value
      .map((item, index) => {
        const formatted = formatStructuredValue(item, childIndent);
        return `${pad}${index}:\n${indentMultiline(formatted, childIndent)}`;
      })
      .join("\n");
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return "{}";

  return entries
    .map(([key, entryValue]) => {
      const formatted = formatStructuredValue(entryValue, childIndent);
      if (formatted.includes("\n")) {
        return `${pad}${key}:\n${indentMultiline(formatted, childIndent)}`;
      }
      return `${pad}${key}: ${formatted}`;
    })
    .join("\n");
}

function formatStringValue(value: string, indent: number): string {
  const cleaned = cleanupEscapedDebugString(value);
  const parsed = tryParseJSON(cleaned.trim());
  if (parsed.ok) {
    return formatStructuredValue(parsed.value, indent);
  }

  if (cleaned.includes("\n")) {
    return cleaned;
  }

  return cleaned || "\"\"";
}

function indentMultiline(value: string, indent: number): string {
  const pad = " ".repeat(indent);
  return value
    .split("\n")
    .map((line) => `${pad}${line}`)
    .join("\n");
}

function cleanupEscapedDebugString(value: string): string {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, "\"")
    .replace(/\\\\/g, "\\");
}

function tryParseJSON(value: string):
  | { ok: true; value: unknown }
  | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(value) as unknown };
  } catch {
    return { ok: false };
  }
}

function findJSONStart(value: string): number {
  const objectIndex = value.indexOf("{");
  const arrayIndex = value.indexOf("[");
  if (objectIndex === -1) return arrayIndex;
  if (arrayIndex === -1) return objectIndex;
  return Math.min(objectIndex, arrayIndex);
}

function StatusIcon({ status }: { status: SnackbarStatus }) {
  if (status === "queued" || status === "processing") {
    return <Loader2 size={14} className="mt-0.5 animate-spin text-outline" />;
  }
  if (status === "failed" || status === "error") {
    return <CircleAlert size={14} className="mt-0.5 text-error" />;
  }
  return <CheckCircle2 size={14} className="mt-0.5 text-outline" />;
}

