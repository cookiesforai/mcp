import { spawn, type ChildProcess } from "node:child_process";
import net from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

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
}, 20_000);
