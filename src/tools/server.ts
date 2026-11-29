import { z } from "zod";
import { CHANGE_KINDS, type ChangeKind } from "../site/changes.ts";
import { FREE_TIERS, isIsoDay, type FreeTier } from "../site/content.ts";
import { PRODUCT_CATEGORIES, type ProductCategory } from "../site/products.ts";
import { SITE_NAME, SITE_URL } from "../site/site.ts";
import { searchApps, getApp } from "./apps.ts";
import { loadAll } from "./catalog.ts";
import { searchChanges } from "./changes.ts";
import type { ToolAnswer } from "./envelope.ts";
import { getMcpServer, searchMcp } from "./mcp.ts";
import { MEASUREMENT_SORTS, MEASUREMENT_STATUSES, queryMeasurements } from "./measurements.ts";
import { OUTPUT } from "./schemas.ts";
import { getSkill, searchSkills } from "./skills.ts";
import { compareTools, getTool } from "./tools.ts";
import { MCP_SERVER_VERSION } from "./version.ts";

// The read-only MCP server's tools: names, descriptions, input and output schemas. app/api/mcp/route.ts registers them.
// Every tool only reads our own content files; MCP clients and connector directories read these hints. Descriptions are
// short on purpose: a client sends them to the model with every question (we measure other servers on exactly this).

export const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

// Input bounds (ship review fcf3b71f, finding 3): a 210 KB query took 2.9 s. Free text and identifiers stop at 200
// characters; arrays are capped.
const MAX_TEXT = 200;
const text = z.string().max(MAX_TEXT);
const id = z.string().min(1).max(MAX_TEXT);
const query = z.string().min(2).max(MAX_TEXT);
const day = z.string().refine(isIsoDay, "must be a real calendar day as YYYY-MM-DD");
const cursor = z.string().max(20).optional();
const searchLimit = z.number().int().min(1).max(25).optional().describe("default 5, max 25");
const detail = z.enum(["compact", "full"]).optional().describe("compact (default) or full");
const freeTier = z.enum(Object.keys(FREE_TIERS) as [FreeTier, ...FreeTier[]]);
const kinds = Object.keys(CHANGE_KINDS) as [ChangeKind, ...ChangeKind[]];
const appCategories = PRODUCT_CATEGORIES.map((c) => c.slug) as [ProductCategory, ...ProductCategory[]];
const statuses = MEASUREMENT_STATUSES as [(typeof MEASUREMENT_STATUSES)[number], ...typeof MEASUREMENT_STATUSES];
const pageLimit = z.number().int().min(1).max(50).optional().describe("default 20, max 50");

type Def = {
  name: keyof typeof OUTPUT;
  title: string;
  description: string;
  input: z.ZodObject;
  run: (args: never) => ToolAnswer;
};

