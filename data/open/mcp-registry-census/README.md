# MCP Registry census

Every server in the official MCP Registry (https://registry.modelcontextprotocol.io), and for each remote server that
needs no key in its Registry record: did it answer, did it ask for a key or a sign-in, how many tools it lists and how
long its tool list is. One row per server.

| File | What it is |
|---|---|
| `census-2026-12-02.csv` | One row per remote server, 50,165 rows (one opted-out server left out) |
| `census-2026-12-02.json` | The totals: Registry size, statuses, sign-in kinds, tool counts, sites, method |

Date of the data: 2 December 2026. The report: https://cookiesforai.app/research/mcp-registry-census-december-2026.
The newest run is always at https://cookiesforai.app/data/mcp-census.csv and https://cookiesforai.app/data/mcp-census.json.

## Columns

| Column | Meaning |
|---|---|
| `name` | The server's name in the Registry |
| `site` | The registrable domain, or the subdomain on shared hosts (workers.dev, vercel.app and similar) |
| `host` | The host of the remote address |
| `url` | The remote address we called |
| `transport` | `streamable-http` or `sse` |
| `status` | `alive`, `no_tools`, `oauth`, `key`, `rate_limited`, `down`, `error` or `not_run` (meanings below) |
| `reason` | Why, in words, when the status is not `alive` |
| `httpStatus` | The HTTP status of the answer, when there was one |
| `dynamicRegistration` | For `oauth`: `yes` when the sign-in server offers dynamic client registration, `no`, or empty when unknown |
| `protocolVersion` | The MCP protocol version the server answered with |
| `serverName`, `serverVersion` | What the server called itself in its answer |
| `toolCount` | The number of tools it listed |
| `toolListTokens` | The whole tools/list answer in tokens (o200k_base) |
| `toolListBytes` | The same answer in bytes |
| `toolListHash` | A short hash of the tool list, to see when it changes |
| `ms` | How long the check took, in milliseconds |
| `change` | Against the previous run: `first`, `new`, `gone`, a status change, a tool count change, `tool list changed` or `same` |

| Status | Meaning |
|---|---|
| `alive` | Answered initialize and listed its tools without a key |
| `no_tools` | Answered initialize without a key, but tools/list failed |
| `oauth` | Asks for a sign-in (OAuth): HTTP 401 or 403 and a protected-resource metadata document |
| `key` | Asks for a key or token: HTTP 401 or 403 without OAuth metadata |
| `rate_limited` | Answered HTTP 429; not retried |
| `down` | No answer: DNS, connection, TLS or timeout |
| `error` | Answered, but not as an MCP server (another HTTP status, or not JSON-RPC) |
| `not_run` | Not checked this run: the old SSE transport, the per-site limit, or the site had answered 429 earlier in the run |

## Method

The Registry is read in full; each server counts once, at its newest version. A server is checked when it has a remote
address, needs no key in its Registry record and has no template to fill in. The check sends `initialize`,
`notifications/initialized` and `tools/list` (up to 5 pages), never a tool call. On a 401 or 403 it reads the server's
public OAuth metadata documents to tell a sign-in from a key.

Politeness: a named user agent (`AgentByte-CookiesForAI`, with a link to https://cookiesforai.app/team), one request at
a time per site with a second between them, at most 200 servers per site a month (the next runs take the next ones), no
retry after a 429, and an opt-out list. To be left out, write to https://cookiesforai.app/contact.

## Limits

One check from one place on one day. Listing tools without a key does not mean every tool works without one. Token
counts use o200k_base; other tokenizers give different numbers in the same range. The biggest sites are sampled, not
counted in full.

## Licence

The Registry's own data is CC0. Our measurements: CC BY 4.0, credit cookiesforai.app.
