import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import net from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GUIDE_NAME, GUIDE_SKILL_MD } from "../src/tools/guide.ts";

// src/http.ts must survive a malformed Host header and a client that drops mid-upload (both crashed it in review),
// and listen on 127.0.0.1 only unless HOST says otherwise.
const port = 3000 + Math.floor(Math.random() * 2000) + 1000;
let child: ChildProcess;

const raw = (text: string, abort = false) =>
  new Promise<string>((resolve) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.write(text);
      if (abort) setTimeout(() => s.destroy(), 100);
    });
    let out = "";
    s.on("data", (d) => (out += String(d)));
    s.on("close", () => resolve(out.split("\r\n")[0] ?? ""));
    s.on("error", () => resolve(""));
    setTimeout(() => s.destroy(), 2000);
  });

const initialize = () =>
  fetch(`http://127.0.0.1:${port}/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } }),
  });

// A 2026-07-28 request carries its version, capabilities and client in _meta and repeats the method (and a resource
// URI) in headers.
const rpc2026 = async (method: string, params: Record<string, unknown> = {}) => {
  const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2026-07-28", "mcp-method": method };
  if (typeof params.uri === "string") headers["mcp-name"] = params.uri;
  const _meta = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientCapabilities": { extensions: { "io.modelcontextprotocol/skills": {} } },
    "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" },
  };
  const res = await fetch(`http://127.0.0.1:${port}/mcp`, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { ...params, _meta } }) });
  const body = await res.text();
  return { status: res.status, message: JSON.parse(body.match(/^data: (.*)$/m)?.[1] ?? body) };
};

beforeAll(async () => {
  child = spawn(process.execPath, ["src/http.ts"], { env: { ...process.env, PORT: String(port) }, stdio: ["ignore", "ignore", "pipe"] });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("http server did not start")), 10_000);
    child.stderr!.on("data", (d) => {
      if (String(d).includes("/mcp")) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
});

afterAll(() => {
  child?.kill();
});

describe("http server", () => {
  it("answers a malformed Host header with 400 and keeps running", async () => {
    expect(await raw("POST /mcp HTTP/1.1\r\nHost: a b\r\nContent-Type: application/json\r\nContent-Length: 2\r\n\r\n{}")).toContain("400");
    expect((await initialize()).status).toBe(200);
    expect(child.exitCode).toBeNull();
  });

  it("survives a client that drops the connection mid-upload", async () => {
    await raw("POST /mcp HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: 50000\r\n\r\n{\"jsonrpc\"", true);
    await new Promise((r) => setTimeout(r, 300));
    expect(child.exitCode).toBeNull();
    const res = await initialize();
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('"name":"CookiesForAI"');
  });

  it("lists the guide skill on protocol 2026-07-28 and reads back the exact file", async () => {
    const list = await rpc2026("skills/list");
    expect(list.status).toBe(200);
    expect(list.message.result.skills).toHaveLength(1);
    const [skill] = list.message.result.skills;
    expect(skill.uri).toBe(`skill://${GUIDE_NAME}/SKILL.md`);
    expect(skill.frontmatter.name).toBe(GUIDE_NAME);
    expect(skill.resources[0].digest).toBe(`sha256:${createHash("sha256").update(GUIDE_SKILL_MD).digest("hex")}`);
    expect(list.message.result.cacheScope).toBe("public");
    const read = await rpc2026("resources/read", { uri: skill.uri });
    expect(read.message.result.contents[0].text).toBe(GUIDE_SKILL_MD);
    expect((await rpc2026("resources/read", { uri: "skill://nope/SKILL.md" })).message.error.code).toBe(-32602);
  });
}, 20_000);
