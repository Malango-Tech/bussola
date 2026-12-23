import { requirePageTenant } from "@/lib/auth/tenant";
import { COMING_SOON_PROVIDERS, LIVE_PROVIDERS, listConnections } from "@/lib/connectors";
import { widgetProvider } from "@/lib/widgets/registry";
import { ConnectionsManager } from "./connections-manager";

export default async function ConnectionsPage() {
  const repos = await requirePageTenant();
  const [connections, widgetTypes] = await Promise.all([listConnections(repos), repos.widgets.listTypes()]);

  const widgetCounts: Record<string, number> = {};
  for (const provider of widgetTypes.map(widgetProvider)) {
    if (provider) widgetCounts[provider] = (widgetCounts[provider] ?? 0) + 1;
  }

  return (
    <ConnectionsManager
      // Picked field by field: a connection row also carries its encrypted secret.
      connections={connections.map(({ id, provider, label, status, lastError, syncEnabled, lastSyncedAt, consecutiveFailures }) => ({
        id, provider, label, status, lastError, syncEnabled, lastSyncedAt, consecutiveFailures,
      }))}
      liveProviders={LIVE_PROVIDERS}
      comingSoon={COMING_SOON_PROVIDERS}
      widgetCounts={widgetCounts}
    />
  );
}
