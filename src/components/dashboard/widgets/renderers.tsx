import type { ComponentType, ReactNode } from "react";
import { Badge, type Tone } from "@/components/ui/button";
import type { MoneyPoint, PaymentItem, RailwayMetricSeries, RevenueSummary, TrackerPoint } from "@/lib/connectors/types";
import { day, dayTime } from "@/lib/format/date";
import { formatMoney, formatSignedMoney } from "@/lib/format/money";
import type { WidgetConfig } from "@/lib/widgets/config";
import type { ReadThroughWidgetType, ServedSnapshot, SnapshotWidgetType, SourceOf, WirePayload } from "@/lib/widgets/snapshots";
import { formatCores, formatGb, formatRate, relativeAge, shortAge, shortId } from "@/lib/widgets/widget-format";
import { DonutChart, SeriesChart } from "./charts";
import { Bars, DataTable, Figure, Message, Named, Note, Stat, StatusList, Strip, statusLabel, type Column, type StatusRow } from "./kit";
import { Transactions } from "./transactions";

/*
 * What each widget draws, keyed by type and typed against its source's
 * snapshot, so a type without an entry or a renamed field does not compile.
 * Every top-level field may be missing: a share link trims the payload.
 */

const TONE: Record<TrackerPoint["status"], Tone> = { ok: "ok", warn: "warn", error: "error", idle: "neutral" };
const PAID: Record<PaymentItem["status"], Tone> = { succeeded: "ok", pending: "warn", refunded: "neutral", failed: "error" };

const Status = ({ tone, children }: { tone: TrackerPoint["status"]; children: ReactNode }) => <Badge tone={TONE[tone]} className="capitalize">{children}</Badge>;
const When = ({ children }: { children: ReactNode }) => <span className="text-muted-foreground">{children}</span>;
const age = (iso?: string | null) => <When>{relativeAge(iso) ?? "—"}</When>;
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

const statuses = (items: StatusRow[] | undefined, empty: string, sources?: boolean) =>
  items?.length ? <StatusList items={items} sources={sources} /> : <Message title={empty} />;

function table<T extends { id: string }>(rows: T[] | undefined, empty: string, columns: Column<T>[]) {
  return rows?.length ? <DataTable rows={rows} id={(row) => row.id} columns={columns} /> : <Message title={empty} />;
}

/** "5/6 healthy", the shape every fleet-style card shares. */
const ratio = (label: string, healthy = 0, total = 0, noun: string, all: string, empty: string) =>
  total === 0 ? <Message title={empty} /> : (
    <Stat label={label} value={`${healthy}/${total}`} hint={count(total, noun)} trend={healthy === total ? all : undefined} tone="ok" />
  );

/* Stripe and Lemon Squeezy report the same shapes under different names. */

function mrr(revenue?: RevenueSummary) {
  if (!revenue) return <Message title="No subscription data yet." />;
  const trialing = revenue.trialingSubscriptions > 0 ? `, ${revenue.trialingSubscriptions} trialing` : "";
  return (
    <Stat
      label="Monthly recurring revenue"
      value={formatMoney(revenue.mrr, revenue.currency.toUpperCase())}
      hint={`${revenue.activeSubscriptions} active${trialing}`}
      trend={revenue.truncated ? "Partial, very large account" : undefined}
    />
  );
}

/** The volume point has no currency of its own, so it borrows the subscriptions'. */
const revenue30d = (volume: MoneyPoint | undefined, revenue: RevenueSummary | undefined, fallback: string, empty: string) =>
  volume
    ? <Stat label="Revenue (30 days)" value={formatMoney(volume.value, (revenue?.currency ?? fallback).toUpperCase())} hint={volume.display} />
    : <Message title={empty} />;

const payments = (rows?: PaymentItem[]) =>
  table(rows, "No payments yet.", [
    ["Payment", (row) => <Named name={row.description} sub={row.customer || dayTime(row.createdAt)} />],
    ["Status", (row) => <Badge tone={PAID[row.status]}>{row.status}</Badge>],
    ["Amount", (row) => formatMoney(row.amount, row.currency.toUpperCase())],
  ]);

/* Railway */

