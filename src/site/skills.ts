import type { Skill } from "./types.ts";

export type { Skill, Source } from "./types.ts";

export function skillUrl(skill: Pick<Skill, "owner" | "slug">) {
  return `/skills/${skill.owner}/${skill.slug}`;
}

export function repoUrl(skill: Pick<Skill, "source" | "path">) {
  return `https://github.com/${skill.source}/tree/HEAD/${skill.path}`;
}

/** Cards keep only the license id; evidence or qualification after a comma stays on the skill page. */
export const skillLicenseChip = (license: string) => license.split(",", 1)[0].trim();

/** The install command that works in any agent: the open skills CLI one when the skill has it. */
const crossAgentInstall = (skill: Pick<Skill, "install">) => skill.install.find((i) => i.command.startsWith("npx skills add"))?.command;

/** The install text, one command per line. With the skills CLI route (always step 1): that step plus the steps it needs
 * after it, up to the first "Or ..." alternative. Without it: every step in order. */
export function installCommands(skill: Pick<Skill, "install">) {
  if (!crossAgentInstall(skill)) return skill.install.map((i) => i.command).join("\n");
  const end = skill.install.findIndex((i, n) => n > 0 && /^Or\b/i.test(i.label));
  return skill.install.slice(0, end === -1 ? undefined : end).map((i) => i.command).join("\n");
}
