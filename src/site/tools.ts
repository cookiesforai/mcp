import { snapshot } from "./snapshot.ts";
import { CHANGE_KINDS, type Tool, type ToolPrices } from "./types.ts";

export type { Tool, TrackedChange } from "./types.ts";

/** A tool as the answers give it: the plans only while confirmed; after a failed weekly check only the day it failed. */
export function publicTool<T extends { prices?: ToolPrices }>(t: T): Omit<T, "prices"> & { prices?: ToolPrices | { unconfirmed: string } } {
  if (!t.prices?.unconfirmed) return t;
  return { ...t, prices: { unconfirmed: t.prices.unconfirmed } };
}

export const toolUrl = (t: Pick<Tool, "slug">) => `/coding-agents/${t.slug}`;

/** One listed tool's changes, newest first (the snapshot keeps the site's order). */
export const toolChanges = (slug: string) => snapshot().catalog.changes.filter((c) => c.tool === slug);

/** A listed tool's status: its newest change of a status kind (shut down, renamed, acquired, access changed, replaced). */
export const toolStatus = (slug: string) => toolChanges(slug).find((c) => CHANGE_KINDS[c.kind].status);
