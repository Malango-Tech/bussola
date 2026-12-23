"use client";

import { useState } from "react";
import { api } from "@/components/api-client";
import { useApi } from "@/components/use-api";
import { Loading } from "@/components/brand/mark";
import { PermissionHint, Section } from "@/components/layout/page";
import { useCan } from "@/components/providers/role-provider";
import { Badge, Button } from "@/components/ui/button";
import { fullDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

type Interval = "monthly" | "yearly";
type Billing = {
  planName: string;
  active: boolean;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  /** Null means no limit. */
  limits: { dashboards: number | null; seats: number | null; historyDays: number | null };
  usage: { connections: number; dashboards: number; seats: number };
  plans: Array<{ id: string; name: string; monthlyCents: number | null; yearlyCents: number | null; currency: string; intervals: Record<Interval, boolean> }>;
};

/**
 * The plan and what is used of it. Shown only where payments are switched on.
 * Everyone can see it; only an owner changes what the organization pays for.
 */
export function BillingSection() {
  const [data] = useApi<Billing>("/api/billing", null);
  const [interval, setInterval] = useState<Interval>("monthly");
  const [pending, setPending] = useState(false);
  const canManage = useCan("manageBilling");

  if (data === undefined) return <Loading label="Loading billing" />;
  if (!data?.limits || !data.usage) return <p role="alert">Could not load billing. Reload the page to try again.</p>;
  const { limits, usage } = data;

  async function open(path: string, body: object = {}) {
    setPending(true);
    const answer = await api<{ url: string }>(path, { method: "POST", body, fail: "Could not reach the billing portal" });
    if (answer?.url) window.location.assign(answer.url);
    setPending(false);
  }

  const of = (used: number, limit: number | null) => (limit === null ? `${used}` : `${used} of ${limit}`);
  const owner = { disabled: pending || !canManage, "aria-describedby": canManage ? undefined : "billing-hint" };
  const plans = (data.plans ?? []).filter((plan) => plan.intervals[interval]);

  return (
    <Section title="Plan" description="Payments are handled by Stripe." actions={<Badge tone={data.active ? "ok" : "neutral"}>{data.planName}</Badge>}>
      <dl className="rows text-sm">
        {([
          ["Dashboards", of(usage.dashboards, limits.dashboards)],
          ["Connections", of(usage.connections, null)],
          ["Members", of(usage.seats, limits.seats)],
          ["History", limits.historyDays === null ? "Unlimited" : `${limits.historyDays} days`],
          ...(data.currentPeriodEnd ? [[data.cancelAtPeriodEnd ? "Ends" : "Renews", fullDate(data.currentPeriodEnd)]] : []),
        ] as Array<[string, string]>).map(([term, value]) => (
          <div key={term} className="flex justify-between px-4 py-2.5">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {canManage ? null : <PermissionHint permission="manageBilling" id="billing-hint">change the plan or billing details</PermissionHint>}

      {data.plans?.length ? (
        <div className="space-y-3">
          <div role="group" aria-label="Billing interval" className="flex gap-1">
            {(["monthly", "yearly"] as const).map((option) => (
              <Button key={option} size="sm" variant={interval === option ? "default" : "ghost"} aria-pressed={interval === option} onClick={() => setInterval(option)} className="capitalize">
                {option}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {plans.map((plan) => {
              const cents = interval === "yearly" ? plan.yearlyCents : plan.monthlyCents;
              return (
                <Button key={plan.id} variant="outline" {...owner} onClick={() => void open("/api/billing/checkout", { plan: plan.id, interval })}>
                  {plan.name}{cents === null ? "" : `, ${formatMoney(cents / 100, plan.currency, { maximumFractionDigits: 0 })} a ${interval === "yearly" ? "year" : "month"}`}
                </Button>
              );
            })}
          </div>
        </div>
      ) : null}

      <Button variant="ghost" {...owner} onClick={() => void open("/api/billing/portal")}>Manage billing</Button>
    </Section>
  );
}
