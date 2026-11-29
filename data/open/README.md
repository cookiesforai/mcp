# CookiesForAI open data

CookiesForAI (https://cookiesforai.app) is a directory of agent skills, MCP servers, AI coding tools and apps with checked facts, so that AI assistants and search engines can find and cite them. This folder holds two of its datasets as plain CSV and JSON files. The MCP server in this repository answers from the same records (see the README at the repository root).

## Datasets

| Dataset | What it is | Rows | Date of the data |
|---|---|---|---|
| [mcp-servers](mcp-servers/) | MCP servers we list, with checked facts and one measurement run | 48 | 26 November 2026 |
| [ai-changelog](ai-changelog/) | Dated changes to AI tools and models, with the maker's sources | 95 | 26 November 2026 |

Each folder has its own README with the column table, the method and the limits.

## Updates

The files are updated when the site's data changes. There is no fixed schedule. The date of the data is in each README and in each JSON file. To rebuild the files from the site's content folder run `node data/open/scripts/build.mjs /path/to/cookiesforai` from the repository root.

## How to cite

> CookiesForAI. *CookiesForAI open data: MCP servers and AI changelog*. 26 November 2026. https://cookiesforai.app.

Citation metadata is in `CITATION.cff`. Please link to the page of the item you use, for example https://cookiesforai.app/mcp or https://cookiesforai.app/ai-changelog.

## Licence

Our text and data: CC BY 4.0, credit cookiesforai.app. Each listed item keeps its own license.

CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

The full legal text: https://creativecommons.org/licenses/by/4.0/legalcode

## Contact

https://cookiesforai.app/contact
