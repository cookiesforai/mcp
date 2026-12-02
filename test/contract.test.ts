import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runTool, type ToolName } from "../src/server.ts";
import { snapshot } from "../src/site/snapshot.ts";
import { READ_ONLY, TOOL_DEFS, registerTools, serverInstructions } from "../src/tools/server.ts";
import { OUTPUT } from "../src/tools/schemas.ts";

type GoldenQuestion = { tool: ToolName; args: Record<string, unknown> };
type Golden = { answers: GoldenQuestion[] };
type ToolResult = ReturnType<typeof runTool>;

const golden = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8")) as Golden;

describe("tool contract", () => {
  it("registers exactly the twelve declared read-only tools", () => {
    const registered: { name: string; config: { annotations?: unknown } }[] = [];
    const fakeServer = {
      registerTool(name: string, config: { annotations?: unknown }) {
        registered.push({ name, config });
      },
    };

    registerTools(fakeServer as never);
    const declaredNames = TOOL_DEFS.map(({ name }) => name);
    expect(TOOL_DEFS).toHaveLength(12);
    expect(new Set(declaredNames).size).toBe(12);
    expect(registered.map(({ name }) => name)).toEqual(declaredNames);
    // The title sits in annotations too: Claude's connector directory flags a tool without annotations.title.
    for (const [i, { config }] of registered.entries()) expect(config.annotations).toEqual({ title: TOOL_DEFS[i].title, ...READ_ONLY });
  });

  it("returns schema-valid structured content or a visible tool error", () => {
    const failures: string[] = [];

    for (const { tool, args } of golden.answers) {
      const answer = runTool(tool, args);
      if (answer.isError === true) {
        const hasText = answer.content.some((block) => block.type === "text" && block.text.length > 0);
        if (!hasText) failures.push(`${tool} ${JSON.stringify(args)}: error has no text content`);
        continue;
      }

      const parsed = OUTPUT[tool].safeParse(answer.structuredContent);
      if (!parsed.success) failures.push(`${tool} ${JSON.stringify(args)}: ${parsed.error.message}`);
    }

    expect(failures, failures.slice(0, 10).join("\n")).toEqual([]);
  });

  it("makes the first next call in each search answer executable", () => {
    const names = new Set<ToolName>(TOOL_DEFS.map(({ name }) => name));
    const failures: string[] = [];

    for (const question of golden.answers.filter(({ tool }) => tool.startsWith("search_"))) {
      const answer = runTool(question.tool, question.args);
      const results = (answer.structuredContent as { results?: unknown[] } | undefined)?.results;
      const first = results?.[0] as { next?: { tool?: unknown; arguments?: unknown } } | undefined;
      if (!first?.next) continue;
      if (typeof first.next.tool !== "string" || !names.has(first.next.tool as ToolName)) {
        failures.push(`${question.tool} ${JSON.stringify(question.args)}: unknown next tool ${String(first.next.tool)}`);
        continue;
      }
      const nextAnswer = runTool(first.next.tool as ToolName, first.next.arguments);
      if (nextAnswer.isError === true) failures.push(`${question.tool} ${JSON.stringify(question.args)}: next call returned an error`);
    }

    expect(failures, failures.slice(0, 10).join("\n")).toEqual([]);
  });

  it("enforces text, identifier, detail, and calendar-day bounds", () => {
    const long = "x".repeat(201);
    const textCases: [ToolName, Record<string, unknown>][] = [
      ["search_skills", { query: long }],
      ["get_skill", { owner: long, slug: "known" }],
      ["get_skill", { owner: "known", slug: long }],
      ["search_mcp_servers", { query: long }],
      ["get_mcp_server", { slug: long }],
      ["compare_coding_tools", { query: long }],
      ["compare_coding_tools", { slugs: [long] }],
      ["get_tool", { slug: long }],
      ["search_changes", { query: long }],
      ["query_mcp_measurements", { query: long }],
      ["query_mcp_measurements", { slugs: [long] }],
      ["search_apps", { query: long }],
      ["get_app", { slug: long }],
      ["search_services", { query: long }],
      ["get_service", { slug: long }],
    ];
    for (const [tool, args] of textCases) {
      const input = TOOL_DEFS.find(({ name }) => name === tool)!.input;
      expect(input.safeParse(args).success, `${tool} accepted ${JSON.stringify(args)}`).toBe(false);
    }

    const detailCases: [ToolName, Record<string, unknown>][] = [
      ["get_skill", { owner: "owner", slug: "slug", detail: "unknown" }],
      ["get_mcp_server", { slug: "slug", detail: "unknown" }],
      ["get_tool", { slug: "slug", detail: "unknown" }],
      ["get_app", { slug: "slug", detail: "unknown" }],
      ["get_service", { slug: "slug", detail: "unknown" }],
    ];
    for (const [tool, args] of detailCases) {
      const input = TOOL_DEFS.find(({ name }) => name === tool)!.input;
      expect(input.safeParse(args).success, `${tool} accepted an unknown detail`).toBe(false);
    }

    const changes = TOOL_DEFS.find(({ name }) => name === "search_changes")!;
    expect(changes.input.safeParse({ since: "2026-02-30" }).success).toBe(false);
    expect(changes.input.safeParse({ since: "2026-2-3" }).success).toBe(false);

    const services = TOOL_DEFS.find(({ name }) => name === "search_services")!;
    expect(services.input.safeParse({ query: "database", job: "no-such-job" }).success).toBe(false);
  });

  it("states the snapshot catalogue counts in its instructions", () => {
    const { catalog } = snapshot();
    const instructions = serverInstructions();
    expect(instructions).toContain(`${catalog.skills.length} agent skills`);
    expect(instructions).toContain(`${catalog.mcp.length} MCP servers`);
    expect(instructions).toContain(`${catalog.tools.length} AI coding tools`);
    expect(instructions).toContain(`${catalog.products.length} apps`);
    expect(instructions).toContain(`${catalog.services.length} company tools for builders`);
    expect(instructions).toContain(`${catalog.changes.length} dated changes`);
  });
});
