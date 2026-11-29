// Writes data/catalog.json and test/golden.json from a checkout of the CookiesForAI site.
//
//   npm run export -- /path/to/cookiesforai
//
// 1. Loads every record with the site's own loaders (lib/mcp-server/catalog.ts).
// 2. Runs the questions in scripts/questions.ts through THIS repo's tools on the full records and notes every field
//    an answer reads. Only those fields go into the snapshot: nothing the server never shows is published.
// 3. Runs the same questions through the site's own tools and through this repo's tools on the trimmed snapshot.
//    Any answer that differs stops the export.
// 4. Writes the snapshot and the expected answers (test/golden.json, checked by npm test).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { useSnapshot, type Snapshot } from "../src/site/snapshot.ts";
import { runTool, type ToolName } from "../src/server.ts";
import { questions } from "./questions.ts";

const site = path.resolve(process.argv[2] ?? process.cwd());
const repo = path.resolve(import.meta.dirname, "..");
const from = (p: string) => import(pathToFileURL(path.join(site, p)).href);

const { loadAll } = await from("lib/mcp-server/catalog.ts");
const { TOOL_DEFS, MCP_SERVER_VERSION_FROM_SITE } = await from("lib/mcp-server/server.ts").then(async (m) => ({
  ...m,
  MCP_SERVER_VERSION_FROM_SITE: (await from("lib/mcp-server/version.ts")).MCP_SERVER_VERSION,
}));
const { SERVERS } = await from("ops/mcp-facts/servers.mjs");

const siteCommit = execFileSync("git", ["-C", site, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const full = JSON.parse(JSON.stringify(loadAll()));
const needs: Record<string, string> = Object.fromEntries(
  (SERVERS as { slug: string; needs?: string }[]).flatMap((s) => (s.needs ? [[s.slug, s.needs]] : [])),
);
const exported = new Date().toISOString().slice(0, 10);
const base = { format: 1 as const, exported, siteCommit, needs };

// --- 2. which fields do the answers read? ---------------------------------------------------------------------------
const read = new Set<string>();
const key = (p: string, k: string | symbol) => (typeof k === "symbol" ? null : /^\d+$/.test(k) ? `${p}[]` : `${p}.${k}`);
function watch<T>(value: T, p: string): T {
  if (value === null || typeof value !== "object") return value;
  return new Proxy(value as object, {
    get(t, k, r) {
      const at = key(p, k);
      const v = Reflect.get(t, k, r);
      if (at && Object.hasOwn(t, k)) read.add(at);
      return at ? watch(v, at) : v;
    },
    has(t, k) {
      const at = key(p, k);
      if (at) read.add(at);
      return Reflect.has(t, k);
    },
    ownKeys(t) {
      for (const k of Reflect.ownKeys(t)) {
        const at = key(p, k);
        if (at) read.add(at);
      }
      return Reflect.ownKeys(t);
    },
  }) as T;
}

const qs = questions(full);
useSnapshot({ ...base, catalog: watch(structuredClone(full), "") });
for (const q of qs) JSON.stringify(runTool(q.tool, q.args));

// Keep a field when it, or anything under it, was read.
const keep = new Set<string>();
for (const p of read) {
  let at = p;
  while (at) {
    keep.add(at);
    at = at.replace(/(\[\]|\.[^.[\]]+)$/, "");
  }
}
function trim(value: unknown, p: string): unknown {
  if (Array.isArray(value)) return value.map((v) => trim(v, `${p}[]`));
  if (value === null || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    const at = `${p}.${k}`;
    if (keep.has(at)) out[k] = trim(v, at);
  }
  return out;
}
const snapshot: Snapshot = { ...base, catalog: trim(full, "") as Snapshot["catalog"] };

// --- 3. same answers as the site ------------------------------------------------------------------------------------
const siteRun = new Map<string, (a: unknown) => unknown>(TOOL_DEFS.map((d: { name: string; run: (a: unknown) => unknown }) => [d.name, d.run]));
useSnapshot(snapshot);
const golden: { tool: ToolName; args: unknown; sha256: string }[] = [];
const differ: string[] = [];
for (const q of qs) {
  const ours = JSON.stringify(runTool(q.tool, q.args));
  const theirs = JSON.stringify(siteRun.get(q.tool)!(q.args));
  if (ours !== theirs) differ.push(`${q.tool} ${JSON.stringify(q.args)}`);
  golden.push({ tool: q.tool, args: q.args, sha256: createHash("sha256").update(ours).digest("hex") });
}
if (differ.length) {
  console.error(`${differ.length} of ${qs.length} answers differ from the site's:\n${differ.slice(0, 20).join("\n")}`);
  process.exit(1);
}

// --- 4. write -------------------------------------------------------------------------------------------------------
writeFileSync(path.join(repo, "data/catalog.json"), `${JSON.stringify(snapshot, null, 1)}\n`);
writeFileSync(path.join(repo, "test/golden.json"), `${JSON.stringify({ siteCommit, siteVersion: MCP_SERVER_VERSION_FROM_SITE, answers: golden }, null, 1)}\n`);
const dropped = countFields(full) - countFields(snapshot.catalog);
console.log(`exported ${exported} from ${siteCommit.slice(0, 8)}: ${qs.length} answers equal the site's, ${keep.size} field paths kept, ${dropped} values left out`);

function countFields(v: unknown): number {
  if (Array.isArray(v)) return v.reduce((n: number, x) => n + countFields(x), 0);
  if (v === null || typeof v !== "object") return 1;
  return Object.values(v).reduce((n: number, x) => n + countFields(x), 0);
}
