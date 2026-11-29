import { readFileSync } from "node:fs";
import type { Catalog } from "../tools/catalog.ts";

/** data/catalog.json: every record the tools read, exported from cookiesforai.app by scripts/export.ts. */
export type Snapshot = {
  format: 1;
  /** The day the snapshot was exported (YYYY-MM-DD). */
  exported: string;
  /** The site commit the records come from. */
  siteCommit: string;
  /** The key or sign-in a listed MCP server needs before it can be measured, by slug (from the measurement list). */
  needs: Record<string, string>;
  catalog: Catalog;
};

let cached: Snapshot | undefined;

/** Reads the snapshot once. CFAI_SNAPSHOT points at another file (tests, a newer export). */
export function snapshot(): Snapshot {
  if (!cached) {
    const file = process.env.CFAI_SNAPSHOT ?? new URL("../../data/catalog.json", import.meta.url);
    cached = JSON.parse(readFileSync(file, "utf8")) as Snapshot;
    if (cached.format !== 1) throw new Error(`unknown snapshot format ${String(cached.format)}`);
  }
  return cached;
}

/** Replaces the loaded snapshot (tests). */
export function useSnapshot(s: Snapshot | undefined) {
  cached = s;
}
