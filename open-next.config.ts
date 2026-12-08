import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Baseline runtime check. Add incremental caching only after testing revalidation.
export default defineCloudflareConfig();
