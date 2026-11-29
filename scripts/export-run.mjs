// npm run export -- /path/to/cookiesforai
// Runs scripts/export.ts with the site checkout as the working directory, so the site's own loaders find its files and
// its "@/" imports resolve through the site's tsconfig.json.
import { spawnSync } from "node:child_process";
import path from "node:path";

const site = process.argv[2];
if (!site) {
  console.error("usage: npm run export -- /path/to/cookiesforai");
  process.exit(2);
}
const repo = path.resolve(import.meta.dirname, "..");
const tsx = path.join(repo, "node_modules/.bin/tsx");
const r = spawnSync(tsx, ["--tsconfig", path.join(path.resolve(site), "tsconfig.json"), path.join(repo, "scripts/export.ts"), path.resolve(site)], {
  cwd: path.resolve(site),
  stdio: "inherit",
});
process.exit(r.status ?? 1);
