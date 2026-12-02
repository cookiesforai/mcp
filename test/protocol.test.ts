import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { once } from "node:events";
import { describe, expect, it } from "vitest";
import { GUIDE_NAME, GUIDE_SKILL_MD } from "../src/tools/guide.ts";
import { MCP_SERVER_VERSION } from "../src/tools/version.ts";

type RpcResponse = {
  jsonrpc: "2.0";
  id: number;
  result?: Record<string, unknown>;
  error?: { code: number; message: string };
};

class StdioRpc {
  readonly child: ChildProcessWithoutNullStreams;
  readonly stderr: string[] = [];
  #buffer = "";
  #nextId = 1;
  #pending = new Map<number, { resolve: (response: RpcResponse) => void; reject: (error: Error) => void }>();

  constructor() {
    this.child = spawn(process.execPath, ["src/stdio.ts"], { cwd: new URL("..", import.meta.url), stdio: "pipe" });
    this.child.stdout.setEncoding("utf8");
    this.child.stderr.setEncoding("utf8");
    this.child.stdout.on("data", (chunk: string) => this.#read(chunk));
    this.child.stderr.on("data", (chunk: string) => this.stderr.push(chunk));
    this.child.on("exit", (code, signal) => {
      const error = new Error(`stdio server exited (${code ?? signal})\n${this.stderr.join("")}`);
      for (const pending of this.#pending.values()) pending.reject(error);
      this.#pending.clear();
    });
  }

  #read(chunk: string) {
    this.#buffer += chunk;
    for (;;) {
      const newline = this.#buffer.indexOf("\n");
      if (newline < 0) return;
      const line = this.#buffer.slice(0, newline).trim();
      this.#buffer = this.#buffer.slice(newline + 1);
      if (!line) continue;
      const response = JSON.parse(line) as RpcResponse;
      const pending = this.#pending.get(response.id);
      if (pending) {
        this.#pending.delete(response.id);
        pending.resolve(response);
      }
    }
  }

  notify(method: string, params?: Record<string, unknown>) {
    this.child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method, ...(params ? { params } : {}) })}\n`);
  }

  request(method: string, params?: Record<string, unknown>): Promise<RpcResponse> {
    const id = this.#nextId++;
    const response = new Promise<RpcResponse>((resolve, reject) => this.#pending.set(id, { resolve, reject }));
    this.child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) })}\n`);
    return response;
  }

  async close() {
    if (this.child.exitCode !== null || this.child.signalCode !== null) return;
    this.child.kill("SIGTERM");
    await once(this.child, "exit");
  }
}

describe("stdio MCP protocol", () => {
  it(
    "initializes, lists tools, calls a tool, and reports invalid input",
    async () => {
      const rpc = new StdioRpc();
      try {
        const initialized = await rpc.request("initialize", {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "offline-contract-test", version: "1.0.0" },
        });
        expect(initialized.error).toBeUndefined();
        expect(initialized.result?.serverInfo).toEqual({
          name: "CookiesForAI",
          title: "CookiesForAI",
          version: MCP_SERVER_VERSION,
          websiteUrl: "https://cookiesforai.app",
          icons: [{ src: "https://cookiesforai.app/icon.png", mimeType: "image/png", sizes: ["192x192"] }],
        });

        rpc.notify("notifications/initialized");
        const listed = await rpc.request("tools/list");
        expect(listed.error).toBeUndefined();
        const tools = listed.result?.tools as unknown[];
        expect(tools).toHaveLength(12);
        // The date inputs carry the YYYY-MM-DD pattern a client reads, not only a server-side check.
        const changes = (tools as { name: string; inputSchema: { properties: Record<string, { pattern?: string }> } }[]).find((t) => t.name === "search_changes");
        expect(changes?.inputSchema.properties.since.pattern).toBe("^\\d{4}-\\d{2}-\\d{2}$");
        expect(Buffer.byteLength(JSON.stringify(listed.result))).toBeLessThan(13_000);

        const called = await rpc.request("tools/call", { name: "search_mcp_servers", arguments: { query: "github" } });
        expect(called.error).toBeUndefined();
        expect(called.result?.structuredContent).toBeDefined();
        expect(called.result?.isError).not.toBe(true);

        const invalid = await rpc.request("tools/call", {
          name: "search_mcp_servers",
          arguments: { query: "x".repeat(300) },
        });
        expect(invalid.error !== undefined || invalid.result?.isError === true).toBe(true);
      } finally {
        await rpc.close();
      }
    },
    20_000,
  );

  it(
    "lists and reads the guide skill for a client on protocol 2026-07-28",
    async () => {
      const rpc = new StdioRpc();
      const _meta = {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientCapabilities": { extensions: { "io.modelcontextprotocol/skills": {} } },
        "io.modelcontextprotocol/clientInfo": { name: "offline-contract-test", version: "1.0.0" },
      };
      try {
        const listed = await rpc.request("skills/list", { _meta });
        expect(listed.error).toBeUndefined();
        const skills = listed.result?.skills as { uri: string; frontmatter: { name: string } }[];
        expect(skills.map((s) => s.frontmatter.name)).toEqual([GUIDE_NAME]);
        expect(skills[0].uri).toBe(`skill://${GUIDE_NAME}/SKILL.md`);
        const read = await rpc.request("resources/read", { uri: skills[0].uri, _meta });
        expect((read.result?.contents as { text: string }[])[0].text).toBe(GUIDE_SKILL_MD);
      } finally {
        await rpc.close();
      }
    },
    20_000,
  );
});
