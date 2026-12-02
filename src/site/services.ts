// The company tools for builders, copied from the CookiesForAI site (lib/services.ts): only what src/tools/services.ts reads.
import { FREE_TIERS, type Dated, type Faq, type FreeTier } from "./types.ts";

// from lib/sections.ts
const TOOLS_PATH = "/tools";

/** The jobs, in the order a builder meets them. `noun` names one item of the job in running text. */
export const SERVICE_JOBS = [
  { slug: "app-builders", name: "AI app builders", noun: "AI app builder", scope: "Build a whole web or mobile app from a prompt, with hosting included." },
  { slug: "ui-design", name: "AI UI design", noun: "AI UI design tool", scope: "Screens and prototypes from a prompt or a screenshot, before the code." },
  { slug: "database", name: "Database and backend", noun: "database and backend", scope: "Store the app's data, with login, files and server functions around it." },
  { slug: "login", name: "Login and user accounts", noun: "login service", scope: "Sign-up, sign-in, sessions, social login, teams and single sign-on." },
  { slug: "payments", name: "Payments and billing", noun: "payments service", scope: "Card payments, subscriptions, invoices and sales tax for an app." },
  { slug: "hosting", name: "Hosting and deploy", noun: "hosting platform", scope: "Put the app online: builds, servers, preview links and custom domains." },
  { slug: "email", name: "Email sending", noun: "email service", scope: "Sign-up, password reset and receipt emails sent from the app." },
  { slug: "domains", name: "Domain names", noun: "domain registrar", scope: "Buy the app's domain name and manage its DNS." },
  { slug: "monitoring", name: "Errors and logs", noun: "monitoring service", scope: "See errors, logs and slow requests once the app is live." },
  { slug: "search", name: "Search", noun: "search engine", scope: "Search inside the app: typo tolerance, filters and instant results." },
  { slug: "background-jobs", name: "Background jobs", noun: "background jobs service", scope: "Work outside a web request: queues, retries, schedules and long tasks." },
  { slug: "vector-database", name: "Vector databases", noun: "vector database", scope: "Store embeddings and search by meaning for an app's AI features." },
  { slug: "agent-sandboxes", name: "Agent sandboxes", noun: "agent sandbox", scope: "Isolated machines where an AI agent can run code safely." },
  { slug: "llm-evals", name: "LLM evals and tracing", noun: "LLM evals tool", scope: "Test and trace the AI parts of an app: prompts, answers and costs." },
  // Business software with an AI side.
  { slug: "process-mining", name: "Process mining", noun: "process mining platform", scope: "See how business processes actually run, find bottlenecks and improve them from system event data.", business: true },
  { slug: "agentic-orchestration", name: "Agentic process orchestration", noun: "agentic orchestration platform", scope: "Run business processes across AI agents, people and company systems, with approvals, audit trails and exception handling.", business: true },
  { slug: "ai-hr-software", name: "HR software with AI", noun: "HR platform", scope: "Manage employee records, time off, hiring, performance and payroll, with AI to answer HR questions and automate routine work.", business: true },
  { slug: "decision-intelligence", name: "Decision intelligence", noun: "decision intelligence platform", scope: "Connect company data, model scenarios, and recommend or automate business decisions.", business: true },
  { slug: "electronics-design", name: "AI electronics design", noun: "AI electronics design tool", scope: "Turn hardware requirements into circuit architecture, component choices, schematics and board designs.", business: true },
  { slug: "ai-procurement", name: "AI procurement", noun: "AI procurement platform", scope: "Run company purchasing with AI: intake requests, source suppliers, manage approvals, orders and invoices.", business: true },
] as const;
export type ServiceJob = (typeof SERVICE_JOBS)[number]["slug"];

/** The one fact that decides a pick inside a job. Each record of such a job carries `decision` (a key of `values`) and
 *  `chooseIf`. */
export type JobDecision = {
  label: string;
  values: Record<string, { label: string; note: string }>;
  /** The free tier said in this job's words, where the general label misleads ("Free plan" for a fee per payment). */
  freeTierWords?: Partial<Record<FreeTier, string>>;
};
export const JOB_DECISIONS: Partial<Record<ServiceJob, JobDecision>> = {
  payments: {
    label: "Merchant of record",
    values: {
      platform: { label: "Yes", note: "It sells to your buyer and handles sales tax." },
      you: { label: "No", note: "You are the seller and handle sales tax." },
    },
    freeTierWords: { "free-plan": "No monthly fee, a fee per payment" },
  },
};
export const jobDecision = (job: string): JobDecision | undefined => JOB_DECISIONS[job as ServiceJob];

/** Official ways an AI coding agent works with a service, each a link to the maker's own page (record field `agents`). */
export const AGENT_LINKS = [
  { key: "mcp", label: "MCP server" },
  { key: "skills", label: "Agent skills" },
  { key: "cli", label: "CLI" },
  { key: "llmsTxt", label: "llms.txt" },
] as const;
export type AgentLinks = Partial<Record<(typeof AGENT_LINKS)[number]["key"], string>>;

export type Service = {
  slug: string;
  name: string;
  title: string;
  summary: string; // entity sentence
  job: ServiceJob;
  maker: string;
  makerUrl: string;
  website: string;
  license: string; // "Proprietary", or the SPDX id of its main open source repo
  repo?: string; // owner/name on GitHub, when the product itself is open source
  freeTier: FreeTier;
  cost: string; // one or two sentences, no money amounts
  pricingUrl?: string;
  salesLed?: boolean; // the maker publishes no plans or prices: pricingUrl is its quote or demo page, shown as "Pricing on request"
  agentSupport: string; // how AI coding agents work with it, from the maker's docs
  mcp?: string; // slug of the product's own MCP server record, when we list one
  whatItDoes: string[];
  bestFor: string[];
  notFor: string[];
  strength: string;
  limit: string;
  alternatives: string[]; // slugs of other services
  faq?: Faq[];
  chooseIf?: string; // ends "Choose <Name> if ...": starts "you ", no final period (jobs with a deciding fact)
  decision?: string; // a key of the job's JOB_DECISIONS values
  decisionNote?: string; // one sentence, when a documented option changes the default
  agents?: AgentLinks; // official agent links; a missing key means none found on the check day
} & Dated;

/** The free tier in the job's own words where it has them, else the site-wide label. */
export const serviceFreeTier = (s: Pick<Service, "job" | "freeTier">) => jobDecision(s.job)?.freeTierWords?.[s.freeTier] ?? FREE_TIERS[s.freeTier];

export const serviceJob = (slug: string) => SERVICE_JOBS.find((j) => j.slug === slug);
export const serviceUrl = (s: Pick<Service, "slug">) => `${TOOLS_PATH}/${s.slug}`;
