import type { FreeTier } from "../site/content.ts";
import { mcpUrl } from "../site/mcp.ts";
import { SERVICE_JOBS, jobDecision, serviceFreeTier, serviceJob, serviceUrl, type Service, type ServiceJob } from "../site/services.ts";
import { SITE_NAME, absolute } from "../site/site.ts";
import type { Catalog } from "./catalog.ts";
import { SEARCH_LIMIT, answer, envelope, ident, newest, notFound, type ToolAnswer } from "./envelope.ts";
import { rank } from "./rank.ts";

// The company tools a builder or a coding agent picks while building an app (the /tools/<slug> pages on the site):
// databases, login, payments, hosting, email and the rest, plus business software with an AI side. Only record fields go out.

const coverage = (cat: Catalog) => ({
  total: cat.services.length,
  note: `${cat.services.length} company tools in ${new Set(cat.services.map((s) => s.job)).size} jobs (database, login, payments, hosting and others) that we list and checked, each next to its alternatives. Not every product; an empty result means none of ours matched. pricingUrl is the maker's pricing page, null when there is nothing to pay; cost is in plain words, we do not state prices.`,
});
const dataDate = (cat: Catalog) => newest(cat.services.map((s) => s.checked));
const sourceUrls = (s: Service) => [s.website];
const jobName = (job: string) => serviceJob(job)?.name ?? job;

/** Our own MCP server record for the product, when we list one: the next call for an agent that wants to connect it. */
const mcpLink = (cat: Catalog, s: Service) => {
  const m = s.mcp ? cat.mcp.find((x) => x.slug === s.mcp) : undefined;
  return m ? { slug: m.slug, url: absolute(mcpUrl(m)), next: { tool: "get_mcp_server", arguments: { slug: m.slug } } } : null;
};

export const SERVICE_JOB_SLUGS = SERVICE_JOBS.map((j) => j.slug) as [ServiceJob, ...ServiceJob[]];

export function searchServices(cat: Catalog, args: { query: string; limit?: number; job?: ServiceJob; freeTier?: FreeTier }): ToolAnswer {
  const pool = cat.services.filter((s) => (!args.job || s.job === args.job) && (!args.freeTier || s.freeTier === args.freeTier));
  const hits = rank(pool, args.query, (s) => ({ names: [s.name, s.slug], strong: [jobName(s.job), s.job.replace(/-/g, " "), s.maker], fields: [s.summary, ...s.bestFor] }));
  const results = hits.slice(0, args.limit ?? SEARCH_LIMIT).map((s) => ({
    slug: s.slug,
    name: s.name,
    maker: s.maker,
    job: s.job,
    jobName: jobName(s.job),
    summary: s.summary,
    freeTier: s.freeTier,
    pricingUrl: s.pricingUrl ?? null,
    mcpServer: s.mcp ?? null,
    checked: s.checked,
    url: absolute(serviceUrl(s)),
    sourceUrls: sourceUrls(s),
    next: { tool: "get_service", arguments: { slug: s.slug } },
  }));
  return answer(envelope({ query: args.query, matched: hits.length, results }, results.length, coverage(cat), dataDate(cat)));
}

export function getService(cat: Catalog, { slug, detail }: { slug: string; detail?: "compact" | "full" }): ToolAnswer {
  const s = cat.services.find((x) => x.slug === ident(slug));
  if (!s) return notFound(`No company tool ${slug.trim()} on ${SITE_NAME}`);
  const full = detail === "full";
  const decide = jobDecision(s.job);
  const record = {
    slug: s.slug,
    name: s.name,
    summary: s.summary,
    job: s.job,
    jobName: jobName(s.job),
    maker: s.maker,
    website: s.website,
    license: s.license,
    repo: s.repo ? `https://github.com/${s.repo}` : null,
    freeTier: s.freeTier,
    freeTierWords: serviceFreeTier(s),
    cost: s.cost,
    pricingUrl: s.pricingUrl ?? null,
    pricingOnRequest: s.salesLed === true,
    strength: s.strength,
    limit: s.limit,
    chooseIf: s.chooseIf ?? null,
    decision: decide && s.decision ? { label: decide.label, value: decide.values[s.decision].label, note: decide.values[s.decision].note } : null,
    agentSupport: s.agentSupport,
    agentLinks: s.agents ?? null,
    mcpServer: mcpLink(cat, s),
    alternatives: s.alternatives.map((a) => ({ slug: a, next: { tool: "get_service", arguments: { slug: a } } })),
    ...(full ? { whatItDoes: s.whatItDoes, bestFor: s.bestFor, notFor: s.notFor, decisionNote: s.decisionNote ?? null, faq: s.faq ?? [] } : {}),
    checked: s.checked,
    url: absolute(serviceUrl(s)),
    sourceUrls: sourceUrls(s),
  };
  return answer(envelope({ record }, 1, coverage(cat), dataDate(cat)));
}
