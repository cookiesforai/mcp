// The record types and value lists the tools read, copied from the CookiesForAI site (lib/*.ts).
// data/catalog.json holds only the fields the tools read, so a type may name fields the snapshot leaves out.

// from lib/content.ts
export type FreeTier = keyof typeof FREE_TIERS;

// from lib/content.ts (value)
// A tool or MCP server record shows only whether it has a free tier, one cost sentence with no money
// amounts, and a link to the vendor's current pricing page when there is something to pay. Wrong or
// stale prices are a reputation and legal risk: since his ruling of 2026-10-16 (reversing 2026-10-03)
// a price may stand only in a price change of the tracker, dated, with the maker's pricing page and a
// saved proof (lib/changes.ts pricedLine, memory/no-fetched-prices.md).
export const FREE_TIERS = {
  free: "Free", // entirely free or open source, nothing to pay the maker
  "free-plan": "Free plan", // a free plan plus paid plans
  trial: "Free trial", // a free trial only
  paid: "Paid only", // no free use
} as const;

// from lib/products.ts
export type Product = {
  slug: string;
  name: string;
  title: string; // <= 75 characters
  summary: string; // entity sentence, 20 to 35 words, functions only
  category: ProductCategory;
  type: ProductType;
  maker: string; // display name as the maker shows it; never an address, email or phone
  makerUrl: string;
  website: string;
  appStoreUrl?: string;
  playUrl?: string;
  platforms: string[];
  freeTier: FreeTier;
  cost: string;
  pricingUrl?: string;
  whatItDoes: string[]; // 1 to 3 plain sentences, what it does, never an effect or label claim
  bestFor: string[];
  limit: string; // one fact-based limit
  released?: string;
  lastUpdate?: string;
  languages?: string[];
  inAppPurchases?: boolean;
  containsAds?: boolean;
  accountRequired?: boolean;
  openSource?: { repo: string };
  privacyLabel?: string; // the store's own privacy line, quoted as the store says it
  aiFeature?: MakerSays;
  builtWithAi?: MakerSays;
  indie: { basis: IndieBasis };
  proofs: Proof[];
  /** The weekly re-read (ops/facts-refresh.mjs appFacts, 5 November 2026): what a script could read again, and when. Its own
   * date: `checked` stays the hand check of every field. */
  listingRead?: ListingRead;
} & Dated;

// from lib/products.ts
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]["slug"];

// from lib/products.ts (value)
export const PRODUCT_CATEGORIES = [
  { slug: "health-fitness", name: "Health & Fitness", scope: "Workouts, running, steps, nutrition logging and body tracking. No diagnosis, no therapy." },
  { slug: "productivity", name: "Productivity", scope: "Habits, tasks, notes, journals, focus timers and calendars." },
  { slug: "finance", name: "Finance", scope: "Budgets, expenses and subscriptions. Tracking only: no banking, payments or investment advice." },
  { slug: "learning", name: "Learning", scope: "Study and language apps: flashcards, vocabulary, practice. No courses." },
  { slug: "photo-video", name: "Photo & Video", scope: "Taking, editing and organising photos and videos." },
  { slug: "business", name: "Business", scope: "Tools for freelancers and small businesses: invoices, time, bookings, clients." },
  { slug: "travel", name: "Travel", scope: "Trip planning, itineraries, packing and travel logs." },
  { slug: "games", name: "Games", scope: "Games made by independent makers." },
  { slug: "home-living", name: "Home & Living", scope: "Home, plants, chores, groceries and home projects." },
  { slug: "food-drink", name: "Food & Drink", scope: "Recipes, meal planning, cooking, coffee and drinks." },
  { slug: "fashion-beauty", name: "Fashion & Beauty", scope: "Wardrobe, outfits, skincare, makeup, and small fashion or beauty brands." },
  { slug: "hobbies", name: "Hobbies", scope: "Collections, music practice, crafts, sky and nature watching, game nights." },
] as const;

// from lib/products.ts
export type ProductType = keyof typeof PRODUCT_TYPES;

