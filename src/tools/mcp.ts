import type { FreeTier } from "../site/content.ts";
import { mcpUrl, type McpServer } from "../site/mcp.ts";
import { SITE_NAME, absolute } from "../site/site.ts";
import type { Catalog } from "./catalog.ts";
import { SEARCH_LIMIT, answer, envelope, ident, newest, notFound, type ToolAnswer } from "./envelope.ts";
import { measurementRow, runMedian } from "./measurements.ts";
import { rank } from "./rank.ts";

const coverage = (cat: Catalog) => ({
  total: cat.mcp.length,
  note: `${cat.mcp.length} MCP servers we list and checked. Not every MCP server on the web; an empty result means none of ours matched. freeTier says whether it costs anything; pricingUrl is the publisher's pricing page, null when there is nothing to pay. We do not state prices.`,
});
const dataDate = (cat: Catalog) => newest(cat.mcp.map((s) => s.checked));

/** Where a server's facts come from: its repository, else the publisher's setup page, else the publisher. */
const sourceUrls = (s: McpServer) => [s.repo ? `https://github.com/${s.repo}` : (s.docsUrl ?? s.publisherUrl)];

export function searchMcp(cat: Catalog, args: { query: string; limit?: number; official?: boolean; freeTier?: FreeTier }): ToolAnswer {
  const pool = cat.mcp.filter((s) => (args.official === undefined || s.official === args.official) && (!args.freeTier || s.freeTier === args.freeTier));
  const hits = rank(pool, args.query, (s) => ({ names: [s.name, s.slug, s.registryName ?? ""], strong: [s.category.replace(/-/g, " ")], fields: [s.title, s.summary, s.publisher, ...s.useItWhen] }));
  const results = hits.slice(0, args.limit ?? SEARCH_LIMIT).map((s) => ({
    slug: s.slug,
    name: s.name,
    publisher: s.publisher,
    official: s.official,
    category: s.category,
    summary: s.summary,
    freeTier: s.freeTier,
    pricingUrl: s.pricingUrl ?? null,
    checked: s.checked,
    url: absolute(mcpUrl(s)),
    sourceUrls: sourceUrls(s),
    next: { tool: "get_mcp_server", arguments: { slug: s.slug } },
  }));
  return answer(envelope({ query: args.query, matched: hits.length, results }, results.length, coverage(cat), dataDate(cat)));
}

export function getMcpServer(cat: Catalog, { slug, detail }: { slug: string; detail?: "compact" | "full" }): ToolAnswer {
  const s = cat.mcp.find((x) => x.slug === ident(slug));
  if (!s) return notFound(`No MCP server ${slug.trim()} on ${SITE_NAME}`);
  const full = detail === "full";
  const m = measurementRow(cat, s.slug);
  const record = {
    slug: s.slug,
    name: s.name,
    summary: s.summary,
    category: s.category,
    publisher: s.publisher,
    official: s.official,
    freeTier: s.freeTier,
    cost: s.cost,
    pricingUrl: s.pricingUrl ?? null,
    remoteUrl: s.remoteUrl ?? null,
    registryName: s.registryName ?? null,
    repo: s.repo ? { href: `https://github.com/${s.repo}`, stars: s.stars ?? null, license: s.repoLicense ?? null, lastPush: s.lastPush ?? null, archived: s.archived === true } : null,
    clients: s.clients,
    requirements: s.requirements,
    connect: s.connect,
    measured: m
      ? {
          measuredOn: m.measuredOn,
          status: m.status,
          statusMeaning: m.statusMeaning,
          neededKey: m.neededKey,
          notRunNeeds: m.notRunNeeds,
          toolCount: m.toolCount,
          toolListTokens: m.toolListTokens,
          perCall: m.perCall,
          tokenizer: cat.facts.tokenizer ?? null,
          method: m.method,
          // The typical server of the same run, which the page compares against (query_mcp_measurements gives it too).
          ...(full ? { median: runMedian(cat) } : {}),
        }
      : null,
    ...(full ? { notFor: s.notFor, whatItDoes: s.whatItDoes, useItWhen: s.useItWhen, tools: s.tools, connectNote: s.connectNote, docsUrl: s.docsUrl, faq: s.faq } : {}),
    checked: s.checked,
    url: absolute(mcpUrl(s)),
    sourceUrls: sourceUrls(s),
  };
  return answer(envelope({ record }, 1, coverage(cat), dataDate(cat)));
}
