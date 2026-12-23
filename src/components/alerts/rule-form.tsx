"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { PROVIDER_CATALOG } from "@/lib/connectors/catalog";
import { CHANNEL, COMPARATOR_LABEL, type AlertableConnection, type ChannelRow, type Comparator, type MetricOption, type NewRule } from "./types";

const COOLDOWNS = [15, 30, 60, 180, 360, 720, 1440];

/**
 * A metric brings its own comparator and threshold: a number typed for "failed
 * deploys" means nothing once the rule watches MRR. The threshold stays text,
 * so a half-entered "-" is not rewritten.
 */
const defaultsOf = (metric?: MetricOption) => ({
  metric: metric?.key ?? "",
  comparator: (metric?.defaultComparator ?? "above") as Comparator,
  threshold: String(metric?.defaultThreshold ?? 0),
});

export function RuleForm({ connections, metrics, channels, onCancel, onCreate }: {
  connections: AlertableConnection[];
  metrics: MetricOption[];
  channels: ChannelRow[];
  onCancel: () => void;
  onCreate: (input: NewRule) => Promise<unknown>;
}) {
  /** Only this source's metrics: a Stripe rule cannot watch Railway. */
  const metricsOf = (connectionId: string) => {
    const provider = connections.find((c) => c.id === connectionId)?.provider;
    return metrics.filter((m) => m.provider === provider);
  };
  const [form, setForm] = useState(() => {
    const connectionId = connections[0]?.id ?? "";
    return { connectionId, ...defaultsOf(metricsOf(connectionId)[0]), channelIds: [] as string[], cooldownMinutes: 60 };
  });
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  const available = metricsOf(form.connectionId);
  const metric = available.find((m) => m.key === form.metric);
  const threshold = Number(form.threshold);
  const valid = metric && form.threshold.trim() !== "" && Number.isFinite(threshold);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    await onCreate({ ...form, threshold });
    setSaving(false);
  }

  return (
    <Modal onClose={onCancel} title="New rule" className="max-w-lg">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="rule-connection" label="Source">
          <Select id="rule-connection" value={form.connectionId} onChange={(e) => set({ connectionId: e.target.value, ...defaultsOf(metricsOf(e.target.value)[0]) })}>
            {connections.map((c) => <option key={c.id} value={c.id}>{c.label} ({PROVIDER_CATALOG[c.provider].name})</option>)}
          </Select>
        </Field>
        <Field id="rule-metric" label="Watch" hint={metric?.description}>
          <Select id="rule-metric" aria-describedby="rule-metric-hint" value={form.metric} onChange={(e) => set(defaultsOf(available.find((m) => m.key === e.target.value)))}>
            {available.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field id="rule-comparator" label="When it">
            <Select id="rule-comparator" value={form.comparator} onChange={(e) => set({ comparator: e.target.value as Comparator })}>
              {Object.entries(COMPARATOR_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Select>
          </Field>
          <Field id="rule-threshold" label="Threshold">
            <Input id="rule-threshold" type="number" step="any" value={form.threshold} onChange={(e) => set({ threshold: e.target.value })} />
          </Field>
        </div>
        <Field id="rule-cooldown" label="Don’t repeat within" hint="Recoveries are always sent immediately.">
          <Select id="rule-cooldown" value={form.cooldownMinutes} onChange={(e) => set({ cooldownMinutes: Number(e.target.value) })}>
            {COOLDOWNS.map((n) => <option key={n} value={n}>{n < 60 ? `${n} minutes` : n === 60 ? "1 hour" : `${n / 60} hours`}</option>)}
          </Select>
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Notify</legend>
          {channels.length === 0 ? <p className="text-xs text-muted-foreground">No channels yet, so this rule will record here and nowhere else.</p> : null}
          <div className="flex flex-wrap gap-2">
            {channels.map((channel) => {
              const on = form.channelIds.includes(channel.id);
              return (
                <Button
                  key={channel.id}
                  size="sm"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  onClick={() => set({ channelIds: on ? form.channelIds.filter((id) => id !== channel.id) : [...form.channelIds, channel.id] })}
                >
                  {channel.label} ({CHANNEL[channel.kind].label})
                </Button>
              );
            })}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={!valid || saving}>{saving ? "Creating…" : "Create rule"}</Button>
        </div>
      </form>
    </Modal>
  );
}
