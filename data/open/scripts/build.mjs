#!/usr/bin/env node
// Rebuilds every data file and README of this folder (data/open) from the CookiesForAI site repository.
// Usage: node data/open/scripts/build.mjs /path/to/cookiesforai
// Needs only Node 24 built-ins. Output is deterministic: stable sort, stable key order, no clock.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SITE = "https://cookiesforai.app";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, "..");
const src = process.argv[2] ? resolve(process.argv[2]) : null;
if (!src || !existsSync(join(src, "content", "mcp")) || !existsSync(join(src, "content", "changes"))) {
  console.error("Usage: node data/open/scripts/build.mjs /path/to/cookiesforai   (the site repository, with content/mcp and content/changes)");
  process.exit(1);
}

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // plain code-unit order, the same on every machine
const empty = (v) => v === undefined || v === null || v === "";
const orNull = (v) => (empty(v) ? null : v);

// ---------- CSV ----------
// RFC 4180: a field with a comma, a quote or a line break is quoted, its quotes doubled. Lines end in CRLF.
const csvField = (v) => {
  const s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const toCsv = (columns, rows) => [columns, ...rows.map((r) => columns.map((c) => r[c]))].map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";
const toJson = (value) => JSON.stringify(value, null, 2) + "\n";
const write = (rel, text) => {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const assertNoSeparator = (what, values) => {
  for (const v of values) if (String(v).includes("; ")) throw new Error(`${what} contains "; " (the list separator): ${v}`);
};

// ---------- MCP servers ----------
const mcpDir = join(src, "content", "mcp");
const mcpFiles = readdirSync(mcpDir).filter((f) => f.endsWith(".json")).sort(byText);

// The newest full measurement run, read the way the site reads it (lib/mcp-facts.ts), limited to listed servers.
const factsDir = join(src, "docs", "mcp-facts");
const runName = existsSync(factsDir) ? readdirSync(factsDir).filter((n) => /^full-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort(byText).at(-1) : undefined;
const run = runName ? readJson(join(factsDir, runName)) : undefined;
let listedNeeds = new Map();
const serversFile = join(src, "ops", "mcp-facts", "servers.mjs");
if (existsSync(serversFile)) {
  const { SERVERS } = await import(pathToFileURL(serversFile).href);
  listedNeeds = new Map(SERVERS.filter((s) => s.needs).map((s) => [s.slug, s.needs]));
}
// A server we never started reads not_run, also from an older run (the site's measuredStatus).
const measuredStatus = (row) => (row.status === "needs_key" && listedNeeds.has(row.slug) && /\bnot run\)$/.test(row.reason ?? "") ? "not_run" : row.status);
const measuredBySlug = new Map((run?.servers ?? []).map((s) => [s.slug, s]));

const mcp = mcpFiles.map((f) => {
  const s = readJson(join(mcpDir, f));
  const slug = f.replace(/\.json$/, "");
  const row = measuredBySlug.get(slug);
  const status = row ? measuredStatus(row) : null;
  const perCallOk = row?.perCall?.ok === true;
  assertNoSeparator(`mcp/${slug} clients`, s.clients ?? []);
  assertNoSeparator(`mcp/${slug} tools`, s.tools ?? []);
  return {
    id: s.id,
    slug,
    name: s.name,
    summary: s.summary,
    category: s.category,
    publisher: s.publisher,
    publisher_url: s.publisherUrl,
    official: s.official === true,
    repo: orNull(s.repo),
    repo_url: s.repo ? `https://github.com/${s.repo}` : null,
    github_stars: s.stars ?? null,
    repo_license: orNull(s.repoLicense),
    last_push: orNull(s.lastPush),
    archived: typeof s.archived === "boolean" ? s.archived : null,
    registry_name: orNull(s.registryName),
    in_mcp_registry: typeof s.registry?.listed === "boolean" ? s.registry.listed : null,
    remote_url: orNull(s.remoteUrl),
    docs_url: orNull(s.docsUrl),
    free_tier: s.freeTier,
    cost: s.cost,
    pricing_url: orNull(s.pricingUrl),
    clients: s.clients ?? [],
    tools: s.tools ?? [],
    measured_date: row ? run.date : null,
    measured_status: status,
    measured_needs: status === "not_run" ? orNull(listedNeeds.get(slug)) : null,
    tool_count: row?.toolCount ?? null,
    tool_list_tokens: row?.toolListTokens ?? null,
    call_tool: perCallOk ? row.perCall.tool : null,
    call_tokens: perCallOk ? row.perCall.tokens : null,
    checked: s.checked,
    changed_at: s.changedAt,
    url: `${SITE}/mcp/${slug}`,
  };
}).sort((a, b) => byText(a.slug, b.slug));

const MCP_COLUMNS = Object.keys(mcp[0]);
const mcpJson = mcp.map((r) => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  url: r.url,
  summary: r.summary,
  category: r.category,
  publisher: { name: r.publisher, url: r.publisher_url, official: r.official },
  links: { repo: r.repo_url, remote: r.remote_url, docs: r.docs_url, pricing: r.pricing_url },
  github: { repo: r.repo, stars: r.github_stars, license: r.repo_license, last_push: r.last_push, archived: r.archived },
  mcp_registry: { name: r.registry_name, listed: r.in_mcp_registry },
  free_tier: r.free_tier,
  cost: r.cost,
  clients: r.clients,
  tools: r.tools,
  measurement: r.measured_date === null ? null : {
    date: r.measured_date,
    status: r.measured_status,
    needs: r.measured_needs,
    tool_count: r.tool_count,
    tool_list_tokens: r.tool_list_tokens,
    call: r.call_tool === null ? null : { tool: r.call_tool, tokens: r.call_tokens },
  },
  checked: r.checked,
  changed_at: r.changed_at,
}));

