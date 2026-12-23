import { notFound } from "next/navigation";
import { DashboardCanvas } from "@/components/dashboard/dashboard-canvas";
import { requirePageTenant } from "@/lib/auth/tenant";
import { entitlementsFor } from "@/lib/billing/entitlements";
import { listConnections } from "@/lib/connectors";
import { toCanvasWidget } from "@/lib/widgets/serialize";

export default async function DashboardPage({ params, searchParams }: PageProps<"/dashboards/[id]">) {
  const { id } = await params;
  const { addWidget } = await searchParams;
  const repos = await requirePageTenant();
  const dashboard = await repos.dashboards.get(id);
  if (!dashboard) notFound();

  const [widgets, dashboards, connections, entitlements] = await Promise.all([
    repos.widgets.listFor(id),
    repos.dashboards.list(),
    listConnections(repos),
    entitlementsFor(repos.ctx.organizationId),
  ]);
  const option = (d: { id: string; name: string; starred: boolean }) => ({ id: d.id, name: d.name, starred: d.starred });

  return (
    <DashboardCanvas
      key={id}
      dashboard={option(dashboard)}
      dashboards={dashboards.map(option).sort((a, b) => Number(b.starred) - Number(a.starred))}
      initialWidgets={widgets.map(toCanvasWidget)}
      connections={connections.map((c) => ({ id: c.id, provider: c.provider, label: c.label }))}
      canShare={entitlements.features.sharing}
      startAdding={addWidget === "1" && widgets.length === 0}
    />
  );
}
