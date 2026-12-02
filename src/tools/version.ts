/** The MCP server's version: serverInfo.version and server.json's version (test/mcp-server.test.ts keeps the two equal).
 * 1.1.0 (26 November 2026): one answer envelope with structuredContent, identifiers on every search hit, compact records,
 * and four tools: search_changes, query_mcp_measurements, search_apps, get_app.
 * 1.2.0 (step 13, December 2026): search_services and get_service over the company tool records, the YYYY-MM-DD pattern
 * back in the date inputs, and the built-in guide skill (MCP Skills extension).
 */
export const MCP_SERVER_VERSION = "1.2.0";
