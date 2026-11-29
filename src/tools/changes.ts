import { CHANGE_KINDS, type ChangeKind, type SubjectType } from "../site/changes.ts";
import { changeRecord } from "../site/data.ts";
import type { TrackedChange } from "../site/tools.ts";
import type { Catalog } from "./catalog.ts";
import { answer, envelope, newest, notFound, page, type ToolAnswer } from "./envelope.ts";
import { matchesAll, prepare } from "./rank.ts";

/**
 * One tracked change as the MCP tools give it, from the /data/changes.json serializer (changeRecord): proof ids never
 * leave our files. eventDate is the day the change took effect or was announced, as the maker's source says it; checked
 * is the day we last confirmed its source links (the day we read them when no later check ran).
 */
export function changeRow(c: TrackedChange) {
  const r = changeRecord(c);
  return {
    id: r.id,
    subject: { name: r.subject.name, type: r.subject.type, maker: r.subject.maker },
    eventDate: r.date,
    approx: r.approx,
    kind: r.kind,
    what: r.what,
    sourceUrls: r.sources.map((s) => s.href),
    ...(r.pricing ? { pricingPage: { checked: r.pricing.checked, href: r.pricing.href } } : {}),
    checked: c.checked ?? c.read ?? null,
    url: r.url,
  };
}

/** The short form a comparison row carries: what changed and when. */
export const statusLine = (c: TrackedChange) => ({ id: c.id, eventDate: c.date, approx: c.approx === true, kind: c.kind, what: c.what });

export const changesCoverage = (cat: Catalog) => ({
  total: cat.changes.length,
  note: `${cat.changes.length} dated changes to AI tools and models that we track from the makers' own pages: shutdowns, renames, acquisitions, access, launches, features, licenses and prices. Not every change in AI; an empty result means we track no such change.`,
});

export type SearchChangesArgs = {
  query?: string;
  since?: string;
  until?: string;
  kinds?: ChangeKind[];
  subjectType?: SubjectType;
  limit?: number;
  cursor?: string;
};

export function searchChanges(cat: Catalog, args: SearchChangesArgs): ToolAnswer {
  const kinds = args.kinds?.length ? new Set(args.kinds) : undefined;
  const words = args.query?.trim() ? prepare(args.query) : undefined;
  const hits = cat.changes.filter(
    (c) =>
      (!args.since || c.date >= args.since) &&
      (!args.until || c.date <= args.until) &&
      (!kinds || kinds.has(c.kind)) &&
      (!args.subjectType || c.about.type === args.subjectType) &&
      (!words || matchesAll(words, [c.about.name, c.about.maker, c.what, c.headline ?? "", CHANGE_KINDS[c.kind].label])),
  );
  const paged = page(hits, args.limit ?? 20, args.cursor);
  if ("error" in paged) return notFound(paged.error);
  const results = paged.rows.map(changeRow);
  return answer(
    envelope(
      { query: args.query ?? null, matched: hits.length, results, nextCursor: paged.nextCursor },
      results.length,
      changesCoverage(cat),
      newest(cat.changes.map((c) => c.checked ?? c.read)),
    ),
  );
}
