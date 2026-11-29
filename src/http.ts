// Runs the server over Streamable HTTP on one port, the way cookiesforai.app/api/mcp serves it:
//   PORT=3000 node src/http.ts   then connect a client to http://localhost:3000/mcp
import { createServer as createHttpServer } from "node:http";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "./server.ts";

const handler = createMcpHandler(() => createServer());
const port = Number(process.env.PORT ?? 3000);
const MAX_BODY = 1_000_000;

createHttpServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (url.pathname !== "/mcp") {
    res.writeHead(404, { "content-type": "text/plain" }).end("MCP endpoint: /mcp\n");
    return;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) {
      res.writeHead(413).end();
      return;
    }
    chunks.push(chunk as Buffer);
  }
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks);
  const answer = await handler.fetch(new Request(url, { method: req.method, headers, body }));
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  if (answer.body) for await (const part of answer.body) res.write(part);
  res.end();
}).listen(port, () => console.error(`CookiesForAI MCP on http://localhost:${port}/mcp`));
