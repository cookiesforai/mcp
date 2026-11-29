import { mcpUrl } from "../site/mcp.ts";
import { listedNeeds, measuredStatus, type McpMeasurementStatus } from "../site/mcp-facts.ts";
import { mediansOf } from "../site/mcp-measured.ts";
import { absolute } from "../site/site.ts";
import type { Catalog } from "./catalog.ts";
import { answer, envelope, ident, notFound, page, type ToolAnswer } from "./envelope.ts";
import { rank } from "./rank.ts";

// Our stored MCP measurements (docs/mcp-facts, the same run /data/mcp-numbers.json publishes). Every number is a past
// observation on the run's day: never "alive now".

export const METHOD_URL = absolute("/method#mcp-numbers");

export const STATUS_MEANINGS: Record<McpMeasurementStatus, string> = {
  alive: "Listed its tools without a key that day.",
  needs_key: "Asked for a key or sign-in (for example HTTP 401) that day. Not downtime.",
  not_run: "Not started by us (see notRunNeeds). Not a failed test.",
  down: "Did not answer that day.",
  error: "Answered that day in a way we could not measure.",
};

export const MEASUREMENT_STATUSES = Object.keys(STATUS_MEANINGS) as McpMeasurementStatus[];

/** Did the server ask for a key? true when it answered 401, false when it answered without one, null when unknown. */
const neededKey = (status: McpMeasurementStatus) => (status === "needs_key" ? true : status === "alive" ? false : null);

/** One server's stored row as the MCP tools give it; null numbers are numbers we do not have. */
export function measurementRow(cat: Catalog, slug: string) {
  const { run } = cat.facts;
  const stored = run?.servers.find((s) => s.slug === slug);
  if (!run || !stored) return undefined;
  const status = measuredStatus(stored);
  return {
    slug,
    name: cat.mcp.find((m) => m.slug === slug)?.name ?? slug,
    measuredOn: run.date,
    status,
    statusMeaning: STATUS_MEANINGS[status],
    neededKey: neededKey(status),
    notRunNeeds: status === "not_run" ? (listedNeeds(slug) ?? null) : null,
    toolCount: stored.toolCount ?? null,
    toolListTokens: stored.toolListTokens ?? null,
    perCall: stored.perCall?.ok === true ? { tool: stored.perCall.tool, tokens: stored.perCall.tokens } : null,
    method: METHOD_URL,
    url: absolute(mcpUrl({ slug })),
  };
}

/** The typical server of the same run, which a server page compares against. */
export function runMedian(cat: Catalog) {
  const m = mediansOf(cat.facts.run?.servers ?? []);
  return {
    toolListTokens: m.toolList,
    toolListServers: m.toolListCount,
    perCallTokens: m.perCall,
    perCallServers: m.perCallCount,
    firstQuestionTokens: m.firstQuestion,
    firstQuestionServers: m.firstQuestionCount,
  };
}

export const measurementsCoverage = (cat: Catalog) => {
  const n = cat.facts.run?.servers.length ?? 0;
  return {
    total: n,
    note: cat.facts.date
      ? `Our own measurement of ${n} listed MCP servers, run on ${cat.facts.date}. Past observations on that day, not live status: a server may have changed since. Tool-list tokens count the tool definitions only (${cat.facts.tokenizer}), not the whole cost of a conversation; one fixed call is not an average workload.`
      : "We hold no stored MCP measurement.",
  };
};

export const MEASUREMENT_SORTS = ["name", "tool_list_tokens", "tool_list_tokens_desc", "tool_count", "tool_count_desc", "per_call_tokens"] as const;
export type MeasurementSort = (typeof MEASUREMENT_SORTS)[number];

export type QueryMeasurementsArgs = {
  slugs?: string[];
  query?: string;
  status?: McpMeasurementStatus | McpMeasurementStatus[];
  maxToolListTokens?: number;
  sort?: MeasurementSort;
  limit?: number;
  cursor?: string;
};

type Row = NonNullable<ReturnType<typeof measurementRow>>;

/** Known numbers in order, unknown (null) ones after them in name order: never ranked as 0. */
function byNumber(value: (r: Row) => number | null, desc: boolean) {
  return (a: Row, b: Row) => {
    const x = value(a);
    const y = value(b);
    if (x === null || y === null) return x === y ? a.name.localeCompare(b.name) : x === null ? 1 : -1;
    return (desc ? y - x : x - y) || a.name.localeCompare(b.name);
  };
}

const SORTERS: Record<MeasurementSort, (a: Row, b: Row) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  tool_list_tokens: byNumber((r) => r.toolListTokens, false),
  tool_list_tokens_desc: byNumber((r) => r.toolListTokens, true),
  tool_count: byNumber((r) => r.toolCount, false),
  tool_count_desc: byNumber((r) => r.toolCount, true),
  per_call_tokens: byNumber((r) => r.perCall?.tokens ?? null, false),
};

export function queryMeasurements(cat: Catalog, args: QueryMeasurementsArgs): ToolAnswer {
  let rows = (cat.facts.run?.servers ?? []).map((s) => measurementRow(cat, s.slug)!).filter(Boolean);
  if (args.slugs?.length) {
    const wanted = new Set(args.slugs.map(ident));
    rows = rows.filter((r) => wanted.has(r.slug));
  }
  if (args.query?.trim()) {
    const servers = rank(cat.mcp, args.query, (s) => ({ names: [s.name, s.slug], strong: [s.category], fields: [s.summary, ...s.useItWhen] }));
    const hit = new Set(servers.map((s) => s.slug));
    rows = rows.filter((r) => hit.has(r.slug));
  }
  if (args.status !== undefined) {
    const statuses = new Set(Array.isArray(args.status) ? args.status : [args.status]);
    rows = rows.filter((r) => statuses.has(r.status));
  }
  if (args.maxToolListTokens !== undefined) rows = rows.filter((r) => r.toolListTokens !== null && r.toolListTokens <= args.maxToolListTokens!);
  rows.sort(SORTERS[args.sort ?? "name"]);
  const paged = page(rows, args.limit ?? 20, args.cursor);
  if ("error" in paged) return notFound(paged.error);
  return answer(
    envelope(
      { matched: rows.length, results: paged.rows, nextCursor: paged.nextCursor, tokenizer: cat.facts.tokenizer ?? null, median: runMedian(cat) },
      paged.rows.length,
      measurementsCoverage(cat),
      cat.facts.date ?? null,
    ),
  );
}
