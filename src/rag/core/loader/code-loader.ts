import type { DocumentLoader, LoadedDocument, LoadDocumentInput } from "./types";

export const codeLoader: DocumentLoader = {
  async load(input: LoadDocumentInput): Promise<LoadedDocument> {
    return {
      text: input.data.toString("utf8"),
      metadata: {
        loader: "code",
        language: inferLanguage(input.name),
      },
    };
  },
};

function inferLanguage(name: string): string | undefined {
  const extension = name.toLowerCase().split(".").pop();
  if (!extension) {
    return undefined;
  }

  const languages: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    go: "go",
    py: "python",
    rs: "rust",
    java: "java",
    cs: "csharp",
    cpp: "cpp",
    c: "c",
    h: "c",
    sql: "sql",
    json: "json",
    yaml: "yaml",
    yml: "yaml",
  };

  return languages[extension];
}