// from lib/products.ts (value)
export const PRODUCT_TYPES = {
  "ios-app": "iOS app",
  "android-app": "Android app",
  "mobile-app": "iOS and Android app",
  "web-app": "Web app",
  "desktop-app": "Desktop app",
  brand: "Brand with its own shop",
} as const;

// from lib/products.ts
/** A maker's own statement on its own page, shown with "maker says" wording. */
export type MakerSays = { what: string; href: string };

// from lib/products.ts
export type IndieBasis = keyof typeof INDIE_BASIS;

// from lib/products.ts (value)
/** How the maker was found to be independent (admission rule 9, spec v2). The page says only "independent by our checks". */
export const INDIE_BASIS = {
  "person-seller": "The App Store seller is a person, not a company",
  "maker-page": "The maker's own page names 10 or fewer people",
  "legal-notice": "The legal notice names a sole trader or small company and the About page describes a small team",
} as const;

// from lib/products.ts
export type Proof = { id: string; href: string; covers: FactField[] };

// from lib/products.ts
export type FactField = (typeof FACT_FIELDS)[number];

// from lib/products.ts (value)
/** Fields a product page shows as facts; each must be covered by a proof (`proofs[].covers`). */
export const FACT_FIELDS = [
  "name", "maker", "category", "platforms", "website", "appStoreUrl", "playUrl", "freeTier", "whatItDoes", "limit",
  "released", "lastUpdate", "languages", "inAppPurchases", "containsAds", "accountRequired", "openSource", "privacyLabel",
  "aiFeature", "builtWithAi", "indie",
] as const;

// from lib/products.ts
export type ListingRead = { checkedAt: string; source: (typeof LISTING_SOURCES)[number] };

// from lib/products.ts (value)
export const LISTING_SOURCES = ["app-store", "store-page", "website"] as const;

// from lib/skills.ts
/** Item dates (DECISIONS A2): `checked`/`checkedAt` = the last re-read of the facts; `changedAt` = the
 * last time a value the page shows, or its copy, really changed. Only changedAt dates the page. */
export type Dated = {
  checked: string; // YYYY-MM-DD, the day of the last re-read
  checkedAt?: string; // the same re-read, with time and offset (written by ops/facts-refresh.mjs)
  changedAt: string; // with time and offset: the last real change of a displayed value or the copy
};

// from lib/mcp.ts
export type McpServer = {
  slug: string;
  name: string; // "Context7"
  title: string;
  summary: string; // entity sentence
  category: McpCategory;
  publisher: string;
  publisherUrl: string;
  official: boolean; // published by the company whose service or product it connects
  repo?: string; // owner/name on GitHub
  stars?: number;
  repoLicense?: string;
  lastPush?: string;
  registryName?: string; // name in the official MCP Registry, when listed there
  remoteUrl?: string; // hosted endpoint, when there is one
  docsUrl?: string; // the publisher's MCP setup page, opened and read; required when there is no repo
  freeTier: FreeTier;
  cost: string; // one sentence, no money amounts: license and who bills what
  pricingUrl?: string; // the publisher's page of plans or prices; none when there is nothing to pay
  clients: string[]; // MCP clients the publisher documents
  tools?: string[]; // tool names the server exposes, as documented
  whatItDoes: string[];
  useItWhen: string[];
  notFor?: string[];
  requirements?: string[];
  connect: InstallStep[];
  connectNote?: string;
  faq?: Faq[];
  archived?: boolean; // GitHub's archived flag, when there is a repo
} & Dated;

// from lib/mcp.ts
export type McpCategory = (typeof MCP_CATEGORIES)[number]["slug"];