// ---------- AI changelog ----------
const chDir = join(src, "content", "changes");
const toolsDir = join(src, "content", "tools");
const chFiles = readdirSync(chDir).filter((f) => f.endsWith(".json")).sort(byText);
const held = new Set(readJson(join(src, "lib", "what-happened-test.json")).heldBack);
const slugOf = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const proofDay = (id) => {
  const m = /^(?:ev|news)-(\d{4})(\d{2})(\d{2})-/.exec(id ?? "");
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
};
const KIND_LABELS = { "shut-down": "Shut down", renamed: "Renamed", acquired: "Acquisition announced", replaced: "Replaced", access: "Access changed", "model-retired": "Model retired", launch: "Launched", feature: "New feature", license: "License changed", country: "Country availability changed", price: "Price" };

const changes = chFiles.map((f) => {
  const id = f.replace(/\.json$/, "");
  const c = readJson(join(chDir, f));
  let name, type, maker, website, pageUrl;
  let key;
  if (c.tool) {
    const t = readJson(join(toolsDir, `${c.tool}.json`));
    ({ name, maker, website } = t);
    type = "tool";
    key = c.tool;
    pageUrl = `${SITE}/coding-agents/${c.tool}`;
  } else {
    ({ name, type, maker, website } = c.subject);
    key = slugOf(name);
    const pageKey = c.page?.slug ?? key;
    pageUrl = held.has(pageKey) ? null : `${SITE}/ai-changelog/tools/${pageKey}`;
  }
  if (!KIND_LABELS[c.kind]) throw new Error(`${id}: unknown kind ${c.kind}`);
  const proofs = [...c.sources.map((s) => s.proof), ...(c.kind === "price" && c.pricing ? [c.pricing.proof] : [])];
  const read = proofs.map(proofDay).filter(Boolean).sort(byText).at(-1);
  const sources = c.sources.map((s) => ({ name: s.name, url: s.href }));
  assertNoSeparator(`changes/${id} source names`, sources.map((s) => s.name));
  assertNoSeparator(`changes/${id} source urls`, sources.map((s) => s.url));
  return {
    id,
    _key: key,
    url: `${SITE}/ai-changelog#${id}`,
    date: c.date,
    approx: c.approx === true,
    kind: c.kind,
    kind_label: KIND_LABELS[c.kind],
    subject_name: name,
    subject_type: type,
    maker,
    subject_website: website,
    subject_page_url: pageUrl,
    what: c.what,
    source_names: sources.map((s) => s.name),
    source_urls: sources.map((s) => s.url),
    pricing_checked: c.pricing?.checked ?? null,
    pricing_url: c.pricing?.href ?? null,
    checked: c.checked ?? read ?? null,
    changed_at: c.changedAt,
  };
}).sort((a, b) => byText(b.date, a.date) || byText(a._key, b._key) || byText(a.id, b.id));

