import { Topic } from "encore.dev/pubsub";

export interface IndexingRequestedEvent {
  jobId: string;
}

export const indexingRequested = new Topic<IndexingRequestedEvent>(
  "rag-indexing-requested",
  {
    deliveryGuarantee: "at-least-once",
  }
);
