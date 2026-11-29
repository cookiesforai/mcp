// Search ranking for the MCP tools (brief of 26 November 2026, fix 6): an exact name or slug first, then a name that
// starts with the query, then meaningful words, names above strong fields (category) above the rest. Stop words never
// count, so "the best database for my app" ranks on "database" and "app".

const STOP_WORDS = new Set(
  "a an and are as at be best by can do does for from good how i in into is it its me my of on or our please show some that the their them this to top use using want what which with without you your".split(" "),
);

export const normal = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** The words of a query that carry meaning. */
export const queryWords = (query: string) =>
  normal(query)
    .split(/[^a-z0-9.+#-]+/)
    .map((w) => w.replace(/^[.+-]+|[.+-]+$/g, ""))
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

export type RankKeys = { names: string[]; strong?: string[]; fields?: string[] };

/** A query split once per search, never once per record (ship review fcf3b71f, finding 3). */
export type Prepared = { q: string; words: string[] };
export function prepare(query: string): Prepared {
  return { q: normal(query), words: queryWords(query) };
}

/** A score above 0 is a hit. */
export function score({ q, words }: Prepared, keys: RankKeys): number {
  const names = keys.names.map(normal);
  let n = 0;
  if (q.length > 0 && names.some((name) => name === q)) n += 1000;
  else if (q.length > 1 && names.some((name) => name.startsWith(q))) n += 500;
  const nameWords = new Set(names.flatMap((name) => name.split(/[^a-z0-9.+#]+/)));
  const strong = (keys.strong ?? []).map(normal).join(" ");
  const rest = (keys.fields ?? []).map(normal).join(" ");
  for (const w of words) {
    if (nameWords.has(w)) n += 4;
    else if (names.some((name) => name.includes(w))) n += 3;
    if (strong.includes(w)) n += 2;
    if (rest.includes(w)) n += 1;
  }
  return n;
}

/** The hits, best first; ties by name. */
export function rank<T extends { name: string }>(items: T[], query: string, keys: (item: T) => RankKeys): T[] {
  const p = prepare(query);
  return items
    .map((item) => ({ item, n: score(p, keys(item)) }))
    .filter((h) => h.n > 0)
    .sort((a, b) => b.n - a.n || a.item.name.localeCompare(b.item.name))
    .map((h) => h.item);
}

/** True when every meaningful word of the prepared query is in the text (the change search: precise, newest first). */
export function matchesAll({ words }: Prepared, text: string[]) {
  const hay = text.map(normal).join(" ");
  return words.length > 0 && words.every((w) => hay.includes(w));
}