const CHANGE_COLUMNS = Object.keys(changes[0]).filter((k) => k !== "_key");
const changesFlat = changes.map(({ _key, ...r }) => r);
const changesJson = changesFlat.map((r) => ({
  id: r.id,
  url: r.url,
  date: r.date,
  approx: r.approx,
  kind: r.kind,
  kind_label: r.kind_label,
  subject: { name: r.subject_name, type: r.subject_type, maker: r.maker, website: r.subject_website, page_url: r.subject_page_url },
  what: r.what,
  sources: r.source_names.map((n, i) => ({ name: n, url: r.source_urls[i] })),
  pricing: r.pricing_checked === null ? null : { checked: r.pricing_checked, url: r.pricing_url },
  checked: r.checked,
  changed_at: r.changed_at,
}));

// ---------- dates and counts ----------
const day = (iso) => iso.slice(0, 10);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (iso) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const maxOf = (xs) => xs.filter(Boolean).sort(byText).at(-1);
const mcpDate = maxOf([...mcp.map((r) => r.checked), ...mcp.map((r) => day(r.changed_at)), run?.date]);
const chDate = maxOf([...changesFlat.map((r) => r.checked), ...changesFlat.map((r) => day(r.changed_at))]);
const dataDate = maxOf([mcpDate, chDate]);
const tokenizer = run?.tokenizer ?? null;
const statusCounts = {};
for (const r of mcp) if (r.measured_status) statusCounts[r.measured_status] = (statusCounts[r.measured_status] ?? 0) + 1;
const kindCounts = {};
for (const r of changesFlat) kindCounts[r.kind] = (kindCounts[r.kind] ?? 0) + 1;
const noChecked = changesFlat.filter((r) => r.checked === null).length;

const LICENSE_NAME = "CC BY 4.0";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const PUBLISHER = "CookiesForAI";
const licenseLine = "Our text and data: CC BY 4.0, credit cookiesforai.app. Each listed item keeps its own license.";

write("mcp-servers/mcp-servers.csv", toCsv(MCP_COLUMNS, mcp));
write("mcp-servers/mcp-servers.json", toJson({
  name: "CookiesForAI MCP servers",
  description: "MCP servers listed on CookiesForAI with the facts we checked and, where we could start the server, what we measured.",
  publisher: PUBLISHER,
  site: SITE,
  license: licenseLine,
  license_url: LICENSE_URL,
  data_date: mcpDate,
  row_count: mcp.length,
  measurement: run ? { date: run.date, tokenizer, status_counts: Object.fromEntries(Object.entries(statusCounts).sort(([a], [b]) => byText(a, b))) } : null,
  servers: mcpJson,
}));
write("ai-changelog/ai-changelog.csv", toCsv(CHANGE_COLUMNS, changesFlat));
write("ai-changelog/ai-changelog.json", toJson({
  name: "CookiesForAI AI changelog",
  description: "Dated changes to AI tools and models: shutdowns, renames, acquisitions, access changes, replacements, model retirements, launches and features, each with the maker's own source pages.",
  publisher: PUBLISHER,
  site: SITE,
  license: licenseLine,
  license_url: LICENSE_URL,
  data_date: chDate,
  row_count: changesFlat.length,
  changes: changesJson,
}));

// ---------- READMEs ----------
const cell = (v) => String(v).replaceAll("|", "\\|").replace(/\s+/g, " ");
const example = (rows, col) => {
  const hit = rows.find((r) => !empty(r[col]) && !(Array.isArray(r[col]) && r[col].length === 0));
  if (!hit) return "(always empty in this version)";
  let v = Array.isArray(hit[col]) ? hit[col].join("; ") : String(hit[col]);
  if (v.length > 70) v = v.slice(0, 67).trimEnd() + "...";
  return "`" + v.replaceAll("`", "'").replaceAll("|", "\\|") + "`";
};
const table = (meaning, rows, columns) =>
  ["| Column | Meaning | Example |", "|---|---|---|", ...columns.map((c) => `| \`${c}\` | ${cell(meaning[c])} | ${example(rows, c)} |`)].join("\n");

