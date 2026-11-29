# MCP servers on CookiesForAI

A table of MCP servers that CookiesForAI lists, with the facts we checked about each one and, for the servers we could start, what we measured. One row per server.

- Rows: 48
- Date of the data: 26 November 2026
- Files: `mcp-servers.csv` (flat) and `mcp-servers.json` (grouped)
- Source pages: https://cookiesforai.app/mcp

## Columns

The CSV is UTF-8 with CRLF line endings. A value with a comma, a quote or a line break is quoted. A list is joined with `; `. Empty means we have no value (see the limits). The JSON file has the same facts, grouped (publisher, links, github, mcp_registry, measurement), with a missing value written as `null`.

| Column | Meaning | Example |
|---|---|---|
| `id` | Stable item id of the record on CookiesForAI. It does not change when the server is renamed. | `itm_s2hd6zg2bd` |
| `slug` | Short name used in the page address. | `apify` |
| `name` | Product name of the MCP server. | `Apify` |
| `summary` | One sentence from the record that says what the server is. | `The Apify MCP server gives AI agents thousands of ready-made scrape...` |
| `category` | Category slug from our own list (for example `databases`). | `web-search-and-scraping` |
| `publisher` | Who publishes the server. | `Apify` |
| `publisher_url` | The publisher's website. | `https://apify.com` |
| `official` | `true` when the company whose service it connects publishes it. `false` for a community server. | `true` |
| `repo` | GitHub repository as owner/name. Empty when the code is not on GitHub. | `apify/apify-mcp-server` |
| `repo_url` | Link to that repository. Empty when there is no repository. | `https://github.com/apify/apify-mcp-server` |
| `github_stars` | GitHub star count when the facts were last read. Empty without a repository. | `17817` |
| `repo_license` | License of the repository as GitHub reports it. Empty without a repository. | `MIT` |
| `last_push` | Date of the last push to the repository (YYYY-MM-DD). Empty without a repository. | `2026-11-25` |
| `archived` | `true` when GitHub marks the repository archived. Empty when we have no value. | `false` |
| `registry_name` | Name in the official MCP Registry. Empty when it is not listed there. | `com.apify/apify-mcp-server` |
| `in_mcp_registry` | `true` or `false` from our last look at the MCP Registry. Empty when we never looked. | `true` |
| `remote_url` | Hosted endpoint, when the publisher runs one. | `https://mcp.apify.com` |
| `docs_url` | The publisher's MCP setup page, when the record has one. | `https://developers.awork.com/mcp-server` |
| `free_tier` | `free`, `free-plan`, `trial` or `paid`, decided from the publisher's pricing page. This is whether there is a free tier, not a price. | `free-plan` |
| `cost` | One or two sentences from the record on license and who bills what. No prices. | `Free and open source under MIT; scraper runs are billed to your Api...` |
| `pricing_url` | The publisher's page of plans or prices. Empty when there is nothing to pay. | `https://apify.com/pricing` |
| `clients` | MCP clients the publisher documents, joined with `; `. | `Claude Code; Claude Desktop; Claude.ai; ChatGPT; Cursor; VS Code; C...` |
| `tools` | Tool names the server exposes as its documentation lists them, joined with `; `. Empty when the record lists none. | `search-actors; fetch-actor-details; call-actor; get-actor-run; get-...` |
| `measured_date` | Date of the measurement run that covers this server. Empty when no run covers it. | `2026-11-23` |
| `measured_status` | `alive`, `needs_key`, `not_run`, `down` or `error`. See the limits below. | `needs_key` |
| `measured_needs` | For `not_run`: what the server needs to start, from our listing. Otherwise empty. | `Blender with the MCP for Blender addon enabled` |
| `tool_count` | Number of tools the server returned in its tool list. Only for `alive` servers. | `8` |
| `tool_list_tokens` | Size of that tool list in tokens, counted with the tokenizer named in the JSON file. Only for `alive` servers. | `2926` |
| `call_tool` | Name of the one fixed read-only call we made, when it answered. | `new_page` |
| `call_tokens` | Size of that answer in tokens. Empty when no call was made or it failed. | `32` |
| `checked` | Date (YYYY-MM-DD) we last re-read the record's facts. | `2026-11-25` |
| `changed_at` | When a value or text of the record last changed (ISO 8601 with offset). | `2026-10-03T10:04:47+02:00` |
| `url` | The server's page on cookiesforai.app. | `https://cookiesforai.app/mcp/apify` |

## How the data is collected and checked

Each server is one record file on the site. A record is written from the publisher's own documentation and repository. A script re-reads the facts it can read by machine (star count, last push, archived flag, listing in the MCP Registry) and sets the `checked` date only when that re-read worked. The `changed_at` date moves only when a value or text on the page really changed.

The measurement columns come from one run of our measurement job on 23 November 2026. The job starts the server with a fixed input and no key, asks it for its tool list, and makes one fixed read-only call when the server has one. Sizes are counted in tokens with o200k_base (js-tiktoken 1.0.21). The run covered 14 `alive`, 23 `needs_key`, 11 `not_run`.

## Known limits

- This is a small list, not every MCP server. 48 servers is the size of the sample. We do not claim it is complete or representative of all MCP servers.
- The measurement is one point in time, on the date shown. A server can change the next day.
- `needs_key` means the server answered but wanted a key or sign-in, so we did not measure it. `not_run` means we did not start it. Neither means the server is broken.
- Measurement columns are empty unless the status is `alive`. The call columns are empty when the server has no fixed call or the call failed.
- Repository columns are empty for servers without a GitHub repository (15 of 48). Star counts and last push dates are read at one moment and move every week.
- `free_tier` says whether a free tier exists. It does not give prices, and plan details can change at the publisher.
- `tools` lists tool names as documented, at most 12 per server, and is empty for 14 servers.
- `docs_url`, `registry_name`, `remote_url` and `pricing_url` are empty when the record has none.

## How to cite

> CookiesForAI. *MCP servers on CookiesForAI (dataset)*. 26 November 2026. https://cookiesforai.app/mcp. CC BY 4.0.

Please link to https://cookiesforai.app/mcp when you use the data.

## Licence

Our text and data: CC BY 4.0, credit cookiesforai.app. Each listed item keeps its own license.

CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
