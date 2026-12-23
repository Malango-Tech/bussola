import { GettingStarted } from "./getting-started";
import { EmptyState, PageHeader } from "@/components/layout/page";
import { requirePageTenant } from "@/lib/auth/tenant";
import { compact } from "@/lib/widgets/layout";
import { getWidgetDefinition } from "@/lib/widgets/registry";
import { DashboardCard, type DashboardSummary } from "./dashboard-card";
import { CreateDashboard } from "./name-dialog";

export default async function DashboardsPage() {
  const repos = await requirePageTenant();
  const [dashboards, widgets, connectionCount] = await Promise.all([
    repos.dashboards.list(),
    repos.widgets.listTypesByDashboard(),
    repos.connections.count(),
  ]);

  const tiles = Map.groupBy(widgets, (widget) => widget.dashboardId);
  const summaries: DashboardSummary[] = dashboards
    .map(({ id, name, updatedAt, starred }) => ({
      id,
      name,
      updatedAt,
      starred,
      tiles: compact(tiles.get(id) ?? []).slice(0, 12).map(({ widgetType, x, y, w, h }) => ({
        provider: getWidgetDefinition(widgetType)?.provider ?? "multi", x, y, w, h,
      })),
    }))
    .sort((a, b) => Number(b.starred) - Number(a.starred));

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboards" actions={summaries.length ? <CreateDashboard /> : null} />
      <GettingStarted done={[connectionCount > 0, dashboards.length > 0, widgets.length > 0]} />
      {summaries.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summaries.map((dashboard) => <DashboardCard key={dashboard.id} dashboard={dashboard} />)}
        </ul>
      ) : (
        <EmptyState
          title="Start with a blank canvas"
          description="Deploys, errors, revenue and cash, arranged the way you look at them."
          action={<CreateDashboard />}
        />
      )}
    </div>
  );
}