const mcpMeaning = {
  id: "Stable item id of the record on CookiesForAI. It does not change when the server is renamed.",
  slug: "Short name used in the page address.",
  name: "Product name of the MCP server.",
  summary: "One sentence from the record that says what the server is.",
  category: "Category slug from our own list (for example `databases`).",
  publisher: "Who publishes the server.",
  publisher_url: "The publisher's website.",
  official: "`true` when the company whose service it connects publishes it. `false` for a community server.",
  repo: "GitHub repository as owner/name. Empty when the code is not on GitHub.",
  repo_url: "Link to that repository. Empty when there is no repository.",
  github_stars: "GitHub star count when the facts were last read. Empty without a repository.",
  repo_license: "License of the repository as GitHub reports it. Empty without a repository.",
  last_push: "Date of the last push to the repository (YYYY-MM-DD). Empty without a repository.",
  archived: "`true` when GitHub marks the repository archived. Empty when we have no value.",
  registry_name: "Name in the official MCP Registry. Empty when it is not listed there.",
  in_mcp_registry: "`true` or `false` from our last look at the MCP Registry. Empty when we never looked.",
  remote_url: "Hosted endpoint, when the publisher runs one.",
  docs_url: "The publisher's MCP setup page, when the record has one.",
  free_tier: "`free`, `free-plan`, `trial` or `paid`, decided from the publisher's pricing page. This is whether there is a free tier, not a price.",
  cost: "One or two sentences from the record on license and who bills what. No prices.",
  pricing_url: "The publisher's page of plans or prices. Empty when there is nothing to pay.",
  clients: "MCP clients the publisher documents, joined with `; `.",
  tools: "Tool names the server exposes as its documentation lists them, joined with `; `. Empty when the record lists none.",
  measured_date: "Date of the measurement run that covers this server. Empty when no run covers it.",
  measured_status: "`alive`, `needs_key`, `not_run`, `down` or `error`. See the limits below.",
  measured_needs: "For `not_run`: what the server needs to start, from our listing. Otherwise empty.",
  tool_count: "Number of tools the server returned in its tool list. Only for `alive` servers.",
  tool_list_tokens: "Size of that tool list in tokens, counted with the tokenizer named in the JSON file. Only for `alive` servers.",
  call_tool: "Name of the one fixed read-only call we made, when it answered.",
  call_tokens: "Size of that answer in tokens. Empty when no call was made or it failed.",
  checked: "Date (YYYY-MM-DD) we last re-read the record's facts.",
  changed_at: "When a value or text of the record last changed (ISO 8601 with offset).",
  url: "The server's page on cookiesforai.app.",
};
const changeMeaning = {
  id: "Stable id of the change: date, subject and kind. It is also the anchor on the AI changelog page.",
  url: "Link to this change on the AI changelog page.",
  date: "Day the change took effect or was announced, as the maker's source states it (YYYY-MM-DD).",
  approx: "`true` when the source gives the day only roughly.",
  kind: "`shut-down`, `renamed`, `acquired`, `replaced`, `access`, `model-retired`, `launch`, `feature`, `license`, `country` or `price`.",
  kind_label: "Plain label for the kind.",
  subject_name: "The tool or model the change is about.",
  subject_type: "`tool` or `model`.",
  maker: "The company that makes it.",
  subject_website: "The subject's website.",
  subject_page_url: "Our page about this subject. Empty when it has none.",
  what: "One plain line saying what changed, taken from the maker's text.",
  source_names: "Names of the maker's source pages, joined with `; `.",
  source_urls: "Addresses of those pages in the same order, joined with `; `.",
  pricing_checked: "For `price` changes only: the day we read the maker's pricing page. Empty otherwise.",
  pricing_url: "For `price` changes only: that pricing page. Empty otherwise.",
  checked: "The most recent day we re-read the cited pages (YYYY-MM-DD).",
  changed_at: "When the entry was added or its text last changed (ISO 8601 with offset).",
};

