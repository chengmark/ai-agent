import { Bucket } from "encore.dev/storage/objects";

export const documents = new Bucket("rag-documents", {
  versioned: true,
});
