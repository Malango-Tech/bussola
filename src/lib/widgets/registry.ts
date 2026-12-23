import type { Provider } from "@/lib/providers";

/** Where each source's data lives in its own product; a row may name a closer page. */
const HOME = {
  railway: "https://railway.com/dashboard",
  netlify: "https://app.netlify.com/",
  supabase: "https://supabase.com/dashboard/projects",
  qonto: "https://app.qonto.com/",
  stripe: "https://dashboard.stripe.com/subscriptions",
  lemonsqueezy: "https://app.lemonsqueezy.com/dashboard",
  sentry: "https://sentry.io/issues/",
  resend: "https://resend.com/overview",
  vercel: "https://vercel.com/dashboard",
} as const;

/**
 * Every widget: type, name, description, default w/h, minimum w/h, and its page
 * in the source's product when that is not the home page above. The part of a
 * type before the first dash is its provider, which the whole app relies on.
 */
const TABLE = [
  ["railway-services", "Service Status", "Latest deploy status for every Railway service", 5, 4, 3, 3],
  ["railway-tracker", "Deploy Health", "Live deploy status and how many newer deploys failed", 4, 3, 3, 2],
  ["railway-fleet", "Fleet Health", "How many Railway services are running healthy", 3, 2, 2, 2],
  ["railway-resources", "CPU & Memory", "Average CPU and memory over the last hour", 4, 3, 3, 2],
  ["railway-usage", "Usage This Cycle", "Estimated Railway usage for the current billing cycle", 4, 3, 3, 2, "https://railway.com/account/usage"],
  ["railway-deploys", "Recent Deploys", "Latest deployments across Railway services", 6, 4, 4, 3],
  ["railway-projects", "Projects", "Every Railway project, its services and whether any are failing", 5, 4, 3, 3],
  ["railway-billing", "Usage & Bill", "Cycle-to-date spend, projected bill and the billing period", 4, 3, 3, 2, "https://railway.com/account/usage"],
  ["railway-cpu", "CPU Usage", "vCPU used across a project over the last 24 hours", 5, 3, 3, 2],
  ["railway-memory", "Memory Usage", "Memory used across a project over the last 24 hours", 5, 3, 3, 2],
  ["railway-egress", "Network Egress", "Outbound traffic per interval over the last 24 hours", 5, 3, 3, 2],
  ["railway-disk", "Disk Usage", "Volume storage used across a project over the last 24 hours", 5, 3, 3, 2],
  ["netlify-tracker", "Deploy Health", "Recent deploy trail for a Netlify site", 6, 3, 3, 2],
  ["netlify-sites", "Sites Board", "Publish status for every Netlify site", 5, 4, 3, 3],
  ["netlify-health", "Sites Health", "Ready vs total Netlify sites", 3, 2, 2, 2],
  ["netlify-deploys", "Recent Deploys", "Latest deployments across Netlify sites", 6, 4, 4, 3],
  ["netlify-builds", "Build Minutes", "Build minutes used in the current billing period", 3, 2, 2, 2],
  ["netlify-forms", "Form Submissions", "Netlify Forms submission counts by form", 4, 3, 3, 2],
  ["supabase-health", "Project Health", "Healthy vs total Supabase projects", 3, 2, 2, 2],
  ["supabase-projects", "Projects Board", "Status and region for every Supabase project", 5, 4, 3, 3],
  ["supabase-services", "Service Health", "Database, Auth, Storage, Realtime, Functions health", 5, 4, 3, 3, "https://supabase.com/dashboard/project/_"],
  ["supabase-traffic", "API Traffic", "REST / Auth / Storage / Realtime requests over 7 days", 4, 3, 3, 2, "https://supabase.com/dashboard/project/_/reports/api-overview"],
  ["supabase-requests", "Request Volume", "Total API requests across projects (7 days)", 3, 2, 2, 2, "https://supabase.com/dashboard/project/_/reports/api-overview"],
  ["supabase-advisors", "Security Advisors", "Open security findings from Supabase advisors", 4, 3, 3, 2, "https://supabase.com/dashboard/project/_/advisors/security"],
  ["supabase-advisor-issues", "Advisor Issues", "Security and performance findings, worst first", 6, 4, 4, 3, "https://supabase.com/dashboard/project/_/advisors/security"],
  ["qonto-balance", "Cash Balance", "Total cash across all Qonto accounts", 3, 2, 2, 2],
  ["qonto-liquidity", "Available Liquidity", "Spendable balance after pending payments", 3, 2, 2, 2],
  ["qonto-cashflow", "30-Day Net Cashflow", "Money in minus money out over the last 30 days", 3, 2, 2, 2],
  ["qonto-in-out", "In vs Out", "Inflow and outflow comparison for the last 30 days", 4, 3, 3, 2],
  ["qonto-accounts", "Accounts Overview", "Pie split of cash across Qonto accounts", 4, 3, 3, 3],
  ["qonto-history", "Account History", "30-day cash balance trail from settled transactions", 6, 3, 4, 2],
  ["qonto-transactions", "Recent Transactions", "Latest bank movements across accounts", 6, 4, 4, 3],
  ["status-board", "Status Board", "Cross-source status for Railway, Netlify, Supabase", 6, 4, 4, 3],
  ["stripe-mrr", "MRR", "Monthly recurring revenue across active Stripe subscriptions", 3, 2, 2, 2],
  ["stripe-revenue", "Revenue (30d)", "Gross Stripe volume over the last 30 days", 3, 2, 2, 2, "https://dashboard.stripe.com/dashboard"],
  ["stripe-payments", "Recent Payments", "Latest Stripe charges and their outcome", 6, 4, 4, 3, "https://dashboard.stripe.com/payments"],
  ["lemonsqueezy-mrr", "MRR", "Recurring revenue across active Lemon Squeezy subscriptions", 3, 2, 2, 2],
  ["lemonsqueezy-revenue", "Revenue (30d)", "Lemon Squeezy store revenue over the last 30 days", 3, 2, 2, 2],
  ["lemonsqueezy-orders", "Recent Orders", "Latest Lemon Squeezy orders", 6, 4, 4, 3, "https://app.lemonsqueezy.com/orders"],
  ["sentry-issues", "Unresolved Issues", "Open Sentry issues and events in the last 24 hours", 3, 2, 2, 2],
  ["sentry-recent", "Recent Errors", "Newest unresolved Sentry issues", 6, 4, 4, 3],
  ["sentry-projects", "Projects Board", "Sentry projects and whether they are reporting", 5, 4, 3, 3, "https://sentry.io/projects/"],
  ["resend-domains", "Sending Domains", "Resend domain verification status", 5, 3, 3, 2, "https://resend.com/domains"],
  ["resend-emails", "Recent Emails", "Latest emails sent through Resend and how each landed", 6, 4, 4, 3, "https://resend.com/emails"],
  ["resend-broadcasts", "Broadcasts", "Broadcast campaigns and where each one stands", 5, 4, 3, 3, "https://resend.com/broadcasts"],
  ["resend-delivery", "Emails & Deliverability", "Daily send volume against the share that was delivered", 6, 3, 4, 3],
  ["resend-open-rate", "Open Rate", "Share of delivered emails opened, day by day", 4, 3, 3, 3],
  ["resend-click-rate", "Click Rate", "Share of delivered emails clicked, day by day", 4, 3, 3, 3],
  ["resend-outcomes", "Email Outcomes", "Where emails ended up — each counted at its furthest step", 4, 3, 3, 3],
  ["vercel-tracker", "Deploy Health", "Recent Vercel deploy trail per project", 5, 4, 3, 3],
  ["vercel-projects", "Projects Board", "Latest deploy state for every Vercel project", 5, 4, 3, 3],
  ["vercel-deploys", "Recent Deploys", "Vercel deployment feed", 6, 4, 4, 3],
] as const satisfies ReadonlyArray<
  readonly [string, string, string, number, number, number, number, string?]
