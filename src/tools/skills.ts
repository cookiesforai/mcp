import { SITE_NAME, absolute } from "../site/site.ts";
import { installCommands, repoUrl, skillLicenseChip, skillUrl, type Skill } from "../site/skills.ts";
import type { Catalog } from "./catalog.ts";
import { SEARCH_LIMIT, answer, envelope, ident, newest, notFound, type ToolAnswer } from "./envelope.ts";
import { rank } from "./rank.ts";

const coverage = (cat: Catalog) => ({
  total: cat.skills.length,
  note: `${cat.skills.length} agent skills we list and checked, from the makers' own GitHub accounts and large open-source repositories. Not every skill on the web; an empty result means none of ours matched.`,
});
const dataDate = (cat: Catalog) => newest(cat.skills.map((s) => s.checked));
const publisher = (cat: Catalog, s: Skill) => cat.sources.find((x) => x.repo === s.source)?.publisher ?? s.source;

export function searchSkills(cat: Catalog, { query, limit }: { query: string; limit?: number }): ToolAnswer {
  const hits = rank(cat.skills, query, (s) => ({ names: [s.name, s.skillName, s.slug, `${s.owner}/${s.slug}`], strong: [s.category], fields: [s.summary, ...s.useItWhen] }));
  const results = hits.slice(0, limit ?? SEARCH_LIMIT).map((s) => ({
    owner: s.owner,
    slug: s.slug,
    name: s.name,
    publisher: publisher(cat, s),
    summary: s.summary,
    license: skillLicenseChip(s.license),
    checked: s.checked,
    url: absolute(skillUrl(s)),
    sourceUrls: [repoUrl(s)],
    next: { tool: "get_skill", arguments: { owner: s.owner, slug: s.slug } },
  }));
  return answer(envelope({ query, matched: hits.length, results }, results.length, coverage(cat), dataDate(cat)));
}

export function getSkill(cat: Catalog, { owner, slug, detail }: { owner: string; slug: string; detail?: "compact" | "full" }): ToolAnswer {
  const s = cat.skills.find((x) => x.owner === ident(owner) && x.slug === ident(slug));
  if (!s) return notFound(`No skill ${owner.trim()}/${slug.trim()} on ${SITE_NAME}`);
  const full = detail === "full";
  const record = {
    owner: s.owner,
    slug: s.slug,
    name: s.name,
    skillName: s.skillName,
    summary: s.summary,
    category: s.category,
    publisher: publisher(cat, s),
    license: s.license,
    licenseNote: s.licenseNote,
    worksWith: s.worksWith,
    agentNote: s.agentNote,
    notFor: s.notFor,
    requirements: s.requirements,
    // The commands one per line: the open skills CLI route (any agent) when the skill has it, else every step in order.
    install: installCommands(s),
    installNote: s.installNote,
    installTested: s.installTest?.date ?? null,
    version: s.version,
    sourceUpdated: s.sourceUpdated,
    ...(full ? { whatItDoes: s.whatItDoes, useItWhen: s.useItWhen, installSteps: s.install, installTest: s.installTest, faq: s.faq } : {}),
    checked: s.checked,
    url: absolute(skillUrl(s)),
    sourceUrls: [repoUrl(s)],
  };
  return answer(envelope({ record }, 1, coverage(cat), dataDate(cat)));
}