// from lib/mcp.ts (value)
export const MCP_CATEGORIES = [
  { slug: "web-search-and-scraping", name: "Web search and scraping", scope: "Web, news and paper search, page reading, extraction, site maps and crawls." },
  { slug: "browser-automation", name: "Browser automation and testing", scope: "Browser navigation, page actions, extraction, debugging, audits and performance traces." },
  { slug: "docs-and-code-context", name: "Docs and code context", scope: "Current library documentation, code examples and repository explanations." },
  { slug: "git-and-code-hosting", name: "GitHub, Git and code hosting", scope: "Repositories, code, issues, pull requests, merge requests and CI pipelines." },
  { slug: "databases", name: "Databases", scope: "SQL and NoSQL queries, schemas, migrations, indexes, logs and database administration." },
  { slug: "productivity", name: "Notes, docs and team tools", scope: "Issues, projects, notes, pages, messages, files and team workspaces." },
  { slug: "design", name: "Design", scope: "Figma layouts, variables, components, generated code and canvas content." },
  { slug: "cloud-and-devops", name: "Cloud and DevOps", scope: "Cloud resources, deployments, logs, errors, clusters, infrastructure and service documentation." },
  { slug: "game-and-3d", name: "Game engines and 3D", scope: "Blender scenes, Godot projects and Unity editor work." },
  { slug: "payments", name: "Payments", scope: "Stripe account operations, API documentation and integration planning." },
] as const;

// from lib/skills.ts
export type InstallStep = { label: string; command: string };

// from lib/content.ts
export type Faq = { q: string; a: string };

// from lib/mcp-facts.ts
export type LoadedMcpFacts = { run?: McpFactsRun; date?: string; tokenizer?: string };

// from lib/mcp-facts.ts
export type McpFactsRun = {
  date: string;
  startedAt: string;
  mode: string;
  tokenizer: string;
  versions: unknown;
  runner: unknown;
  servers: RawMeasurement[];
};

// from lib/mcp-facts.ts
type RawMeasurement = Omit<McpMeasurement, "perCall"> & { perCall?: RawPerCall };

// from lib/mcp-facts.ts
export type McpMeasurement = {
  slug: string;
  status: McpMeasurementStatus;
  toolCount?: number;
  toolListTokens?: number;
  toolListBytes?: number;
  perTool?: { name: string; tokens: number }[];
  perCall?: McpPerCallMeasurement;
  needs?: string; // set when we did not run the server: what it needs to start, from our listing (ops/mcp-facts/servers.mjs)
  reason?: string;
  ms: number;
};

// from lib/mcp-facts.ts
// not_run: we never started the server; `needs` says what it needs (F712). A stored run from before 11 November 2026 has
// needs_key for those, read as not_run (mcpNumbers).
export type McpMeasurementStatus = "alive" | "needs_key" | "not_run" | "down" | "error";

// from lib/mcp-facts.ts
export type McpPerCallMeasurement = { tool: string; tokens: number };

// from lib/mcp-facts.ts
type RawPerCall = McpPerCallMeasurement & { ok: boolean; isError?: boolean; bytes?: number; reason?: string };

// from lib/skills.ts
export type Skill = {
  owner: string; // URL segment 1, from the folder name
  slug: string; // URL segment 2, from the file name
  name: string; // display name
  skillName: string; // the `name` in the skill's SKILL.md
  title: string; // <title>, in the words people search with
  summary: string; // the entity sentence: first line, meta description, list card
  category: SkillCategory;
  source: string; // Source.repo
  path: string; // folder of the SKILL.md inside the repo
  license: string; // as read from the skill's own LICENSE or SKILL.md frontmatter
  licenseNote?: string; // plain words: may I use it outside the publisher's product, mismatches
  worksWith: string[]; // agents and apps the publisher itself documents
  agentNote?: string; // features of one agent that the skill relies on
  cliChecked?: string; // date `npx skills add <repo> --list` found this skill (open skills CLI)
  whatItDoes: string[]; // paragraphs
  useItWhen: string[]; // jobs, one per item
  notFor?: string[]; // when to pick something else
  requirements?: string[];
  install: InstallStep[];
  installNote?: string;
  installTest?: InstallTest;
  faq?: Faq[];
  sourceUpdated: string; // last commit touching the skill folder
  version?: string; // the SKILL.md frontmatter version, when it states one
} & Dated;

// from lib/skills.ts
export type SkillCategory = (typeof SKILL_CATEGORIES)[number]["slug"];

