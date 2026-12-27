# CookiesForAI MCP server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-cookiesforai-mcp-9b567591/badge.svg)](https://www.tensorblock.co/mcp/servers/github-cookiesforai-mcp-9b567591)

A read-only MCP server with checked facts about agent skills, MCP servers, AI coding tools, apps and the company tools
builders pick (databases, login, payments, hosting and more). Every record
has its sources and the date we last checked it. No sign-in, no key, no writes.

- Hosted endpoint: `https://cookiesforai.app/api/mcp` (Streamable HTTP)
- Registry name: `app.cookiesforai/mcp`
- Website: https://cookiesforai.app

Ask your agent things like "which MCP servers connect Postgres, and which are official?", "compare Codex, Cursor and
Claude Code on license, free plan and MCP support", "what changed in AI coding tools since October?" or "how heavy is
the GitHub MCP server's tool list?". The answers come from our own catalogue, not the whole web: an empty result means
we do not list it.

## Connect

Use the hosted endpoint. Nothing to install.

| Client | How |
|---|---|
| Claude Code | `claude mcp add --transport http cookiesforai https://cookiesforai.app/api/mcp` |
| Codex CLI | `codex mcp add cookiesforai --url https://cookiesforai.app/api/mcp` |
| Claude (claude.ai, desktop) | Paid Claude plan: Settings, Plugins, Browse plugins, custom connector, URL `https://cookiesforai.app/api/mcp` (the screens as seen on 29 November 2026) |
| Cursor | `~/.cursor/mcp.json`: `{ "mcpServers": { "cookiesforai": { "url": "https://cookiesforai.app/api/mcp" } } }` |
| VS Code | `.vscode/mcp.json`: `{ "servers": { "cookiesforai": { "type": "http", "url": "https://cookiesforai.app/api/mcp" } } }` |

Or run it yourself from this repository (Node 22.18 or newer, no build step):

```bash
git clone https://github.com/cookiesforai/mcp.git cookiesforai-mcp
cd cookiesforai-mcp
npm ci
```

Then point a client at the local command, for example in Claude Code:

```bash
claude mcp add cookiesforai -- node /full/path/to/cookiesforai-mcp/src/stdio.ts
```

`npm run http` serves the same tools over Streamable HTTP at `http://localhost:3000/mcp`, on this machine only (set
`PORT` to change the port, `HOST=0.0.0.0` to open it to other machines).
The local copy answers from `data/catalog.json`, so it is as fresh as the last export; the hosted endpoint is always
current.

## Tools

| Tool | What it does |
|---|---|
| `search_skills` | Find agent skills (SKILL.md folders) by task or name. |
| `get_skill` | One skill: publisher, license, agents it works with, when not to use it, install commands. |
| `search_mcp_servers` | Find MCP servers by what they connect or by name; filter by official and free tier. |
| `get_mcp_server` | One MCP server: publisher, free tier, endpoint, connect commands and our dated measurement. |
| `compare_coding_tools` | Compare AI coding agents, CLIs and editors on license, platforms, free tier, skills and MCP support. |
| `get_tool` | One AI coding tool: plans as the maker's page showed them on a dated check, status and every change we track. |
| `search_changes` | Dated changes to AI tools and models: shutdowns, renames, acquisitions, access, launches, prices. |
| `query_mcp_measurements` | Our measurements of listed MCP servers: status, tool count, tool-list tokens, one fixed call's tokens. |
| `search_apps` | Look up an app in our small checked list of apps by independent makers. |
| `get_app` | One app: platforms, free tier, cost, privacy label, the maker's AI statements, sources. |
| `search_services` | Find company tools for building an app (database, login, payments, hosting, email, search and more); filter by job and free tier. |
| `get_service` | One company tool: maker, license, free tier, cost in words, when to choose it, how coding agents work with it, our MCP record, alternatives. |

Every tool is marked read-only and idempotent. Searches return identifiers and a `next` call for the matching get
tool. Answers are compact by default; `detail: "full"` adds the long text. Every successful answer carries
`structuredContent` with a count, what the catalogue covers, the data date, the source and the license; a record we do
not hold comes back as an error with the valid identifiers.

## The guide skill

The server also ships one skill, `choose-ai-tools`: a short guide for the agent on which tool to call for which
question, how to compare records and how to read our fields. It holds no facts itself; those come only from the tools.
It uses the MCP Skills extension (`io.modelcontextprotocol/skills`). Claude Code v2.1.331 or later lists it as
`<server name>:choose-ai-tools` when the server is connected (`cookiesforai:choose-ai-tools` with the commands above).
Other clients on protocol 2026-07-28 can list it with `skills/list` and read it with `resources/read`. Older clients
do not see it and get the same tools.

## How the facts are made

Each record is written from the maker's own pages, repository and store listing. Weekly jobs re-read what can be
read by machine (GitHub facts, MCP Registry listings) and measure the MCP servers we list. A fact we could not confirm
stays empty instead of guessed. Plan prices are the maker's own plan text with the day it was read, never our
estimate. The method: https://cookiesforai.app/method

Found a wrong fact? Open an issue here with the record and the source, or write to us at
https://cookiesforai.app/contact.

## What is in this repository

| Path | What it is | License |
|---|---|---|
| `src/tools/` | The tools, the same code the hosted endpoint runs. | MIT |
| `src/site/` | The small helpers and record types the tools use. | MIT |
| `src/server.ts`, `src/stdio.ts`, `src/http.ts` | The MCP server and its two ways to run. | MIT |
| `data/catalog.json` | The records the tools answer from, only the fields they read. | CC BY 4.0 |
| `data/open/` | Two datasets as CSV and JSON: MCP servers and the AI changelog. | CC BY 4.0 (its `scripts/`: MIT) |
| `scripts/` | The export from the site and the questions it checks. | MIT |
| `test/` | Tests: every answer against the site's own, the protocol, the data, the HTTP server. | MIT |

The site's own repository is private, so the data is refreshed by us: `npm run export -- /path/to/site` writes
`data/catalog.json` from the site's content and refuses to finish unless all of its answers (about 1,200 questions:
every record through every tool, every filter, every page) equal the site's own server code. `npm test` checks the
same answers again, plus the protocol, the data and the HTTP server.

## License

Code: MIT (`LICENSE`). Data and text in `data/`: CC BY 4.0 (`data/LICENSE`), credit CookiesForAI,
https://cookiesforai.app. Each listed item keeps its own license: ours covers our facts and text, not the skills,
servers, tools or apps we list.
