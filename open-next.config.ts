import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  // Without a queue, stale pages are never regenerated after a deploy. The
  // Durable Object queue refreshes them without making the visitor wait.
  queue: doQueue,
  // Serve cached pages without loading the Next server bundle.
  enableCacheInterception: true,
});
