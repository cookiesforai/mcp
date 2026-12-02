# Data

| Path | What it is | License |
|---|---|---|
| `catalog.json` | Every record the MCP server answers from: agent skills, MCP servers, AI coding tools, apps, dated changes and our MCP measurements. Only the fields the tools read. | CC BY 4.0 |
| `open/` | Three datasets as CSV and JSON with column tables: MCP servers, the AI changelog and the MCP Registry census. | CC BY 4.0 (census: Registry data CC0, our measurements CC BY 4.0) |

Credit: CookiesForAI, https://cookiesforai.app. Each listed item keeps its own license (a skill's license, an MCP
server's license): our license covers our facts and text, not the items.

`catalog.json` is written by us from the site's private repository (`npm run export -- /path/to/cookiesforai`), which also checks that every one of its
answers equals the answer of the site's own server code. Its `exported` and `siteCommit` fields say when and from
which version of the site.
