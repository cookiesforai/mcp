import { SITE_URL } from "../site/site.ts";

// One answer shape for every tool (brief of 26 November 2026, fix 4): the rows or the record, how many, what we hold and
// its limits, the data's date, where it comes from and its license. The same object goes out as structuredContent and,
// compact, as the text fallback.

export const DATA_LICENSE_ID = "CC BY 4.0";

/** Rows a catalogue search returns by default (max 25). Five rows with their summary, page, source and next call stay
 * under 4 KB; ten do not (measured 26 November 2026: about 6 to 7 KB for broad skill and MCP queries). */
export const SEARCH_LIMIT = 5;

export type Coverage = { total: number; note: string };

export function envelope<T extends object>(payload: T, count: number, coverage: Coverage, dataDate: string | null) {
  return { ...payload, count, coverage, dataDate, source: SITE_URL, license: DATA_LICENSE_ID };
}

export type ToolAnswer = {
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

/** A successful answer: structured content plus the same object as compact JSON text. */
export const answer = (data: object): ToolAnswer => ({
  content: [{ type: "text", text: JSON.stringify(data) }],
  structuredContent: data as Record<string, unknown>,
});

/** A lookup that found nothing, or a request we cannot answer: a tool error the client can see, not a normal result. */
export const notFound = (message: string, extra: object = {}): ToolAnswer => ({
  content: [{ type: "text", text: JSON.stringify({ error: message, ...extra }) }],
  isError: true,
});

/** An identifier as a client may send it: any case, stray spaces. */
export const ident = (s: string) => s.trim().toLowerCase();

/** The newest of some ISO days, or null. */
export const newest = (days: (string | undefined | null)[]) =>
  days.filter((d): d is string => typeof d === "string").sort().at(-1) ?? null;

/** Offset paging: the cursor is the index of the next row, as a string. */
export function page<T>(rows: T[], limit: number, cursor: string | undefined): { rows: T[]; nextCursor: string | null } | { error: string } {
  if (cursor !== undefined && !/^\d{1,6}$/.test(cursor)) return { error: "cursor must be a nextCursor value from an earlier answer" };
  const start = cursor === undefined ? 0 : Number(cursor);
  const slice = rows.slice(start, start + limit);
  return { rows: slice, nextCursor: start + limit < rows.length ? String(start + limit) : null };
}
