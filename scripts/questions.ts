// The questions scripts/export.ts asks every tool: each record by its identifiers in both detail levels, searches by
// every record's name, every filter value, paging to the end, and the error cases. A field no question reads is left
// out of the snapshot, so a tool change that reads a new field needs a question here first.
import type { Catalog } from "../src/tools/catalog.ts";
import type { ToolName } from "../src/server.ts";
import { MEASUREMENT_SORTS, MEASUREMENT_STATUSES } from "../src/tools/measurements.ts";
import { CHANGE_KINDS, FREE_TIERS, PRODUCT_CATEGORIES } from "../src/site/types.ts";
import { SERVICE_JOBS } from "../src/site/services.ts";

export type Question = { tool: ToolName; args: Record<string, unknown> };

const details = [undefined, "full"] as const;
const words = ["database", "browser", "github", "test", "docs", "design", "deploy", "search", "pdf", "zz-no-match"];

export function questions(c: Catalog): Question[] {
  const q: Question[] = [];
  const add = (tool: ToolName, args: Record<string, unknown>) => q.push({ tool, args: Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined)) });

  for (const s of c.skills) {
    for (const detail of details) add("get_skill", { owner: s.owner, slug: s.slug, detail });
    add("search_skills", { query: s.name, limit: 25 });
  }
  add("get_skill", { owner: "nobody", slug: "nothing" });
  for (const w of words) add("search_skills", { query: w });

  const tiers = Object.keys(FREE_TIERS);
  for (const m of c.mcp) {
    for (const detail of details) add("get_mcp_server", { slug: m.slug, detail });
    add("search_mcp_servers", { query: m.name, limit: 25 });
  }
  add("get_mcp_server", { slug: "nothing" });
  for (const w of words) {
    add("search_mcp_servers", { query: w });
    for (const official of [true, false]) add("search_mcp_servers", { query: w, official, limit: 25 });
    for (const freeTier of tiers) add("search_mcp_servers", { query: w, freeTier, limit: 25 });
  }

  const toolSlugs = c.tools.map((t) => t.slug);
  add("compare_coding_tools", {});
  for (let i = 0; i < toolSlugs.length; i += 10) add("compare_coding_tools", { slugs: toolSlugs.slice(i, i + 10) });
  add("compare_coding_tools", { slugs: [toolSlugs[0], "nothing"] });
  add("compare_coding_tools", { slugs: ["nothing"] });
  for (const w of ["cli", "editor", "open source", "agent", "zz-no-match"]) add("compare_coding_tools", { query: w });
  for (const t of c.tools) for (const detail of details) add("get_tool", { slug: t.slug, detail });
  add("get_tool", { slug: "nothing" });

  // Every page of every change listing: the cursor is the next row's offset (src/tools/envelope.ts page).
  const pages = (base: Record<string, unknown>, total: number) => {
    for (let at = 0; at < Math.max(total, 1); at += 50) add("search_changes", { ...base, limit: 50, ...(at ? { cursor: String(at) } : {}) });
  };
  pages({}, c.changes.length);
  for (const kind of Object.keys(CHANGE_KINDS)) pages({ kinds: [kind] }, c.changes.length);
  for (const subjectType of ["tool", "model"]) pages({ subjectType }, c.changes.length);
  add("search_changes", { since: "2026-10-01" });
  add("search_changes", { until: "2026-10-01" });
  add("search_changes", { query: "zz-no-match" });
  for (const w of words) add("search_changes", { query: w, limit: 50 });

  const measured = c.facts.run?.servers.length ?? 0;
  for (const sort of [undefined, ...MEASUREMENT_SORTS])
    for (let at = 0; at < Math.max(measured, 1); at += 50) add("query_mcp_measurements", { sort, limit: 50, ...(at ? { cursor: String(at) } : {}) });
  for (const status of MEASUREMENT_STATUSES) add("query_mcp_measurements", { status, limit: 50 });
  add("query_mcp_measurements", { slugs: c.mcp.map((m) => m.slug).slice(0, 50), limit: 50 });
  add("query_mcp_measurements", { slugs: ["nothing"] });
  add("query_mcp_measurements", { maxToolListTokens: 5000, limit: 50 });
  for (const w of words) add("query_mcp_measurements", { query: w, limit: 50 });

  for (const p of c.products) {
    for (const detail of details) add("get_app", { slug: p.slug, detail });
    add("search_apps", { query: p.name, limit: 25 });
  }
  add("get_app", { slug: "nothing" });
  for (const cat of PRODUCT_CATEGORIES) add("search_apps", { query: "app", category: cat.slug, limit: 25 });
  for (const freeTier of tiers) add("search_apps", { query: "app", freeTier, limit: 25 });
  for (const w of [...words, "habit", "budget", "photo"]) add("search_apps", { query: w });

  for (const s of c.services) {
    for (const detail of details) add("get_service", { slug: s.slug, detail });
    add("search_services", { query: s.name, limit: 25 });
  }
  add("get_service", { slug: "nothing" });
  for (const job of SERVICE_JOBS) {
    add("search_services", { query: job.name, job: job.slug, limit: 25 });
    add("search_services", { query: "ai", job: job.slug, limit: 25 });
  }
  for (const freeTier of tiers) for (const w of ["database", "payments", "hosting", "ai"]) add("search_services", { query: w, freeTier, limit: 25 });
  for (const w of [...words, "payments merchant of record", "login", "email", "supabase"]) add("search_services", { query: w });
  return q;
}
