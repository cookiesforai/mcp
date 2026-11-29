import { snapshot } from "./snapshot.ts";
import type { McpMeasurementStatus } from "./types.ts";

export type { LoadedMcpFacts, McpMeasurementStatus } from "./types.ts";

/** The key or sign-in a listed server needs before we can measure it, if any. */
export const listedNeeds = (slug: string): string | undefined => snapshot().needs[slug];

/**
 * The status we publish for one stored row: not_run for a server we never started, also when an older run stored it as
 * needs_key with "(from our listing, not run)". A real needs_key (the server answered 401) stays needs_key.
 */
export function measuredStatus(server: { slug: string; status: McpMeasurementStatus; reason?: string }): McpMeasurementStatus {
  if (server.status === "needs_key" && listedNeeds(server.slug) && /\bnot run\)$/.test(server.reason ?? "")) return "not_run";
  return server.status;
}
