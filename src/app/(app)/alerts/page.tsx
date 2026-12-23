import { ruleView } from "@/lib/alerts/view";
import { METRICS } from "@/lib/alerts/metrics";
import { requirePageTenant } from "@/lib/auth/tenant";
import { entitlementsFor } from "@/lib/billing/entitlements";
import { listConnections } from "@/lib/connectors";
import { emailConfigured, EMAIL_SETUP_HINT } from "@/lib/notify/email";
import { AlertsManager } from "./alerts-manager";

export default async function AlertsPage() {
  const repos = await requirePageTenant();
  const [rules, channels, events, connections, entitlements] = await Promise.all([
    repos.alertRules.list(),
    repos.channels.list(),
    repos.alertEvents.list(50),
    listConnections(repos),
    entitlementsFor(repos.ctx.organizationId),
  ]);

  // Rows are picked field by field: a channel row carries its webhook URL and a
  // connection row its secret, and neither may reach the browser.
  return (
    <AlertsManager
      initialRules={rules.map(ruleView)}
      initialChannels={channels.map(({ id, kind, label, lastError, lastDeliveredAt }) => ({ id, kind, label, lastError, lastDeliveredAt }))}
      initialEvents={events.map(({ id, state, message, connectionLabel, provider, acknowledgedAt, createdAt }) => ({
        id, state, message, connectionLabel, provider, acknowledgedAt, createdAt,
      }))}
      connections={connections.map(({ id, provider, label }) => ({ id, provider, label }))}
      metrics={METRICS.map(({ key, provider, label, description, defaultComparator, defaultThreshold }) => ({
        key, provider, label, description, defaultComparator, defaultThreshold,
      }))}
      allowedChannels={entitlements.features.alertChannels}
      planName={entitlements.planName}
      emailReady={emailConfigured()}
      emailSetupHint={EMAIL_SETUP_HINT}
    />
  );
}