const citeBlock = (title, date, path) => `## How to cite

> ${PUBLISHER}. *${title}*. ${longDate(date)}. ${SITE}${path}. ${LICENSE_NAME}.

Please link to ${SITE}${path} when you use the data.`;

const licenseBlock = `## Licence

${licenseLine}

${LICENSE_NAME}: ${LICENSE_URL}`;

const statusLine = Object.entries(statusCounts).sort(([a], [b]) => byText(a, b)).map(([k, n]) => `${n} \`${k}\``).join(", ");
const kindLine = Object.entries(kindCounts).sort(([a], [b]) => byText(a, b)).map(([k, n]) => `${k} ${n}`).join(", ");

write("mcp-servers/README.md", `# MCP servers on CookiesForAI

A table of MCP servers that CookiesForAI lists, with the facts we checked about each one and, for the servers we could start, what we measured. One row per server.

- Rows: ${mcp.length}
- Date of the data: ${longDate(mcpDate)}
- Files: \`mcp-servers.csv\` (flat) and \`mcp-servers.json\` (grouped)
- Source pages: ${SITE}/mcp

## Columns

The CSV is UTF-8 with CRLF line endings. A value with a comma, a quote or a line break is quoted. A list is joined with \`; \`. Empty means we have no value (see the limits). The JSON file has the same facts, grouped (publisher, links, github, mcp_registry, measurement), with a missing value written as \`null\`.

${table(mcpMeaning, mcp, MCP_COLUMNS)}

## How the data is collected and checked

Each server is one record file on the site. A record is written from the publisher's own documentation and repository. A script re-reads the facts it can read by machine (star count, last push, archived flag, listing in the MCP Registry) and sets the \`checked\` date only when that re-read worked. The \`changed_at\` date moves only when a value or text on the page really changed.

The measurement columns come from one run of our measurement job on ${longDate(run?.date ?? mcpDate)}. The job starts the server with a fixed input and no key, asks it for its tool list, and makes one fixed read-only call when the server has one. Sizes are counted in tokens with ${tokenizer ?? "the tokenizer named in the run"}. The run covered ${statusLine || "no servers"}.

## Known limits

- This is a small list, not every MCP server. ${mcp.length} servers is the size of the sample. We do not claim it is complete or representative of all MCP servers.
- The measurement is one point in time, on the date shown. A server can change the next day.
- \`needs_key\` means the server answered but wanted a key or sign-in, so we did not measure it. \`not_run\` means we did not start it. Neither means the server is broken.
- Measurement columns are empty unless the status is \`alive\`. The call columns are empty when the server has no fixed call or the call failed.
- Repository columns are empty for servers without a GitHub repository (${mcp.filter((r) => r.repo === null).length} of ${mcp.length}). Star counts and last push dates are read at one moment and move every week.
- \`free_tier\` says whether a free tier exists. It does not give prices, and plan details can change at the publisher.
- \`tools\` lists tool names as documented, at most 12 per server, and is empty for ${mcp.filter((r) => r.tools.length === 0).length} servers.
- \`docs_url\`, \`registry_name\`, \`remote_url\` and \`pricing_url\` are empty when the record has none.

${citeBlock("MCP servers on CookiesForAI (dataset)", mcpDate, "/mcp")}

${licenseBlock}
`);

