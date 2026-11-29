import { CHANGES_PATH } from "./changes.ts";
import { absolute } from "./site.ts";
import { CHANGE_KINDS, type TrackedChange } from "./types.ts";

/** One tracked change as the answers give it. Proof ids stay in the site's own files. */
export function changeRecord(c: TrackedChange) {
  return {
    id: c.id,
    url: absolute(`${CHANGES_PATH}#${c.id}`),
    date: c.date,
    approx: c.approx === true,
    kind: c.kind,
    kindLabel: CHANGE_KINDS[c.kind].label,
    subject: { name: c.about.name, type: c.about.type, maker: c.about.maker, website: c.about.website, url: c.about.path ? absolute(c.about.path) : null },
    what: c.what,
    sources: c.sources,
    pricing: c.pricing ?? null,
    changedAt: c.changedAt,
  };
}
