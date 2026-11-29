import { SITE_NAME, absolute } from "../site/site.ts";
import { publicTool, toolChanges, toolStatus, toolUrl, type Tool } from "../site/tools.ts";
import type { Catalog } from "./catalog.ts";
import { changeRow, statusLine } from "./changes.ts";
import { answer, envelope, ident, newest, notFound, type ToolAnswer } from "./envelope.ts";
import { rank } from "./rank.ts";

const coverage = (cat: Catalog) => ({
  total: cat.tools.length,
  note: `${cat.tools.length} AI coding agents, CLIs and editors we list and checked. Not every coding tool; an empty result means none of ours matched. pricingUrl is the maker's pricing page, null when there is nothing to pay. We do not state prices beyond the plans a maker's page showed on a dated check.`,
});
const dataDate = (cat: Catalog) => newest(cat.tools.map((t) => t.checked));
const sourceUrls = (t: Tool) => [t.website];
const status = (t: Tool) => {
  const s = toolStatus(t.slug);
  return s ? statusLine(s) : null;
};

/** The compact comparison row: enough to pick a tool, then get_tool for the rest. */
const compactRow = (t: Tool) => ({
  slug: t.slug,
  name: t.name,
  maker: t.maker,
  freeTier: t.freeTier,
  license: t.license,
  statusChange: status(t),
  checked: t.checked,
  url: absolute(toolUrl(t)),
  sourceUrls: sourceUrls(t),
  next: { tool: "get_tool", arguments: { slug: t.slug } },
});

/** The row for named tools: the comparison fields side by side. */
const compareRow = (t: Tool) => ({
  slug: t.slug,
  name: t.name,
  maker: t.maker,
  kind: t.kind,
  license: t.license,
  platforms: t.platforms,
  freeTier: t.freeTier,
  pricingUrl: t.pricingUrl ?? null,
  skills: t.skillsSupport,
  mcp: t.mcpSupport,
  statusChange: status(t),
  checked: t.checked,
  url: absolute(toolUrl(t)),
  sourceUrls: sourceUrls(t),
  next: { tool: "get_tool", arguments: { slug: t.slug } },
});

export function compareTools(cat: Catalog, { slugs, query }: { slugs?: string[]; query?: string }): ToolAnswer {
  if (slugs?.length) {
    const wanted = [...new Set(slugs.map(ident))];
    const found = wanted.map((s) => cat.tools.find((t) => t.slug === s)).filter((t): t is Tool => t !== undefined);
    const missingSlugs = wanted.filter((s) => !cat.tools.some((t) => t.slug === s));
    if (found.length === 0)
      return notFound(`No AI coding tool ${missingSlugs.join(", ")} on ${SITE_NAME}`, { missingSlugs, validSlugs: cat.tools.map((t) => t.slug) });
    const results = found.map(compareRow);
    return answer(envelope({ results, missingSlugs }, results.length, coverage(cat), dataDate(cat)));
  }
  const list = query?.trim() ? rank(cat.tools, query, (t) => ({ names: [t.name, t.slug], strong: [t.kind.replace(/-/g, " "), t.maker], fields: [t.summary, ...t.bestFor] })) : cat.tools;
  const results = list.map(compactRow);
  return answer(envelope({ query: query ?? null, results, missingSlugs: [] as string[] }, results.length, coverage(cat), dataDate(cat)));
}

export function getTool(cat: Catalog, { slug, detail }: { slug: string; detail?: "compact" | "full" }): ToolAnswer {
  const t = cat.tools.find((x) => x.slug === ident(slug));
  if (!t) return notFound(`No AI coding tool ${slug.trim()} on ${SITE_NAME}`);
  const full = detail === "full";
  const pub = publicTool(t);
  const s = toolStatus(t.slug);
  const record = {
    slug: t.slug,
    name: t.name,
    summary: t.summary,
    kind: t.kind,
    maker: t.maker,
    website: t.website,
    license: t.license,
    repo: t.repo ? { href: `https://github.com/${t.repo}`, stars: t.stars ?? null, lastPush: t.lastPush ?? null, archived: t.archived === true } : null,
    platforms: t.platforms,
    freeTier: t.freeTier,
    cost: t.cost,
    pricingUrl: t.pricingUrl ?? null,
    prices: pub.prices ?? null,
    strength: t.strength,
    limit: t.limit,
    alternatives: t.alternatives,
    statusChange: s ? (full ? changeRow(s) : statusLine(s)) : null,
    changes: toolChanges(t.slug).map(full ? changeRow : statusLine),
    // How it loads skills and connects MCP servers is setup prose: in full, and side by side in compare_coding_tools.
    ...(full ? { skills: t.skillsSupport, mcp: t.mcpSupport, whatItDoes: t.whatItDoes, bestFor: t.bestFor, notFor: t.notFor, faq: t.faq } : {}),
    checked: t.checked,
    url: absolute(toolUrl(t)),
    sourceUrls: sourceUrls(t),
  };
  return answer(envelope({ record }, 1, coverage(cat), dataDate(cat)));
}