// from lib/skills.ts (value)
export const SKILL_CATEGORIES = [
  { slug: "infrastructure-as-code", name: "Infrastructure as code", scope: "Terraform and OpenTofu modules, policies, style, tests and refactoring." },
  { slug: "cloud-and-deployment", name: "Cloud and deployment", scope: "Azure, Cloudflare and Vercel deployment, configuration, diagnostics and command-line work." },
  { slug: "databases", name: "Databases", scope: "Postgres, Neon, Supabase, Prisma, schemas, queries and database migrations." },
  { slug: "security", name: "Security", scope: "Code, workflow, dependency and access-rule reviews, plus custom security checks." },
  { slug: "testing-and-debugging", name: "Testing and debugging", scope: "Browser tests, test-driven development, mutation testing, debugging and verification." },
  { slug: "code-review-and-git", name: "Code review and Git", scope: "Code review, pull requests, CI fixes, branches, worktrees and review feedback." },
  { slug: "frontend-and-design", name: "Frontend and design", scope: "Interface design, design systems, brand styles, components and UI reviews." },
  { slug: "coding-and-frameworks", name: "Coding and frameworks", scope: "React, React Native, APIs, payments and framework-specific coding patterns." },
  { slug: "mobile", name: "Mobile", scope: "Expo app navigation, builds, signing and app-store submissions." },
  { slug: "video-and-media", name: "Video, images and media", scope: "Video creation and review, generative art, static graphics and animated GIFs." },
  { slug: "browser-and-web", name: "Browser automation and web research", scope: "Browsing, clicking, form filling, screenshots, web search, scraping and crawling." },
  { slug: "documents-and-office", name: "Documents and Office files", scope: "Word, PDF, PowerPoint, Excel and Markdown document work." },
  { slug: "writing", name: "Writing", scope: "Document drafting, internal communications, email and writing-style reviews." },
  { slug: "marketing-and-seo", name: "Marketing and SEO", scope: "SEO audits, pages built from data and content for search and AI answers." },
  { slug: "planning-and-workflow", name: "Planning and agent workflow", scope: "Brainstorming, planning, task execution, subagents and development workflows." },
  { slug: "building-skills-and-mcp", name: "Building skills and MCP servers", scope: "Creating and testing agent skills and MCP servers." },
  { slug: "science-and-research", name: "Science and research", scope: "Hugging Face models, datasets, papers, jobs and model training." },
  { slug: "learning-ai-assistants", name: "Learning AI assistants", scope: "Claude learning resources and questions for checking an assistant's answer." },
] as const;

// from lib/skills.ts
/** A hands-on install we ran ourselves: the command, in an empty project, then each agent asked to list its
 * skills. Install only, never a run of the skill on a task. Evidence under docs/tools/install-tests-<date>/. */
export type InstallTest = {
  date: string;
  command: string; // the exact command we ran: one of the record's install commands plus any flags we added
  cli: string; // the CLI and its version, e.g. "skills CLI 1.7.1"
  files: number; // files the CLI copied into each agent's skill folder
  folders: string[]; // the agents' skill folders it wrote, e.g. ".claude/skills/<skillName>"
  agents: string[]; // agents with their versions that then listed the skill as available
  note?: string; // a limit the test showed
};

// from lib/skills.ts
/** A GitHub repository we list skills from. Only trusted sources get an entry (PLAN §7b Q5). */
export type Source = {
  repo: string; // owner/name on GitHub
  owner: string; // URL segment: the GitHub owner, lowercase
  publisher: string;
  publisherUrl: string;
  official: boolean; // published by the company itself from its own GitHub account
  trust: string; // why the source is trusted, facts only
  stars: number;
  license: string; // repo-level license as GitHub reports it, plus what the files say
  lastPush: string; // GitHub pushed_at date
  archived?: boolean; // GitHub's archived flag, from ops/facts-refresh.mjs
  aiNamed?: AiNamed; // trust rule C evidence, when the source is listed under rule C
  trending?: TrendingAdmission; // trust rule D evidence: the day's trending run that admitted it (trending-graduate)
} & Dated;

