import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const catalog = JSON.parse(readFileSync(new URL("../data/catalog.json", import.meta.url), "utf8")) as unknown;

function visitStrings(value: unknown, path: string, visit: (text: string, path: string) => void): void {
  if (typeof value === "string") {
    visit(value, path);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => visitStrings(item, `${path}[${index}]`, visit));
  } else if (value !== null && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) visitStrings(item, `${path}.${key}`, visit);
  }
}

const isRealDay = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};

describe("catalog snapshot", () => {
  it("has valid export metadata", () => {
    const root = catalog as { format?: unknown; exported?: unknown; siteCommit?: unknown };
    expect(root.format).toBe(1);
    expect(isRealDay(root.exported), `not a real export day: ${String(root.exported)}`).toBe(true);
    expect(root.siteCommit).toMatch(/^[0-9a-f]{40}$/);
  });

  it("contains no private paths, forbidden labels, emails, or key-like tokens", () => {
    const forbidden = /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\/Users\/|docs\/tools\/|memory\/|AI Canvas|aicanvas|(?:^|[^A-Z0-9])(?:sk-[A-Z0-9_-]{12,}|ghp_[A-Z0-9_]{12,}|phc_[A-Z0-9_]{12,}|-----BEGIN))/i;
    const matches: string[] = [];
    visitStrings(catalog, "$", (text, path) => {
      const match = text.match(forbidden);
      if (match) matches.push(`${path}: ${JSON.stringify(match[0])}`);
    });
    expect(matches, `forbidden strings at:\n${matches.join("\n")}`).toEqual([]);
  });

  it("contains only parseable URL-looking strings", () => {
    const invalid: string[] = [];
    visitStrings(catalog, "$", (text, path) => {
      if (!/^[a-z][a-z\d+.-]*:\/\//i.test(text)) return;
      try {
        new URL(text);
      } catch {
        invalid.push(`${path}: ${JSON.stringify(text)}`);
      }
    });
    expect(invalid, `invalid URLs at:\n${invalid.join("\n")}`).toEqual([]);
  });
});
