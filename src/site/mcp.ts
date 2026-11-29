import type { McpServer } from "./types.ts";

export type { McpServer } from "./types.ts";
export const mcpUrl = (s: Pick<McpServer, "slug">) => `/mcp/${s.slug}`;
