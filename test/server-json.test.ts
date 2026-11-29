import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MCP_SERVER_VERSION } from "../src/tools/version.ts";

const serverJsonUrl = new URL("../server.json", import.meta.url);
const packageJsonUrl = new URL("../package.json", import.meta.url);
const hasServerJson = existsSync(serverJsonUrl);

describe("MCP Registry record", () => {
  const testName = hasServerJson ? "matches the package and public endpoint" : "skipped: server.json is missing (Registry artifact not present)";
  it.skipIf(!hasServerJson)(testName, () => {
    const record = JSON.parse(readFileSync(serverJsonUrl, "utf8")) as {
      name: string;
      version: string;
      description: string;
      remotes: { type: string; url: string }[];
    };
    const pkg = JSON.parse(readFileSync(packageJsonUrl, "utf8")) as { version: string };

    expect(record.name).toBe("app.cookiesforai/mcp");
    expect(record.version).toBe(MCP_SERVER_VERSION);
    expect(record.version).toBe(pkg.version);
    expect(record.description.length).toBeLessThanOrEqual(100);
    expect(record.remotes[0]).toMatchObject({ type: "streamable-http", url: "https://cookiesforai.app/api/mcp" });
  });
});