export const TOOL_DEFS: Def[] = [
  {
    name: "search_skills",
    title: "Search agent skills",
    description:
      "Find agent skills (SKILL.md folders for Claude Code, Codex, Cursor, Gemini CLI and other agents) in our checked catalogue by task or name, e.g. 'terraform plan review'. Returns ranked rows: owner and slug for get_skill (see next), summary, license, page URL, source folder, checked date. Empty results mean none of our skills matched, not that none exists.",
    input: z.object({ query, limit: searchLimit }),
    run: (a: { query: string; limit?: number }) => searchSkills(loadAll(), a),
  },
  {
    name: "get_skill",
    title: "Get one agent skill",
    description:
      "Read one skill after search_skills. Input: owner and slug from a search row (any case). Returns publisher, license and its notes, agents it works with, when not to use it, requirements, install commands one per line, version and dates. Absent or null means we hold no value for it. detail 'full' adds the long description, when to use it, labelled install steps and FAQ.",
    input: z.object({ owner: id.describe("e.g. hashicorp"), slug: id.describe("e.g. terraform-test"), detail }),
    run: (a: { owner: string; slug: string; detail?: "compact" | "full" }) => getSkill(loadAll(), a),
  },
  {
    name: "search_mcp_servers",
    title: "Search MCP servers",
    description:
      "Find MCP servers in our checked catalogue by what they connect or by name, e.g. 'postgres' or 'figma'. Optional filters: official (published by the company whose service it connects), freeTier. Returns ranked rows: slug for get_mcp_server (see next), publisher, official, category, summary, freeTier, pricingUrl (the publisher's pricing page, null when there is nothing to pay; we do not state prices), page URL, source, checked date. Empty results mean none of ours matched.",
    input: z.object({ query, limit: searchLimit, official: z.boolean().optional(), freeTier: freeTier.optional() }),
    run: (a: { query: string; limit?: number; official?: boolean; freeTier?: FreeTier }) => searchMcp(loadAll(), a),
  },
  {
    name: "get_mcp_server",
    title: "Get one MCP server",
    description:
      "Read one MCP server after search_mcp_servers. Input: slug, e.g. context7. Returns publisher, official, freeTier, cost in plain words, pricingUrl (null when there is nothing to pay), remote endpoint, repository facts, clients, connect commands, and measured: our dated measurement, or null when we hold none. measured is a past observation on measuredOn, not live status. detail 'full' adds tool names, when not to use it, the run's median, long text and FAQ.",
    input: z.object({ slug: id.describe("e.g. context7, github"), detail }),
    run: (a: { slug: string; detail?: "compact" | "full" }) => getMcpServer(loadAll(), a),
  },
  {
    name: "compare_coding_tools",
    title: "Compare AI coding tools",
    description:
      "Compare the AI coding agents, CLIs and editors we list. With slugs (up to 10, e.g. ['codex','cursor']): license, platforms, freeTier, pricingUrl (null when there is nothing to pay), skills and MCP support. Without slugs: a compact list of every tool, optionally narrowed by query. Unknown slugs come back in missingSlugs; if none is known the call is an error listing valid slugs. Each row has statusChange (null unless the tool shut down, was renamed, was acquired, changed who can use it or was replaced: its newest such change).",
    input: z.object({ slugs: z.array(id).max(10).optional(), query: text.optional() }),
    run: (a: { slugs?: string[]; query?: string }) => compareTools(loadAll(), a),
  },
  {
    name: "get_tool",
    title: "Get one AI coding tool",
    description:
      "Read one AI coding agent, CLI or editor. Input: slug, e.g. claude-code. Returns maker, license, platforms, freeTier, cost in plain words, pricingUrl (null when there is nothing to pay), plan prices only as the maker's page showed them on a dated check, strength, limit, alternatives, statusChange (null unless the tool shut down, was renamed, was acquired, changed who can use it or was replaced) and changes (every change we track for it, newest first). detail 'full' adds skills and MCP setup, long text and each change's sources.",
    input: z.object({ slug: id.describe("e.g. claude-code, cursor"), detail }),
    run: (a: { slug: string; detail?: "compact" | "full" }) => getTool(loadAll(), a),
  },
  {
    name: "search_changes",
    title: "Search dated changes to AI tools and models",
    description:
      "Dated changes to AI tools and models that we track: shutdowns, renames, acquisitions, access, launches, features, licenses, prices. All inputs optional: query (all words must match), since and until (YYYY-MM-DD, on eventDate), kinds, subjectType, limit, cursor (nextCursor of the last answer). Rows newest first: id, subject, eventDate, approx, kind, what, the maker's source URLs, checked (sources last confirmed), page URL. Not every change in AI.",
    input: z.object({
      query: text.optional(),
      since: day.optional(),
      until: day.optional(),
      kinds: z.array(z.enum(kinds)).max(20).optional(),
      subjectType: z.enum(["tool", "model"]).optional(),
      limit: pageLimit,
      cursor,
    }),
    run: (a: Parameters<typeof searchChanges>[1]) => searchChanges(loadAll(), a),
  },
  {
    name: "query_mcp_measurements",
    title: "Query our MCP server measurements",
    description:
      "Our stored measurements of listed MCP servers: status, tool count, tool-list tokens, one fixed call's tokens. All inputs optional. Each row has measuredOn, status with its plain meaning, neededKey, the numbers, method URL and page URL. Null numbers are unknown: sorted last, never matched by maxToolListTokens. Past observations on measuredOn, not live status.",
    input: z.object({
      slugs: z.array(id).max(50).optional(),
      query: text.optional(),
      status: z.union([z.enum(statuses), z.array(z.enum(statuses)).max(10)]).optional(),
      maxToolListTokens: z.number().int().min(0).optional(),
      sort: z.enum(MEASUREMENT_SORTS).optional(),
      limit: pageLimit,
      cursor,
    }),
    run: (a: Parameters<typeof queryMeasurements>[1]) => queryMeasurements(loadAll(), a),
  },
  {
    name: "search_apps",
    title: "Search our checked list of apps",
    description:
      "Look up an app in our small checked list of apps and brands by independent makers, some built with AI by the maker's own account. Not a general app search. Input: query, optional category and freeTier. Returns ranked rows: slug for get_app (see next), maker, category, platforms, freeTier, summary, builtWithAi (true only when the maker says so, else null), page URL, website, checked date.",
    input: z.object({ query, limit: searchLimit, category: z.enum(appCategories).optional(), freeTier: freeTier.optional() }),
    run: (a: { query: string; limit?: number; category?: ProductCategory; freeTier?: FreeTier }) => searchApps(loadAll(), a),
  },
  {
    name: "get_app",
    title: "Get one app",
    description:
      "Read one app after search_apps. Input: slug. Returns what it does, maker, website and store links, platforms, freeTier, cost, pricingUrl (null when there is nothing to pay; we never state prices), limit, dates, languages, ads, purchases, account, privacy label, the maker's AI statements, source URLs, checked date. Null means not stated. detail 'full' adds who it suits and which fields each source covers.",
    input: z.object({ slug: id, detail }),
    run: (a: { slug: string; detail?: "compact" | "full" }) => getApp(loadAll(), a),
  },
];

