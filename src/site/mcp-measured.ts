import type { McpMedians, RunServer } from "./types.ts";

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
};

/** The typical alive server of one run: the numbers every server is compared against. */
export function mediansOf(servers: RunServer[]): McpMedians {
  const alive = servers.filter((server) => server.status === "alive");
  const toolLists = alive.flatMap((server) => (typeof server.toolListTokens === "number" ? [server.toolListTokens] : []));
  const perCalls = alive.flatMap((server) => (server.perCall?.ok === true ? [server.perCall.tokens as number] : []));
  const firsts = alive.flatMap((server) =>
    typeof server.toolListTokens === "number" && server.perCall?.ok === true ? [server.toolListTokens + (server.perCall.tokens as number)] : [],
  );
  return {
    toolList: toolLists.length ? median(toolLists) : 0,
    toolListCount: toolLists.length,
    perCall: perCalls.length ? median(perCalls) : null,
    perCallCount: perCalls.length,
    firstQuestion: firsts.length ? median(firsts) : null,
    firstQuestionCount: firsts.length,
  };
}
