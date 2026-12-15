import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve prerendered pages from the build output (no ISR/revalidation). The default "dummy" cache
// re-renders every request, and Cache Components renders hang in workerd (see knowledge/dev-notes.md).
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
