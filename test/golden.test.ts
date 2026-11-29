import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { questions } from "../scripts/questions.ts";
import { runTool, type ToolName } from "../src/server.ts";
import { snapshot } from "../src/site/snapshot.ts";
import { MCP_SERVER_VERSION } from "../src/tools/version.ts";

type Golden = {
  siteCommit: string;
  siteVersion: string;
  answers: { tool: ToolName; args: Record<string, unknown>; sha256: string }[];
};

const golden = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8")) as Golden;
const sha256 = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

describe("golden answers", () => {
  it("matches every exported answer", () => {
    const mismatches = golden.answers.flatMap(({ tool, args, sha256: expected }) => {
      const actual = sha256(runTool(tool, args));
      return actual === expected ? [] : [{ tool, args, expected, actual }];
    });
    const shown = mismatches
      .slice(0, 10)
      .map((m) => `${m.tool} ${JSON.stringify(m.args)}: expected ${m.expected}, got ${m.actual}`)
      .join("\n");

    expect(mismatches, `${mismatches.length} golden answer mismatch(es)\n${shown}`).toEqual([]);
  });

  it("covers the complete generated question set", () => {
    expect(golden.answers).toHaveLength(questions(snapshot().catalog).length);
  });

  it("was exported for the current server version", () => {
    expect(golden.siteVersion).toBe(MCP_SERVER_VERSION);
  });
});
