// Runs the server over stdio, for clients that start a local command (Claude Code, Cursor, Codex, VS Code):
//   node src/stdio.ts
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.ts";

serveStdio(() => createServer());
