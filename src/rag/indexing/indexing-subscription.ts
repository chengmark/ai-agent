import { Subscription } from "encore.dev/pubsub";

import { processIndexingJob } from "./indexing-job";
import { indexingRequested } from "./indexing-topic";

const _ = new Subscription(indexingRequested, "process-rag-indexing-job", {
  handler: async (event) => {
    await processIndexingJob(event.jobId);
  },
});
