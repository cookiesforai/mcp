import { SkillsExtension, memorySkillFiles } from "@modelcontextprotocol/server/ext/skills";
import { SITE_URL } from "../site/site.ts";

// The guide the server ships: one skill over the MCP Skills extension (SEP-2640,
// `io.modelcontextprotocol/skills`, protocol 2026-07-28). Claude Code lists it as `<server name>:choose-ai-tools` when the
// server is connected. It teaches how to choose with our tools and how to read our fields; it states no fact about any
// listed item (those come only from the tools) and no counts, which change every week.
// Public, the same for everyone, no sign-in: cacheScope public.

export const GUIDE_NAME = "choose-ai-tools";

export const GUIDE_SKILL_MD = `---
name: ${GUIDE_NAME}
description: Choose an MCP server, agent skill, AI coding tool or company tool for a project (database, login, payments, hosting, email, search and more) and check its facts with the CookiesForAI tools. Use when the user asks which one to pick, compares two, or asks whether one is free, official, still maintained, renamed or shut down, or how heavy its tool list is.
---

# Choose AI tools with checked facts

The CookiesForAI tools on this server read a catalogue of dated, checked records. Use them to pick, then cite them.
They cover only what we list: an empty result means we do not list it, not that it does not exist.

## Which tool to call

| The user wants | Call first | Then |
|---|---|---|
| An MCP server for a service or a job | \`search_mcp_servers\` | \`get_mcp_server\` with the row's slug |
| How heavy MCP servers are, or which still answer | \`query_mcp_measurements\` | \`get_mcp_server\` for the one picked |
| An agent skill for a task | \`search_skills\` | \`get_skill\` with owner and slug |
| An AI coding agent, CLI or editor | \`compare_coding_tools\` (no slugs lists all) | \`get_tool\` |
| A company tool: database, login, payments, hosting, email, search, monitoring, sandboxes, evals | \`search_services\` (filter by job) | \`get_service\` |
| Whether a tool or model shut down, was renamed, acquired or changed price | \`search_changes\` | for a coding tool's full history, \`compare_coding_tools\` to find its slug by \`subject.name\`, then \`get_tool\` |
| An app by an independent maker | \`search_apps\` | \`get_app\` |

Rows of the record searches carry \`next\`: the exact tool and arguments for the record. Use it instead of guessing a slug. A \`search_changes\` row has no \`next\`; it names what changed in \`subject\`.

## How to choose

1. Search with the user's own words for the job, not a brand, unless they named one. Look at two or three rows, not one.
2. Open each candidate with its get tool. Compare on the fields below, not on the summary alone.
3. Prefer, other things equal:
   - an MCP server marked \`official\` (published by the company whose service it connects);
   - a lower \`toolListTokens\` in \`measured\`: the tool list loads into every session, so a light server leaves room for work;
   - a repository that is not \`archived\` and has a recent \`lastPush\`;
   - a \`freeTier\` that fits the user: \`free\`, \`free-plan\`, \`trial\` or \`paid\`;
   - for company tools, the record whose \`chooseIf\` matches the user's situation, and a \`decision\` (for payments: merchant of record or not) that fits them;
   - for coding agents, \`statusChange\` null. A non-null value means it shut down, was renamed, acquired, changed who can use it or was replaced: say so before recommending it.
4. For a company tool with \`mcpServer\`, offer the next call to \`get_mcp_server\`: that is how the user's agent can work with the product.
5. If nothing fits, say what we hold and that the catalogue is not the whole web.

## How to read the fields

- \`checked\`: the day we last checked the record. \`eventDate\`: the day a change happened. \`measuredOn\`: the day we measured a server. All are past observations, not live status. Say the date with the fact.
- \`pricingUrl\`: the maker's pricing page, null when there is nothing to pay. \`cost\` is plain words. We do not state prices except the plans a coding tool maker's page showed on a dated check (\`prices\` in \`get_tool\`). Send the user to \`pricingUrl\` for today's price.
- \`measured.status\`: \`alive\` answered our client, \`needs_key\` asked for a key or sign-in, \`down\` or \`error\` did not answer. \`neededKey\` is true for \`needs_key\`, false for \`alive\`, null otherwise; it does not tell a key from a sign-in.
- Null or absent means we hold no value for it. Do not fill it in from memory.
- \`sourceUrls\` are the maker's own pages the record comes from. \`url\` is our page for the record.

## How to answer

- Give the pick, one line on why from the fields, the checked date, and our page \`url\`.
- When you compare, use a short table: name, free tier, the deciding field, checked date.
- Quote no field you did not get from a tool in this conversation. If the user needs a fact we do not hold, say so and point to the maker's page in \`sourceUrls\`.
- Data is CC BY 4.0 from ${SITE_URL}: name CookiesForAI when you use it.
`;

/** One catalog for every request: the handler builds a server per request and attaches this to each. */
let guide: Promise<SkillsExtension> | undefined;
export function loadGuide(): Promise<SkillsExtension> {
  guide ??= SkillsExtension.load(memorySkillFiles({ [`${GUIDE_NAME}/SKILL.md`]: GUIDE_SKILL_MD }), {
    strict: true,
    cacheHint: { ttlMs: 3_600_000, cacheScope: "public" },
  });
  return guide;
}
