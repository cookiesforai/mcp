// Runs the server over Streamable HTTP, the way cookiesforai.app/api/mcp serves it, on this machine only:
//   PORT=3000 node src/http.ts   then connect a client to http://localhost:3000/mcp
// HOST=0.0.0.0 makes it reachable from other machines (the data is public, but then put it behind your own proxy).
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "./server.ts";

const handler = createMcpHandler(() => createServer());
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";
const MAX_BODY = 1_000_000;

class TooLarge extends Error {}

/** The request body as text: MCP messages are JSON. */
async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new TooLarge();
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function serve(req: IncomingMessage, res: ServerResponse) {
  // The path comes from the request line only; the Host header is never parsed (a bad one must not stop the server).
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  if (url.pathname !== "/mcp") {
    res.writeHead(404, { "content-type": "text/plain" }).end("MCP endpoint: /mcp\n");
    return;
  }
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await readBody(req);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const answer = await handler.fetch(new Request(url, { method: req.method, headers, body }));
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  if (answer.body) for await (const part of answer.body) res.write(part);
  res.end();
}

createHttpServer((req, res) => {
  req.on("error", () => res.destroy());
  serve(req, res).catch((error: unknown) => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    const status = error instanceof TooLarge ? 413 : 400;
    res.writeHead(status, { "content-type": "text/plain" }).end(status === 413 ? "Request too large\n" : "Bad request\n");
  });
}).listen(port, host, () => console.error(`CookiesForAI MCP on http://${host === "0.0.0.0" ? "localhost" : host}:${port}/mcp`));