// from lib/skills.ts
/** Trust rule C (DECISIONS 2026-10-02, Decision 1): named by 3 or more engine makers, each in most of its runs. */
export type AiNamed = {
  question: string;
  date: string; // the day the runs were made
  commit: string; // the main commit holding the run files
  ownerNames: string[]; // how an answer names the owner; a bare skill name never counts
  makers: { maker: string; surface: string; runsTotal: number; runsNamed: number; runs: AiNamedRun[]; note?: string }[]; // note: caveats on the evidence, never published
  notCounted?: string[]; // runs and engines that do not count, and why
};

// from lib/skills.ts
/** One run of the question that named the repo, with evidence a test can re-read from git. */
export type AiNamedRun = {
  file: string; // run file under docs/tools/ on main, at aiNamed.commit
  block?: string; // the literal header of the run inside a file that holds many runs; the run ends at the next "\nrun: "
  quote: string; // literal text of the answer, naming the owner or the repo URL
  account: "temporary" | "private" | "scripted"; // the account state the run file records (rule C item 5)
  accountQuote: string; // literal text recording that state, in the run block or in accountFile
  accountFile?: string; // where accountQuote is, when the run file itself does not say (an instrument script)
  citedUs: false; // the answer did not link cookiesforai for this item
};

// from lib/content.ts
/**
 * How a skill source came in through the trending list (rule D, trending-graduate 19 OCT 2026): the day's run file of the
 * daily scan on main and the numbers it measured for the repository. test/skills.test.ts reads that run file again and
 * compares every number; the page shows them as one dated line (lib/copy.ts trendingAdmissionLine).
 */
export type TrendingAdmission = { date: string; run: string; gained7d: number; windowFrom: string; windowTo: string; stars: number };

// from lib/tools.ts
export type Tool = {
  slug: string;
  name: string;
  title: string;
  summary: string; // entity sentence
  kind: ToolKind;
  maker: string;
  makerUrl: string;
  website: string;
  license: string; // "Proprietary", "Apache-2.0", ...
  repo?: string;
  stars?: number;
  lastPush?: string;
  platforms: string[];
  freeTier: FreeTier;
  cost: string; // one sentence, no money amounts
  pricingUrl?: string; // the maker's page of plans or prices; none when there is nothing to pay
  skillsSupport: string; // plain words, how it loads agent skills (folder from content/agents.json)
  mcpSupport: string; // plain words, how it connects MCP servers
  whatItDoes: string[];
  bestFor: string[];
  notFor: string[];
  strength: string;
  limit: string;
  alternatives: string[]; // slugs of other tools
  faq?: Faq[];
  archived?: boolean; // GitHub's archived flag, when there is a repo
  prices?: ToolPrices;
} & Dated;

// from lib/tools.ts
export type ToolKind = (typeof TOOL_KINDS)[number]["slug"];

// from lib/tools.ts (value)
export const TOOL_KINDS = [
  { slug: "terminal-agent", name: "Terminal coding agent" },
  { slug: "editor", name: "AI code editor" },
  { slug: "editor-extension", name: "Editor extension" },
  { slug: "cloud-agent", name: "Cloud coding agent" },
  { slug: "personal-agent", name: "Personal AI agent" },
] as const;

// from lib/tools.ts
// changedAt: the record's own, or its newest change file's when that is later (the page shows the change)

/**
 * Plan prices as the maker's pricing page showed them (his ruling 2026-10-16, memory/no-fetched-prices.md): the day we
 * read the page, that page (the tool's pricingUrl) and a saved proof (kept in the file, never shown). The weekly check
 * re-reads them; when it cannot confirm them it writes `unconfirmed` (that day) and the page shows only the link.
 */
export type ToolPrices = { checked: string; plans: { name: string; price: string }[]; unconfirmed?: string };

// from lib/tools.ts
/** A change with its subject resolved: a listed tool's name, maker, site and page, or a tracker-only subject with its
 * "What happened to X?" page (`page`: that page's key and name; `path` only once the page is up, lib/what-happened-arms.ts). */
export type TrackedChange = Change & {
  about: { key: string; name: string; type: SubjectType; maker: string; website: string; path?: string; page?: { key: string; name: string } };
};

