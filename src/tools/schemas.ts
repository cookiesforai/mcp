import { z } from "zod";

// Output schemas, one per tool. They are not sent in tools/list (they tripled its size, lib/mcp-server/server.ts
// registerTools); test/mcp-server.test.ts checks every tool's structuredContent against its schema here. Rows are exact;
// single records are open objects with their core fields named, since optional fields come and go per record.

const day = z.string(); // YYYY-MM-DD
const next = (tool: string, args: z.ZodRawShape) => z.object({ tool: z.literal(tool), arguments: z.object(args) });

const base = {
  count: z.number().int(),
  coverage: z.object({ total: z.number().int(), note: z.string() }),
  dataDate: z.string().nullable(),
  source: z.literal("https://cookiesforai.app"),
  license: z.literal("CC BY 4.0"),
};

const search = { query: z.string(), matched: z.number().int() };

const freeTier = z.enum(["free", "free-plan", "trial", "paid"]);

export const skillRow = z.object({
  owner: z.string(),
  slug: z.string(),
  name: z.string(),
  publisher: z.string(),
  summary: z.string(),
  license: z.string(),
  checked: day,
  url: z.string(),
  sourceUrls: z.array(z.string()),
  next: next("get_skill", { owner: z.string(), slug: z.string() }),
});

export const mcpRow = z.object({
  slug: z.string(),
  name: z.string(),
  publisher: z.string(),
  official: z.boolean(),
  category: z.string(),
  summary: z.string(),
  freeTier,
  pricingUrl: z.string().nullable(),
  checked: day,
  url: z.string(),
  sourceUrls: z.array(z.string()),
  next: next("get_mcp_server", { slug: z.string() }),
});

const statusLine = z.object({ id: z.string(), eventDate: day, approx: z.boolean(), kind: z.string(), what: z.string() });

export const changeRow = z.object({
  id: z.string(),
  subject: z.object({ name: z.string(), type: z.enum(["tool", "model"]), maker: z.string() }),
  eventDate: day,
  approx: z.boolean(),
  kind: z.string(),
  what: z.string(),
  sourceUrls: z.array(z.string()),
  pricingPage: z.object({ checked: day, href: z.string() }).optional(),
  checked: day.nullable(),
  url: z.string(),
});

const toolRow = z.object({
  slug: z.string(),
  name: z.string(),
  maker: z.string(),
  kind: z.string().optional(),
  license: z.string(),
  platforms: z.array(z.string()).optional(),
  freeTier,
  pricingUrl: z.string().nullable().optional(),
  skills: z.string().optional(),
  mcp: z.string().optional(),
  statusChange: statusLine.nullable(),
  checked: day,
  url: z.string(),
  sourceUrls: z.array(z.string()),
  next: next("get_tool", { slug: z.string() }),
});

export const appRow = z.object({
  slug: z.string(),
  name: z.string(),
  maker: z.string(),
  category: z.string(),
  type: z.string(),
  platforms: z.array(z.string()),
  freeTier,
  summary: z.string(),
  builtWithAi: z.literal(true).nullable(),
  checked: day,
  url: z.string(),
  sourceUrls: z.array(z.string()),
  next: next("get_app", { slug: z.string() }),
});

export const serviceRow = z.object({
  slug: z.string(),
  name: z.string(),
  maker: z.string(),
  job: z.string(),
  jobName: z.string(),
  summary: z.string(),
  freeTier,
  pricingUrl: z.string().nullable(),
  mcpServer: z.string().nullable(),
  checked: day,
  url: z.string(),
  sourceUrls: z.array(z.string()),
  next: next("get_service", { slug: z.string() }),
});

const median = z.object({
  toolListTokens: z.number(),
  toolListServers: z.number().int(),
  perCallTokens: z.number().nullable(),
  perCallServers: z.number().int(),
  firstQuestionTokens: z.number().nullable(),
  firstQuestionServers: z.number().int(),
});

const status = z.enum(["alive", "needs_key", "not_run", "down", "error"]);
const perCall = z.object({ tool: z.string(), tokens: z.number() }).nullable();

export const measurementRow = z.object({
  slug: z.string(),
  name: z.string(),
  measuredOn: day,
  status,
  statusMeaning: z.string(),
  neededKey: z.boolean().nullable(),
  notRunNeeds: z.string().nullable(),
  toolCount: z.number().int().nullable(),
  toolListTokens: z.number().int().nullable(),
  perCall,
  method: z.string(),
  url: z.string(),
});

const record = (shape: z.ZodRawShape) => z.looseObject({ ...shape, checked: day, url: z.string(), sourceUrls: z.array(z.string()) });

export const OUTPUT = {
  search_skills: z.object({ ...search, results: z.array(skillRow), ...base }),
  get_skill: z.object({ record: record({ owner: z.string(), slug: z.string(), name: z.string(), install: z.string() }), ...base }),
  search_mcp_servers: z.object({ ...search, results: z.array(mcpRow), ...base }),
  get_mcp_server: z.object({
    record: record({
      slug: z.string(),
      name: z.string(),
      freeTier,
      pricingUrl: z.string().nullable(),
      measured: z.looseObject({ measuredOn: day, status, statusMeaning: z.string(), toolCount: z.number().int().nullable(), toolListTokens: z.number().int().nullable(), perCall, median: median.optional(), method: z.string() }).nullable(),
    }),
    ...base,
  }),
  compare_coding_tools: z.object({ query: z.string().nullable().optional(), results: z.array(toolRow), missingSlugs: z.array(z.string()), ...base }),
  get_tool: z.object({
    record: record({ slug: z.string(), name: z.string(), freeTier, pricingUrl: z.string().nullable(), statusChange: z.looseObject(statusLine.shape).nullable(), changes: z.array(z.looseObject(statusLine.shape)) }),
    ...base,
  }),
  search_changes: z.object({ query: z.string().nullable(), matched: z.number().int(), results: z.array(changeRow), nextCursor: z.string().nullable(), ...base }),
  query_mcp_measurements: z.object({
    matched: z.number().int(),
    results: z.array(measurementRow),
    nextCursor: z.string().nullable(),
    tokenizer: z.string().nullable(),
    median,
    ...base,
  }),
  search_apps: z.object({ ...search, results: z.array(appRow), ...base }),
  get_app: z.object({ record: record({ slug: z.string(), name: z.string(), freeTier, pricingUrl: z.string().nullable() }), ...base }),
  search_services: z.object({ ...search, results: z.array(serviceRow), ...base }),
  get_service: z.object({
    record: record({
      slug: z.string(),
      name: z.string(),
      job: z.string(),
      freeTier,
      pricingUrl: z.string().nullable(),
      mcpServer: z.object({ slug: z.string(), url: z.string(), next: next("get_mcp_server", { slug: z.string() }) }).nullable(),
      alternatives: z.array(z.object({ slug: z.string(), next: next("get_service", { slug: z.string() }) })),
    }),
    ...base,
  }),
};