const ATTEMPT: Record<string, string> = {
  FAILED: "Deploy failed", CRASHED: "Crashed", BUILDING: "Building", DEPLOYING: "Deploying",
  QUEUED: "Queued", WAITING: "Waiting", INITIALIZING: "Starting",
};

function deployHealth({ deployHealth: health }: ServedSnapshot<"railway">) {
  if (!health) return <Message title="No services found for this connection." />;
  const { active, behindCount: behind, inFlight } = health;
  const crashed = active.status === "crashed";
  const failed = health.failedSinceActive.slice(0, 3);
  const attempts = [...(inFlight ? [{ ...inFlight, tone: "text-warning" }] : []), ...failed.map((row) => ({ ...row, tone: "text-destructive" }))];
  const live = shortAge(active.createdAt);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <Note>{health.serviceName} in {health.projectName}</Note>
      <Figure tone={behind > 0 || crashed ? "error" : undefined}>
        {behind > 0 ? `${behind} behind` : crashed ? "Crashed" : inFlight ? "Shipping" : active.status === "sleeping" ? "Sleeping" : "Up to date"}
      </Figure>
      <Note>{[live && `live ${live}`, active.commitHash, active.label].filter(Boolean).join(", ")}</Note>
      <ul className="min-h-0 space-y-1 overflow-y-auto text-xs">
        {attempts.map((row) => (
          <li key={row.id} className="flex gap-2">
            <span className="w-7 text-muted-foreground tabular-nums">{shortAge(row.createdAt) ?? "—"}</span>
            <span className={row.tone}>{ATTEMPT[row.rawStatus.toUpperCase()] ?? row.stage}</span>
            <span className="truncate font-mono text-muted-foreground">{shortId(row.id)}</span>
          </li>
        ))}
        {behind > failed.length ? <li className="text-muted-foreground">+{behind - failed.length} more</li> : null}
      </ul>
    </div>
  );
}

function railwayValue(value: number, unit: string): string {
  if (unit === "GB" && value > 0 && value < 0.1) return `${(value * 1024).toFixed(value * 1024 < 10 ? 2 : 1)} MB`;
  return `${value.toFixed(unit === "vCPU" ? (value >= 1 ? 2 : 3) : value >= 10 ? 1 : 2)} ${unit}`;
}

const usage = (key: RailwayMetricSeries["key"], empty: string) => function UsageSeries({ metrics }: ServedSnapshot<"railway">) {
  const series = metrics?.series.find((s) => s.key === key);
  if (!metrics || !series?.points.length) return <Message title={empty} />;
  const scope = [metrics.projectName, metrics.environmentName].filter(Boolean).join(", ");
  return (
    <>
      <Note>{scope}, peak {railwayValue(series.peak, series.unit)}</Note>
      <Figure>{series.latest === null ? "—" : railwayValue(series.latest, series.unit)}</Figure>
      <SeriesChart label={`${series.label}, ${scope}`} points={series.points.map(({ label, value }) => ({ label, value, display: railwayValue(value, series.unit) }))} />
    </>
  );
};

/* Resend */

/** Does not say why: a restricted key is likely, but the same flag covers an outage. */
const resendMissing = (what: string) => (
  <Message title={`Resend didn’t return ${what}. A restricted API key is the usual cause — check the connection if it persists.`} action={{ href: "/connections", label: "Check connection" }} />
);

type ResendMetrics = NonNullable<ServedSnapshot<"resend">["metrics"]>;
const resendMetrics = (draw: (metrics: ResendMetrics) => ReactNode) => function Metrics({ metrics, metricsUnavailable }: ServedSnapshot<"resend">) {
  if (metricsUnavailable) return resendMissing("email metrics");
  return metrics ? draw(metrics) : <Message title="No email metrics for this period yet." />;
};

const emailRate = (which: "openRate" | "clickRate", label: string) => resendMetrics((metrics) => (
  <>
    <Note>Last {metrics.days} days</Note>
    <Figure>{formatRate(metrics.totals[which])}</Figure>
    <SeriesChart kind="bars" max={100} label={label} points={metrics.points.map((p) => ({ label: p.label, value: p[which], display: formatRate(p[which]), hint: `${p.delivered} delivered` }))} />
  </>
));

