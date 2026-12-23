"use client";

import { useState } from "react";
import Link from "next/link";
import { BellSlashIcon, CheckIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, plural } from "@/components/api-client";
import { SourceIcon } from "@/components/brand/source-icons";
import { ChannelForm } from "@/components/alerts/channel-form";
import { RuleForm } from "@/components/alerts/rule-form";
import {
  CHANNEL, COMPARATOR_LABEL,
  type AlertableConnection, type ChannelKind, type ChannelRow, type EventRow, type MetricOption, type NewChannel, type NewRule, type RuleRow,
} from "@/components/alerts/types";
import { EmptyState, PageHeader, PermissionHint, Section } from "@/components/layout/page";
import { useCan } from "@/components/providers/role-provider";
import { Badge, Button, IconButton, pill } from "@/components/ui/button";
import { Switch } from "@/components/ui/form";
import { relativeAge } from "@/lib/widgets/widget-format";
import { cn } from "@/lib/utils";

const RULES = "/api/alerts/rules";
const CHANNELS = "/api/alerts/channels";

/**
 * What fired, what is watched, and where it goes. One screen, because the three
 * are useless apart. State changes only once the server has agreed.
 */
export function AlertsManager({ initialRules, initialChannels, initialEvents, connections, metrics, allowedChannels, planName, emailReady, emailSetupHint }: {
  initialRules: RuleRow[];
  initialChannels: ChannelRow[];
  initialEvents: EventRow[];
  connections: AlertableConnection[];
  metrics: MetricOption[];
  /** Kinds this plan allows; empty when alerts are not on the plan at all. */
  allowedChannels: ChannelKind[];
  planName: string;
  emailReady: boolean;
  emailSetupHint: string;
}) {
  const [rules, setRules] = useState(initialRules);
  const [channels, setChannels] = useState(initialChannels);
  const [events, setEvents] = useState(initialEvents);
  const [form, setForm] = useState<"rule" | "channel" | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  // A webhook URL is a credential: members see where alerts go, admins decide it.
  const canManage = useCan("manageChannels");

  const available = allowedChannels.length > 0;
  const alertable = connections.filter((c) => metrics.some((m) => m.provider === c.provider));
  const isNew = (event: EventRow) => event.state === "breached" && !event.acknowledgedAt;
  const fresh = events.filter(isNew).length;

  async function createRule(body: NewRule) {
    const made = await api<{ rule: RuleRow }>(RULES, { method: "POST", body, fail: "Could not create the rule" });
    if (!made?.rule) return;
    setRules((prev) => [made.rule!, ...prev]);
    setForm(null);
    toast.success("Rule created");
  }

  async function patchRule(id: string, patch: { muteHours?: number; enabled?: boolean }) {
    const saved = await api<{ rule: RuleRow }>(RULES, { method: "PATCH", body: { id, ...patch }, fail: "Could not update the rule" });
    if (saved?.rule) setRules((prev) => prev.map((rule) => (rule.id === id ? saved.rule! : rule)));
  }

  async function deleteRule(id: string) {
    if (!(await api(`${RULES}?id=${id}`, { method: "DELETE", fail: "Could not delete the rule" }))) return;
    setRules((prev) => prev.filter((rule) => rule.id !== id));
    toast.success("Rule deleted");
  }

  async function createChannel(body: NewChannel) {
    const made = await api<{ channel: ChannelRow }>(CHANNELS, { method: "POST", body, fail: "Could not add the channel" });
    if (!made?.channel) return;
    setChannels((prev) => [...prev, made.channel!]);
    setForm(null);
    toast.success("Channel added");
  }

  async function deleteChannel(id: string) {
    if (!(await api(`${CHANNELS}?id=${id}`, { method: "DELETE", fail: "Could not remove the channel" }))) return;
    setChannels((prev) => prev.filter((channel) => channel.id !== id));
    // Rules that pointed at it are one destination down.
    setRules((prev) => prev.map((rule) => ({ ...rule, channelIds: rule.channelIds.filter((c) => c !== id) })));
    toast.success("Channel removed");
  }

  /** Prove a channel end to end now, not the first time something breaks. */
  async function sendTest({ id, label }: ChannelRow) {
    setTesting(id);
    const result = await api<{ ok: boolean }>(`${CHANNELS}/test`, { method: "POST", body: { id }, fail: "Could not send a test" });
    setTesting(null);
    if (!result) return;
    const lastError = result.ok ? null : result.error || "The channel did not accept the message";
    if (lastError) toast.error(lastError);
    else toast.success(`Test sent to ${label}`);
    setChannels((prev) => prev.map((row) => (row.id === id ? { ...row, lastError, lastDeliveredAt: lastError ? row.lastDeliveredAt : new Date() } : row)));
  }

  async function acknowledgeAll() {
    if (!(await api("/api/alerts/events", { method: "POST", body: {}, fail: "Could not acknowledge" }))) return;
    setEvents((prev) => prev.map((event) => ({ ...event, acknowledgedAt: event.acknowledgedAt ?? new Date() })));
  }

  return (
    <div className="space-y-10">
      <PageHeader
        title="Alerts"
        description="Hear about it when a number crosses your line."
        actions={fresh ? <Button variant="outline" onClick={() => void acknowledgeAll()}><CheckIcon aria-hidden />Acknowledge {fresh}</Button> : null}
      />

      {available ? null : (
        <p className="panel p-4 text-sm">
          Alerts are not part of the {planName} plan. Solo adds email, Team adds Slack and Discord, and self-hosted has all three.
        </p>
      )}

      <Section
        title="Rules"
        description="One number on one source, and the line it must not cross."
        actions={alertable.length ? <Button size="sm" onClick={() => setForm("rule")}><PlusIcon aria-hidden />New rule</Button> : null}
      >
        {!alertable.length ? (
          <EmptyState title="No sources to watch yet" description="Connect a source and its numbers become available here." action={<Link href="/connections" className={pill()}>Go to Connections</Link>} />
        ) : !rules.length ? (
          <p className="panel p-6 text-center text-sm text-muted-foreground">No rules yet.</p>
        ) : (
          <ul className="rows">
            {rules.map((rule) => {
              const watched = metrics.find((m) => m.key === rule.metric)?.label ?? rule.metric;
              const muted = rule.mutedUntil && new Date(rule.mutedUntil) > new Date();
              const name = `${watched} on ${rule.connectionLabel}`;
              const breached = rule.lastState === "breached";
              return (
                <li key={rule.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 pr-2 pl-4 text-sm">
                  <SourceIcon provider={rule.provider} className="size-5" />
                  <div className="min-w-0 flex-1 basis-56">
                    <p><span className="font-medium">{watched}</span> {COMPARATOR_LABEL[rule.comparator]} {rule.threshold}</p>
                    <p className="flex gap-3 text-xs text-muted-foreground">
                      <span>{rule.connectionLabel}</span>
                      <span>{rule.channelIds.length ? plural(rule.channelIds.length, "channel") : "In-app only"}</span>
                      {muted ? <span>Muted</span> : null}
                    </p>
                  </div>
                  <Badge tone={!rule.lastState ? "neutral" : breached ? "error" : "ok"}>
                    {!rule.lastState ? "Not evaluated yet" : `${breached ? "Breached" : "OK"}${rule.lastValue ? ` at ${rule.lastValue}` : ""}`}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Switch checked={rule.enabled} aria-label={`Rule enabled: ${name}`} onCheckedChange={(enabled) => void patchRule(rule.id, { enabled })} />
                    <IconButton label={muted ? `Unmute rule: ${name}` : `Mute rule for 24 hours: ${name}`} onClick={() => void patchRule(rule.id, { muteHours: muted ? 0 : 24 })}>
                      <BellSlashIcon aria-hidden weight={muted ? "fill" : "regular"} className={cn(muted && "text-warning")} />
                    </IconButton>
                    <IconButton label={`Delete rule: ${name}`} onClick={() => void deleteRule(rule.id)}><TrashIcon aria-hidden /></IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section
        title="Channels"
        description="Where alerts go. Without one, a rule still records below."
        actions={available && canManage ? <Button size="sm" onClick={() => setForm("channel")}><PlusIcon aria-hidden />Add channel</Button> : null}
      >
        {available && !canManage ? <PermissionHint permission="manageChannels">add, test or remove a channel</PermissionHint> : null}
        {!channels.length ? <p className="panel p-6 text-center text-sm text-muted-foreground">No channels yet.</p> : (
          <ul className="rows">
            {channels.map((channel) => (
              <li key={channel.id} className="flex items-center gap-3 py-3 pr-2 pl-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{channel.label}</p>
                  <p className={cn("truncate text-xs text-muted-foreground", channel.lastError && "text-destructive")}>
                    {channel.lastError ?? (channel.lastDeliveredAt ? `Last delivered ${relativeAge(channel.lastDeliveredAt)}` : "Nothing sent yet")}
                  </p>
                </div>
                <Badge>{CHANNEL[channel.kind].label}</Badge>
                {canManage ? (
                  <>
                    <Button size="sm" variant="outline" disabled={testing === channel.id} aria-label={`Send test to ${channel.label}`} onClick={() => void sendTest(channel)}>
                      {testing === channel.id ? "Sending…" : "Send test"}
                    </Button>
                    <IconButton label={`Remove channel ${channel.label}`} onClick={() => void deleteChannel(channel.id)}><TrashIcon aria-hidden /></IconButton>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="History" description="Every time a rule changed its mind, whether or not a channel took it.">
        {!events.length ? <p className="panel p-6 text-center text-sm text-muted-foreground">Nothing has fired.</p> : (
          <ul className="rows">
            {events.map((event) => (
              <li key={event.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <SourceIcon provider={event.provider} className="size-5" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{event.message}</p>
                  <p className="text-xs text-muted-foreground">{event.connectionLabel}, {relativeAge(event.createdAt)}</p>
                </div>
                {isNew(event) ? <Badge tone="error">New</Badge> : null}
                <Badge tone={event.state === "breached" ? "neutral" : "ok"}>{event.state === "breached" ? "Breached" : "Recovered"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {form === "rule" ? <RuleForm connections={alertable} metrics={metrics} channels={channels} onCancel={() => setForm(null)} onCreate={createRule} /> : null}
      {form === "channel" ? (
        <ChannelForm allowedChannels={allowedChannels} emailReady={emailReady} emailSetupHint={emailSetupHint} onCancel={() => setForm(null)} onCreate={createChannel} />
      ) : null}
    </div>
  );
}
