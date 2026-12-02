import type { LoadedMcpFacts, McpServer, Product, Skill, Source, Tool, TrackedChange } from "../site/types.ts";
import type { Service } from "../site/services.ts";
import { snapshot } from "../site/snapshot.ts";

/** Everything the MCP tools read. On the site it comes from the content loaders; here from data/catalog.json, which
 * scripts/export.ts writes from those same loaders. The tool modules take this and return an answer, so they are tested
 * without HTTP. */
export type Catalog = {
  skills: Skill[];
  sources: Source[];
  mcp: McpServer[];
  tools: Tool[];
  products: Product[];
  services: Service[];
  changes: TrackedChange[];
  facts: LoadedMcpFacts;
};

export function loadAll(): Catalog {
  return snapshot().catalog;
}