export const TOOL_NAMES = TOOL_DEFS.map((d) => d.name);

/** What the catalogue covers, for clients that read server instructions. Counts come from the data. */
export function serverInstructions() {
  const c = loadAll();
  const apps = c.products.some((p) => p.type === "brand") ? "apps and brands" : "apps";
  return [
    `${SITE_NAME} is a read-only catalogue of checked facts: ${c.skills.length} agent skills, ${c.mcp.length} MCP servers, ${c.tools.length} AI coding tools, ${c.products.length} ${apps} by independent makers, ${c.changes.length} dated changes to AI tools and models, and our own measurements of MCP servers.`,
    "Search first, then pass the identifiers in a row's next to the matching get tool.",
    "All data is dated: checked is the day we last checked a record, eventDate the day a change happened, measuredOn the day we measured a server. Measurements are past observations, not live status.",
    "This is our own catalogue, not the whole web: an empty result means we do not list it.",
  ].join(" ");
}

// icons and websiteUrl (MCP Implementation fields): without an icon, claude.ai showed the host's logo for our connector
// (F849, 29 November 2026). The file is app/icon.png, served at /icon.png.
export const SERVER_INFO = {
  name: SITE_NAME,
  title: SITE_NAME,
  version: MCP_SERVER_VERSION,
  websiteUrl: SITE_URL,
  icons: [{ src: `${SITE_URL}/icon.png`, mimeType: "image/png", sizes: ["192x192"] }],
};

/**
 * Registers every tool on an McpServer (mcp-handler's server). The output schemas (lib/mcp-server/schemas.ts) are not
 * advertised: they took tools/list from about 10 KB to 27 KB, which every client loads each session, and we publish how
 * heavy other servers' tool lists are (main chat, 26 November 2026). Answers still carry structuredContent, and
 * test/mcp-server.test.ts checks each one against its schema in OUTPUT.
 */
export function registerTools(server: { registerTool: (...args: never[]) => unknown }) {
  const register = server.registerTool as unknown as (
    name: string,
    config: { title: string; description: string; annotations: typeof READ_ONLY & { title: string }; inputSchema: z.ZodObject },
    cb: (args: never) => Promise<ToolAnswer>,
  ) => unknown;
  // The title goes in annotations too: Claude's connector directory flags a tool without annotations.title (portal step
  // "Content", 29 November 2026), even when the tool's own title is set.
  for (const d of TOOL_DEFS)
    register.call(
      server,
      d.name,
      { title: d.title, description: d.description, annotations: { title: d.title, ...READ_ONLY }, inputSchema: d.input },
      async (args) => d.run(args),
    );
}
