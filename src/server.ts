import { McpServer } from "@modelcontextprotocol/server";
import { SERVER_INFO, TOOL_DEFS, registerTools, serverInstructions } from "./tools/server.ts";
import type { ToolAnswer } from "./tools/envelope.ts";

export type ToolName = (typeof TOOL_DEFS)[number]["name"];

/** Calls one tool directly, without MCP (tests, scripts/export.ts). Inputs are not validated here: the MCP layer does that. */
export function runTool(name: ToolName, args: unknown): ToolAnswer {
  const def = TOOL_DEFS.find((d) => d.name === name);
  if (!def) throw new Error(`no tool ${name}`);
  return def.run(args as never);
}

/** A fresh MCP server with every tool registered: read-only, no keys, no network. */
export function createServer() {
  const server = new McpServer(SERVER_INFO, { instructions: serverInstructions() });
  registerTools(server);
  return server;
}