type SnapshotRenderers = { [T in SnapshotWidgetType]: (data: ServedSnapshot<SourceOf<T>>) => ReactNode };

export const SNAPSHOT_RENDERERS: SnapshotRenderers = {
  "railway-tracker": deployHealth,
  "railway-services": ({ items }) => statuses(items, "No Railway services found."),
  "railway-fleet": ({ fleet }) => {
    if (!fleet?.total) return <Message title="No Railway services found." />;
    const issues = fleet.crashed + fleet.degraded;
    const hint = issues > 0 ? `${issues} need attention` : fleet.sleeping > 0 ? `${fleet.sleeping} sleeping` : "All services checked";
    return <Stat label="Healthy services" value={`${fleet.healthy}/${fleet.total}`} hint={hint} trend={fleet.healthy === fleet.total ? "All healthy" : undefined} tone="ok" />;
  },
  "railway-resources": ({ resources }) => {
    if (resources?.cpuCores == null && resources?.memoryGb == null) return <Message title="No CPU/memory metrics yet (needs a running deploy)." />;
    // Different units, so each bar is drawn on its own scale.
    return (
      <div className="flex flex-1 flex-col justify-center gap-3">
        <div className="grid grid-cols-2 gap-4">
          <div><Note>CPU</Note><Figure>{resources.cpuCores == null ? "—" : formatCores(resources.cpuCores)}</Figure></div>
          <div><Note>Memory</Note><Figure>{resources.memoryGb == null ? "—" : formatGb(resources.memoryGb)}</Figure></div>
        </div>
        <Note>{resources.label}</Note>
      </div>
    );
  },
  "railway-usage": ({ usage: rows }) => rows?.length ? <Bars rows={rows} note="Current billing cycle" /> : <Message title="No usage estimate available for this token/plan." />,
  "railway-deploys": ({ recentDeploys }) => table(recentDeploys, "No recent deployments.", [
    ["Service", (row) => <Named name={row.serviceName} sub={row.projectName} />],
    ["Status", (row) => <Status tone={row.status}>{row.rawStatus.toLowerCase()}</Status>],
    ["When", (row) => <When>{dayTime(row.createdAt)}</When>],
  ]),
  "railway-projects": ({ projects }) => table(projects, "No Railway projects found.", [
    ["Project", (row) => <Named dot={row.status} name={row.name} />],
    ["Services", (row) => <When>{row.detail}</When>],
    ["Status", (row) => <Status tone={row.status}>{statusLabel(row.status)}</Status>],
  ]),
  "railway-billing": ({ billing }) => {
    if (!billing) return <Message title="Railway didn’t return billing. It is workspace-scoped, so a project token cannot read it." />;
    const money = (amount: number) => formatMoney(amount, billing.currency.toUpperCase());
    return (
      <Stat
        label="Estimated bill"
        value={billing.estimatedBill === null ? "—" : money(billing.estimatedBill)}
        hint={billing.currentUsage === null ? billing.workspaceName : `${money(billing.currentUsage)} used so far`}
        trend={billing.cycleStart && billing.cycleEnd ? `${day(billing.cycleStart)} – ${day(billing.cycleEnd)}` : undefined}
      />
    );
  },
  "railway-cpu": usage("cpu", "No CPU metrics reported."),
  "railway-memory": usage("memory", "No memory metrics reported."),
  "railway-egress": usage("egress", "No egress metrics reported."),
  "railway-disk": usage("disk", "No disk metrics — this project has no volumes attached."),

  "netlify-tracker": ({ items, trackers }) => {
    const site = items?.[0];
    if (!site) return <Message title="No sites found for this connection." />;
    const points = trackers?.[site.id];
    if (!points?.length) return <Message title="No deployment history yet." />;
    return (
      <div className="flex flex-1 flex-col justify-center gap-2.5">
        <p className="truncate text-sm font-medium">{site.name}</p>
        <Strip data={points} label={`Deploy history for ${site.name}`} />
        <Note>{site.detail}{items.length > 1 ? `, +${items.length - 1} more` : ""}</Note>
      </div>
    );
  },
  "netlify-sites": ({ items }) => statuses(items, "No Netlify sites found."),
  "netlify-health": ({ healthy, total }) => ratio("Ready sites", healthy, total, "site", "All ready", "No Netlify sites found."),
  "netlify-deploys": ({ recentDeploys }) => table(recentDeploys, "No recent deployments.", [
    ["Site", (row) => <Named name={row.siteName} sub={row.branch} />],
    ["Status", (row) => <Status tone={row.status}>{row.rawState.replace(/_/g, " ")}</Status>],
    ["When", (row) => <When>{dayTime(row.createdAt)}</When>],
  ]),
  "netlify-builds": ({ buildMinutes: builds }) => {
    if (!builds) return <Message title="No build-minute data for this account/token." />;
    const delta = builds.deltaPct;
    return (
      <Stat
        label="Build minutes"
        value={String(builds.current)}
        hint={builds.label}
        trend={delta != null ? `${delta > 0 ? "+" : ""}${delta}% vs prior` : builds.previous > 0 ? `Prev ${builds.previous}` : undefined}
        tone={delta == null || Math.abs(delta) <= 10 ? "neutral" : delta > 0 ? "error" : "ok"}
      />
    );
  },
  "netlify-forms": ({ forms, formSubmissionsTotal }) => forms?.length ? (
    <Bars
      rows={forms.slice(0, 5).map((form) => ({ label: `${form.name}, ${form.siteName}`, value: form.submissionCount, display: String(form.submissionCount) }))}
      note={`${formSubmissionsTotal ?? 0} total submissions${forms.length > 5 ? `, top 5 of ${forms.length}` : ""}`}
    />
  ) : <Message title="No Netlify Forms on connected sites." />,

  "supabase-health": ({ healthy, total }) => ratio("Healthy projects", healthy, total, "project", "All healthy", "No Supabase projects found."),
  "supabase-projects": ({ items }) => statuses(items, "No Supabase projects found."),
  "supabase-services": ({ services }) => statuses(
    services?.map((row) => ({ ...row, name: `${row.projectName} / ${row.serviceName}` })),
    "No service health data yet (check PAT permissions).",
  ),
  "supabase-traffic": ({ traffic }) => traffic?.some((row) => row.value) ? <Bars rows={traffic} note="Last 7 days" /> : <Message title="No API traffic in the last 7 days." />,
  "supabase-requests": ({ requestVolume: volume }) => volume?.total ? (
    <Stat
      label={`${volume.days}-day requests`}
      value={new Intl.NumberFormat(undefined, { notation: volume.total >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(volume.total)}
      hint={volume.label}
    />
  ) : <Message title="No API requests recorded yet." />,
  "supabase-advisors": ({ advisors }) => {
    if (!advisors) return <Message title="No advisor data available." />;
    if (!advisors.total) return <Stat label="Security findings" value="0" hint="No open issues" trend="Clean" tone="ok" />;
    return (
      <>
        <Stat
          label="Security findings"
          value={String(advisors.total)}
          hint={`${count(advisors.errors, "error")}, ${count(advisors.warnings, "warning")}`}
          trend={advisors.errors > 0 ? "Needs attention" : "Review suggested"}
          tone={advisors.errors > 0 ? "error" : "neutral"}
        />
        <ul className="mt-2 min-h-0 space-y-1 overflow-y-auto text-xs text-muted-foreground">
          {advisors.top?.slice(0, 3).map((item, i) => <li key={i} className="truncate"><b className="font-medium text-foreground">{item.level}</b> {item.title}</li>)}
        </ul>
      </>
    );
  },
  "supabase-advisor-issues": ({ advisorIssues }) => table(advisorIssues, "No advisor findings — nothing to fix.", [
    ["Finding", (row) => <Named name={row.title} sub={`${row.projectName}, ${row.kind}`} />],
    ["Level", (row) => <Status tone={row.status}>{row.level}</Status>],
  ]),

  "qonto-balance": ({ balances, liquidity }) => balances?.length && liquidity
    ? <Stat label="Total cash" value={formatMoney(liquidity.booked, liquidity.currency)} hint={balances.length === 1 ? balances[0]!.accountName : `${balances.length} accounts`} />
    : <Message title="No Qonto accounts found." />,
  "qonto-liquidity": ({ liquidity }) => {
    if (!liquidity?.accountCount) return <Message title="No Qonto accounts found." />;
    const { available, currency, pendingDelta } = liquidity;
    return <Stat label="Available to spend" value={formatMoney(available, currency)} hint={pendingDelta > 0 ? `${formatMoney(pendingDelta, currency)} tied in pending` : "No pending hold"} />;
  },
  "qonto-cashflow": ({ cashflow30d: flow }) => flow ? (
    <Stat
      label={`${flow.days}-day net`}
      value={formatSignedMoney(flow.net, flow.currency)}
      hint={count(flow.transactionCount, "transaction")}
      trend={flow.net > 0 ? "Cash positive" : flow.net < 0 ? "Cash negative" : "Flat"}
      tone={flow.net > 0 ? "ok" : flow.net < 0 ? "error" : "neutral"}
    />
  ) : <Message title="No cashflow data yet." />,
  "qonto-in-out": ({ cashflow30d: flow }) => {
    if (!flow) return <Message title="No cashflow data yet." />;
    if (!flow.inflow && !flow.outflow) return <Message title="No completed transactions in the last 30 days." />;
    const row = (label: string, value: number, second?: boolean) => ({ label, value, second, display: formatMoney(value, flow.currency) });
    return <Bars rows={[row("In", flow.inflow), row("Out", flow.outflow, true)]} note={`Last ${flow.days} days, net ${formatSignedMoney(flow.net, flow.currency)}`} />;
  },
  "qonto-accounts": ({ balances }) => balances?.length ? (
    <DonutChart
      label="Balance by account"
      items={balances.map((account, i) => ({
        id: String(i),
        name: account.main && balances.length > 1 ? `${account.accountName} (main)` : account.accountName,
        value: account.balance,
        display: formatMoney(account.balance, account.currency),
        sharePct: account.sharePct ?? 0,
      }))}
    />
  ) : <Message title="No Qonto accounts found." />,
  "qonto-history": ({ balanceHistory: history }) => {
    if (!history?.points?.length) return <Message title="No balance history yet." />;
    const last = history.points[history.points.length - 1]!.balance;
    const delta = last - history.points[0]!.balance;
    return (
      <>
        <Figure>{formatMoney(last, history.currency)}</Figure>
        <Note>{formatSignedMoney(delta, history.currency)} in {history.days} days, settled only{history.incomplete ? ", partial window" : ""}</Note>
        <SeriesChart className="mt-2" label="Balance" points={history.points.map((p) => ({ label: p.label, value: p.balance, display: formatMoney(p.balance, history.currency) }))} />
      </>
    );
  },

  "stripe-mrr": ({ revenue }) => mrr(revenue),
  "stripe-revenue": ({ volume30d, revenue }) => revenue30d(volume30d, revenue, "eur", "No payments in the last 30 days."),
  "stripe-payments": (data) => payments(data.payments),
  "lemonsqueezy-mrr": ({ revenue }) => mrr(revenue),
  "lemonsqueezy-revenue": (data) => revenue30d(data.revenue30d, data.revenue, "usd", "No store revenue yet."),
  "lemonsqueezy-orders": ({ orders }) => payments(orders),

  "sentry-issues": ({ unresolved = 0, events24h = 0, truncated }) => (
    <Stat label="Unresolved issues" value={`${unresolved}${truncated ? "+" : ""}`} hint={`${events24h.toLocaleString()} events in 24h`} trend={unresolved ? undefined : "All clear"} tone="ok" />
  ),
  "sentry-recent": ({ issues }) => table(issues, "No unresolved issues.", [
    ["Issue", (row) => <Named dot={row.status} announce name={row.title} sub={row.projectName || row.culprit || row.level} />],
    ["Events", (row) => row.count.toLocaleString()],
  ]),
  "sentry-projects": ({ projects }) => statuses(projects, "No Sentry projects found."),

  "resend-domains": ({ domains }) => table(domains, "No sending domains configured.", [
    ["Domain", (row) => <Named dot={row.status} name={row.name} />],
    ["Status", (row) => <Status tone={row.status}>{row.rawStatus}</Status>],
    ["Created", (row) => age(row.createdAt)],
  ]),
  "resend-emails": ({ emails, emailsUnavailable }) => emailsUnavailable ? resendMissing("sent emails") : table(emails, "No emails sent yet.", [
    ["Email", (row) => <Named name={row.subject} sub={row.to} />],
    ["Status", (row) => <Status tone={row.tone}>{row.status}</Status>],
    ["Sent", (row) => age(row.sentAt)],
  ]),
  "resend-broadcasts": ({ broadcasts, broadcastsUnavailable }) => broadcastsUnavailable ? resendMissing("broadcasts") : table(broadcasts, "No broadcasts yet.", [
    ["Broadcast", (row) => <Named name={row.name} />],
    ["Status", (row) => <Status tone={row.tone}>{row.status}</Status>],
    ["Updated", (row) => age(row.updatedAt)],
  ]),
  // Volume and rate have different scales, so they get a plot each, not two axes.
  "resend-delivery": resendMetrics(({ points }) => (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-5">
      <div className="flex min-h-0 flex-col gap-2">
        <Note>Emails sent</Note>
        <SeriesChart kind="bars" label="Emails sent" points={points.map((p) => ({ label: p.label, value: p.sent, display: `${p.sent} sent`, hint: `${p.delivered} delivered` }))} />
      </div>
      <div className="flex min-h-0 flex-col gap-2">
        <Note>Deliverability</Note>
        <SeriesChart color={2} max={100} label="Deliverability" points={points.map((p) => ({ label: p.label, value: p.deliveryRate, display: formatRate(p.deliveryRate) }))} />
      </div>
    </div>
  )),
  "resend-open-rate": emailRate("openRate", "Daily open rate"),
  "resend-click-rate": emailRate("clickRate", "Daily click rate"),
  "resend-outcomes": resendMetrics(({ outcomes }) => {
    const total = outcomes.reduce((sum, slice) => sum + slice.value, 0);
    return total
      ? <DonutChart label="Email outcomes" items={outcomes.map((slice) => ({ ...slice, display: count(slice.value, "email"), sharePct: (slice.value / total) * 100 }))} />
      : <Message title="No emails sent in this period." />;
  }),

  "vercel-tracker": ({ trackers = {} }) => {
    const entries = Object.entries(trackers).filter(([, points]) => points.length);
    if (!entries.length) return <Message title="No Vercel deployments yet." />;
    return (
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
        {entries.map(([name, points]) => (
          <div key={name} className="space-y-1.5"><Note>{name}</Note><Strip data={points} label={`Deploy history for ${name}`} /></div>
        ))}
      </div>
    );
  },
  "vercel-projects": ({ items }) => statuses(items, "No Vercel projects found."),
  "vercel-deploys": ({ recentDeploys }) => table(recentDeploys, "No recent deployments.", [
    ["Project", (row) => <Named name={row.projectName} sub={row.commitMessage || row.branch} />],
    ["Status", (row) => <Status tone={row.status}>{row.rawState}</Status>],
    ["When", (row) => <When>{dayTime(row.createdAt)}</When>],
  ]),

  "status-board": ({ items }) => statuses(items, "Nothing to show yet. Choose this widget’s sources in edit mode.", true),
};

/** Widgets that fetch for themselves rather than read a snapshot. */
export const READ_THROUGH_WIDGETS: Record<ReadThroughWidgetType, ComponentType<{ connectionId?: string | null; config: WidgetConfig }>> = {
  "qonto-transactions": ({ connectionId, config }) => <Transactions connectionId={connectionId} limit={config.limit} />,
};

/**
 * The one place untyped JSON meets a typed renderer. The cast is sound because
 * the store polls one payload per source and `SourceOf` pins each entry to the
 * same source. A row in the database can outlive its widget type, so that is
 * said plainly rather than left as a blank card.
 */
export function renderSnapshotWidget(type: SnapshotWidgetType, payload: WirePayload): ReactNode {
  if (!Object.hasOwn(SNAPSHOT_RENDERERS, type)) {
    return <Message title="This widget is no longer available. Remove it from the dashboard in edit mode." />;
  }
  return (SNAPSHOT_RENDERERS[type] as (data: WirePayload) => ReactNode)(payload);
}