// from lib/changes.ts
export type Change = {
  id: string; // the file name without .json: <date>-<subject key>-<kind>, plus -2, -3 for a second change that day
  date: string; // YYYY-MM-DD as the maker's source states it: the day it took effect or was announced
  approx?: true; // the source gives the day only approximately ("around June 16"); pages say "around"
  kind: ChangeKind;
  tool?: string; // a listed tool's slug (content/tools/<slug>.json)
  subject?: ChangeSubject; // or a tracker-only tool or model
  what: string; // one plain line, only what the sources say
  headline?: string; // the week page's short title for it (required from the first week page on)
  detail?: string; // the week page's text, 2 to 4 sentences: the fact on its own, who it affects, what to do
  sources: { name: string; href: string }[]; // the maker's own pages ("href": in MCP answers "url" is always our page); proofs stay in the file
  pricing?: { checked: string; href: string }; // kind price only: the day we read the maker's pricing page, and that page ("href": never our page)
  read?: string; // derived: the newest day a proof of its sources was saved (from the proof ids), "checked <date>" on the week page
  checked?: string; // written by ops/facts-refresh.mjs alone: the day every source link last answered
  checkedAt?: string;
  changedAt: string; // when this change was added or its shown text last changed
  // The "What happened to X?" pages (docs/tools/engines-2026-10-16/README.md, point 3), tracker-only subjects only:
  page?: { slug: string; name: string }; // the one page a part of a product shares with the rest of it (Sora API -> Sora)
  successor?: { name: string; href: string }[]; // what the maker's source points users to, or the new name; href is the maker's own page
  similar?: SimilarHub; // the directory section people who used it would look in next
};

// from lib/changes.ts
export type ChangeKind = keyof typeof CHANGE_KINDS;

// from lib/changes.ts (value)
/**
 * What kind of change, with the label pages show and the noun the lede lists. Each label must be true
 * for every change of its kind: an acquisition is dated by its announcement, and "access changed" says
 * nothing about a free tier (Gemini CLI kept its API key free tier). `status` marks a change in whether
 * or how a product can be used at all: a tool's newest one is the status line at the top of its page.
 */
export const CHANGE_KINDS = {
  "shut-down": { label: "Shut down", noun: "shutdowns", status: true },
  renamed: { label: "Renamed", noun: "renames", status: true },
  acquired: { label: "Acquisition announced", noun: "acquisitions", status: true },
  replaced: { label: "Replaced", noun: "replacements", status: true },
  access: { label: "Access changed", noun: "access changes", status: true },
  "model-retired": { label: "Model retired", noun: "model retirements", status: false }, // a tool retiring one model is not the tool's status
  launch: { label: "Launched", noun: "launches", status: false },
  feature: { label: "New feature", noun: "new features", status: false },
  license: { label: "License changed", noun: "license changes", status: false },
  country: { label: "Country availability changed", noun: "country availability changes", status: false },
  price: { label: "Price", noun: "prices", status: false }, // GPT offered "Price changed"; a first recorded price is no change
} as const;

// from lib/changes.ts
/** A tool or model the tracker follows without a page of ours. */
export type ChangeSubject = { name: string; type: SubjectType; maker: string; website: string };

// from lib/changes.ts
export type SubjectType = keyof typeof SUBJECT_TYPES;

// from lib/changes.ts (value)
/** What a tracker-only subject is. Listed tools are always "tool". */
export const SUBJECT_TYPES = { tool: "AI tool", model: "AI model" } as const;

// from lib/changes.ts
export type SimilarHub = keyof typeof SIMILAR_HUBS;

// from lib/changes.ts (value)
/** The directory section a "What happened to X?" page points to when people who used X would look there next. */
export const SIMILAR_HUBS = { "coding-tools": "/coding-agents", "mcp-servers": "/mcp" } as const;

// from lib/mcp-measured.ts
export type McpMedians = {
  toolList: number;
  toolListCount: number;
  perCall: number | null;
  perCallCount: number;
  firstQuestion: number | null;
  firstQuestionCount: number;
};

// from lib/mcp-measured.ts
export type RunServer = { slug: string; status: string; toolCount?: number; toolListTokens?: number; perCall?: { ok?: boolean; tool?: string; tokens?: number } };