>;

export type WidgetType = (typeof TABLE)[number][0];

export type WidgetDefinition = {
  type: WidgetType;
  name: string;
  description: string;
  provider: Provider | "multi";
  /** Absent for cross-source widgets, which have no single origin page. */
  sourceUrl?: string;
  defaultW: number;
  defaultH: number;
  minW: number;
  minH: number;
};

export const WIDGET_REGISTRY: WidgetDefinition[] = TABLE.map(
  ([type, name, description, defaultW, defaultH, minW, minH, url]) => {
    const provider = widgetProvider(type);
    const sourceUrl = provider && (url ?? HOME[provider]);
    return { type, name, description, provider: provider ?? "multi", sourceUrl, defaultW, defaultH, minW, minH };
  },
);

const BY_TYPE = new Map<string, WidgetDefinition>(WIDGET_REGISTRY.map((def) => [def.type, def]));

export function getWidgetDefinition(type: string): WidgetDefinition | undefined {
  return BY_TYPE.get(type);
}

/** The provider a widget reads, or undefined for one that reads across all. */
export function widgetProvider(type: string): keyof typeof HOME | undefined {
  const prefix = type.split("-")[0]!;
  return Object.hasOwn(HOME, prefix) ? (prefix as keyof typeof HOME) : undefined;
}
