import type { Provider } from "@/lib/providers";

/* The shapes the alerts screen works in, and the words it uses for them. */

export type ChannelKind = "email" | "slack" | "discord";
export type Comparator = "above" | "below" | "equals" | "not_equals";

export type MetricOption = {
  key: string;
  provider: Provider;
  label: string;
  description: string;
  defaultComparator: "above" | "below";
  defaultThreshold: number;
};

/** A Date from the server page, its ISO string from the API. */
type When = Date | string | null;

export type RuleRow = {
  id: string;
  connectionLabel: string;
  provider: Provider;
  metric: string;
  comparator: Comparator;
  threshold: string;
  channelIds: string[];
  enabled: boolean;
  lastState: string | null;
  lastValue: string | null;
  mutedUntil: When;
};
export type ChannelRow = { id: string; kind: ChannelKind; label: string; lastError: string | null; lastDeliveredAt: When };
export type EventRow = {
  id: string;
  state: string;
  message: string;
  connectionLabel: string;
  provider: Provider;
  acknowledgedAt: When;
  createdAt: Date | string;
};

/** A source a rule can watch. */
export type AlertableConnection = { id: string; provider: Provider; label: string };

/** What the forms hand back: the API's create payloads, exactly. */
export type NewRule = {
  connectionId: string;
  metric: string;
  comparator: Comparator;
  threshold: number;
  channelIds: string[];
  cooldownMinutes: number;
};
export type NewChannel = { kind: ChannelKind; label: string; target: string };

export const COMPARATOR_LABEL: Record<Comparator, string> = {
  above: "goes above",
  below: "drops below",
  equals: "equals",
  not_equals: "is not",
};

export const CHANNEL: Record<ChannelKind, { label: string; placeholder: string }> = {
  email: { label: "Email", placeholder: "alerts@yourcompany.com" },
  slack: { label: "Slack", placeholder: "https://hooks.slack.com/services/…" },
  discord: { label: "Discord", placeholder: "https://discord.com/api/webhooks/…" },
};
