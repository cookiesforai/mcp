import type { FreeTier } from "../site/content.ts";
import { productUrl, type Product, type ProductCategory } from "../site/products.ts";
import { SITE_NAME, absolute } from "../site/site.ts";
import type { Catalog } from "./catalog.ts";
import { SEARCH_LIMIT, answer, envelope, ident, newest, notFound, type ToolAnswer } from "./envelope.ts";
import { rank } from "./rank.ts";

// The apps and brands behind /data/products.json: only the fields that file publishes. Proof ids stay in our files; the
// pages a record's facts come from are public, with the fields each covers.

const coverage = (cat: Catalog) => {
  const n = cat.products.length;
  const ai = cat.products.filter((p) => p.builtWithAi).length;
  return {
    total: n,
    note: `A small checked list of ${n} apps and brands by independent makers, not a general app search; an empty result means none of ours matched. builtWithAi is the maker's own statement, set for ${ai} of them and null where the maker says nothing. pricingUrl is null when there is nothing to pay; we never state prices.`,
  };
};
const dataDate = (cat: Catalog) => newest(cat.products.map((p) => p.checked));
const sourceUrls = (p: Product) => [...new Set(p.proofs.map((x) => x.href))];

export function searchApps(cat: Catalog, args: { query: string; limit?: number; category?: ProductCategory; freeTier?: FreeTier }): ToolAnswer {
  const pool = cat.products.filter((p) => (!args.category || p.category === args.category) && (!args.freeTier || p.freeTier === args.freeTier));
  const hits = rank(pool, args.query, (p) => ({ names: [p.name, p.slug], strong: [p.category.replace(/-/g, " "), p.maker], fields: [p.summary, ...p.bestFor, ...p.platforms] }));
  const results = hits.slice(0, args.limit ?? SEARCH_LIMIT).map((p) => ({
    slug: p.slug,
    name: p.name,
    maker: p.maker,
    category: p.category,
    type: p.type,
    platforms: p.platforms,
    freeTier: p.freeTier,
    summary: p.summary,
    builtWithAi: p.builtWithAi ? true : null,
    checked: p.checked,
    url: absolute(productUrl(p)),
    sourceUrls: [p.website],
    next: { tool: "get_app", arguments: { slug: p.slug } },
  }));
  return answer(envelope({ query: args.query, matched: hits.length, results }, results.length, coverage(cat), dataDate(cat)));
}

export function getApp(cat: Catalog, { slug, detail }: { slug: string; detail?: "compact" | "full" }): ToolAnswer {
  const p = cat.products.find((x) => x.slug === ident(slug));
  if (!p) return notFound(`No app ${slug.trim()} on ${SITE_NAME}`);
  const full = detail === "full";
  const record = {
    slug: p.slug,
    name: p.name,
    summary: p.summary,
    category: p.category,
    type: p.type,
    maker: p.maker,
    makerUrl: p.makerUrl,
    website: p.website,
    appStoreUrl: p.appStoreUrl ?? null,
    playUrl: p.playUrl ?? null,
    platforms: p.platforms,
    freeTier: p.freeTier,
    cost: p.cost,
    pricingUrl: p.pricingUrl ?? null,
    whatItDoes: p.whatItDoes,
    limit: p.limit,
    released: p.released ?? null,
    lastUpdate: p.lastUpdate ?? null,
    languages: p.languages,
    inAppPurchases: p.inAppPurchases ?? null,
    containsAds: p.containsAds ?? null,
    accountRequired: p.accountRequired ?? null,
    openSource: p.openSource ? { repo: p.openSource.repo } : null,
    privacyLabel: p.privacyLabel,
    aiFeature: p.aiFeature ?? null,
    builtWithAi: p.builtWithAi ?? null,
    ...(full ? { bestFor: p.bestFor, sources: p.proofs.map(({ href, covers }) => ({ href, covers })), listingRead: p.listingRead } : {}),
    checked: p.checked,
    url: absolute(productUrl(p)),
    sourceUrls: sourceUrls(p),
  };
  return answer(envelope({ record }, 1, coverage(cat), dataDate(cat)));
}
