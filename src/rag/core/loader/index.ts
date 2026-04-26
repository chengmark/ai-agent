import { codeLoader } from "./code-loader";
import { markdownLoader } from "./markdown-loader";
import { pdfLoader } from "./pdf-loader";
import { structuredLoader } from "./structured-loader";
import { textLoader } from "./text-loader";
import type { DocumentLoader, LoadedDocument, LoadDocumentInput } from "./types";

export async function loadDocument(
  input: LoadDocumentInput
): Promise<LoadedDocument> {
  return loaderFor(input).load(input);
}

function loaderFor(input: LoadDocumentInput): DocumentLoader {
  if (input.kind === "pdf" || input.contentType === "application/pdf") {
    return pdfLoader;
  }

  if (input.kind === "md") {
    return markdownLoader;
  }

  if (input.kind === "code") {
    return codeLoader;
  }

  if (isStructuredFile(input.name)) {
    return structuredLoader;
  }

  return textLoader;
}

function isStructuredFile(name: string): boolean {
  return /\.(json|ya?ml)$/i.test(name);
}

export type { DocumentLoader, LoadedDocument, LoadDocumentInput };