write("ai-changelog/README.md", `# AI changelog from CookiesForAI

A table of dated changes to AI tools and models: shutdowns, renames, acquisitions, access changes, replacements, model retirements, launches and new features. One row per change, each with the maker's own source pages.

- Rows: ${changesFlat.length}
- Date of the data: ${longDate(chDate)}
- Files: \`ai-changelog.csv\` (flat) and \`ai-changelog.json\` (grouped)
- Source page: ${SITE}/ai-changelog
- Rows by kind: ${kindLine}
- Newest change date: ${longDate(changesFlat[0].date)}. Oldest: ${longDate(changesFlat.at(-1).date)}.

## Columns

The CSV is UTF-8 with CRLF line endings. A value with a comma, a quote or a line break is quoted. A list is joined with \`; \`. Empty means we have no value (see the limits). Rows are sorted newest first. The JSON file has the same facts, grouped (subject, sources, pricing), with a missing value written as \`null\`.

${table(changeMeaning, changesFlat, CHANGE_COLUMNS)}

## How the data is collected and checked

Each change is one record file on the site. A record names one subject, one kind of change and one line saying what changed, written only from the maker's own pages, and it lists those pages as sources. Press articles are not used as sources. A script re-reads the source links and sets the \`checked\` date when they answer. A price change must also carry the maker's pricing page and the day we read it.

## Known limits

- This is a log of changes we recorded. It is not complete, and it is not a list of everything that happened in AI.
- \`date\` is the day the maker's source gives. When the source says only "around" a day, \`approx\` is \`true\`.
- \`checked\` is the most recent day we re-read the cited pages. ${noChecked === 0 ? "Every row has a value." : `${noChecked} rows have no value.`}
- \`pricing_checked\` and \`pricing_url\` are empty unless the kind is \`price\`. ${kindCounts.price ? `This version has ${kindCounts.price} price rows.` : "This version has no price rows, so both columns are empty."}
- \`subject_page_url\` is empty when we have no page about the subject.
- \`what\` is one line. It is a summary of the maker's text, so read the source for the full wording.
- A change is dated by the maker's announcement. Later reversals are only in the log if we recorded them.

${citeBlock("AI changelog (dataset)", chDate, "/ai-changelog")}

${licenseBlock}
`);

write("README.md", `# CookiesForAI open data

CookiesForAI (${SITE}) is a directory of agent skills, MCP servers, AI coding tools and apps with checked facts, so that AI assistants and search engines can find and cite them. This folder holds two of its datasets as plain CSV and JSON files. The MCP server in this repository answers from the same records (see the README at the repository root).

## Datasets

| Dataset | What it is | Rows | Date of the data |
|---|---|---|---|
| [mcp-servers](mcp-servers/) | MCP servers we list, with checked facts and one measurement run | ${mcp.length} | ${longDate(mcpDate)} |
| [ai-changelog](ai-changelog/) | Dated changes to AI tools and models, with the maker's sources | ${changesFlat.length} | ${longDate(chDate)} |

Each folder has its own README with the column table, the method and the limits.

## Updates

The files are updated when the site's data changes. There is no fixed schedule. The date of the data is in each README and in each JSON file. To rebuild the files from the site's content folder run \`node data/open/scripts/build.mjs /path/to/cookiesforai\` from the repository root.

## How to cite

> ${PUBLISHER}. *CookiesForAI open data: MCP servers and AI changelog*. ${longDate(dataDate)}. ${SITE}.

Citation metadata is in \`CITATION.cff\`. Please link to the page of the item you use, for example ${SITE}/mcp or ${SITE}/ai-changelog.

${licenseBlock}

The full legal text: ${LICENSE_URL}legalcode

## Contact

${SITE}/contact
`);

write("LICENSE", `Creative Commons Attribution 4.0 International (CC BY 4.0)

The data and text in this repository are licensed under CC BY 4.0.

You may share and adapt them for any purpose, including commercially, if you give credit:
name "${PUBLISHER}", link to ${SITE}, link to the licence, and say if you made changes.

Licence summary: ${LICENSE_URL}
Official legal text: ${LICENSE_URL}legalcode

Each item listed in the data (an MCP server, a tool, a model) keeps its own license. This licence covers only our text and data.
`);

write("CITATION.cff", `cff-version: 1.2.0
message: "If you use this data, please cite it as below."
title: "CookiesForAI open data: MCP servers and AI changelog"
type: dataset
authors:
  - name: "${PUBLISHER}"
url: "${SITE}"
date-released: "${dataDate}"
license: CC-BY-4.0
abstract: "Two datasets from CookiesForAI: MCP servers with checked facts and one measurement run, and a dated log of changes to AI tools and models with the maker's source pages."
`);

console.log(`mcp-servers: ${mcp.length} rows, data date ${mcpDate}`);
console.log(`ai-changelog: ${changesFlat.length} rows, data date ${chDate}`);
