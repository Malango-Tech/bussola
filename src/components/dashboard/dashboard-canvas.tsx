"use client";

import { lazy, Suspense, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Layout } from "react-grid-layout";
import { toast } from "sonner";
import { CaretDownIcon, CheckIcon, PencilSimpleIcon, PlusIcon, ShareNetworkIcon, StarIcon, TextTIcon } from "@phosphor-icons/react";
import { DashboardNameDialog } from "@/app/(app)/dashboards/name-dialog";
import { starDashboardAction } from "@/app/(app)/dashboards/actions";
import { api, plural } from "@/components/api-client";
import { WidgetFrame } from "@/components/dashboard/widget-frame";
import { WidgetGrid } from "@/components/dashboard/widget-grid";
import type { WidgetPatch } from "@/components/dashboard/widget-settings-dialog";
import { EmptyState, PageHeader } from "@/components/layout/page";
import { Button, IconButton } from "@/components/ui/button";
import { Menu, MenuItem } from "@/components/ui/menu";
import type { Provider } from "@/lib/providers";
import { getWidgetDefinition, type WidgetType } from "@/lib/widgets/registry";
import type { CanvasWidgetDto } from "@/lib/widgets/serialize";
import { refreshAllWidgets } from "@/lib/widgets/widget-data-store";

// Behind a click, so the canvas does not carry them.
const AddWidgetSheet = dynamic(() => import("./add-widget-sheet").then((m) => m.AddWidgetSheet), { ssr: false });
const WidgetSettingsDialog = dynamic(() => import("./widget-settings-dialog").then((m) => m.WidgetSettingsDialog), { ssr: false });
const ArrangeGrid = lazy(() => import("./arrange-grid").then((m) => ({ default: m.ArrangeGrid })));
const ShareDialog = dynamic(() => import("./share-dialog").then((m) => m.ShareDialog), { ssr: false });

/** Just enough of a connection to name it in a picker. */
export type ConnectionOption = { id: string; provider: Provider; label: string };
export type DashboardOption = { id: string; name: string; starred: boolean };

export function DashboardCanvas({ dashboard, dashboards, initialWidgets, connections, canShare, startAdding }: {
  dashboard: DashboardOption;
  /** Every dashboard, for the switcher behind the title. */
  dashboards: DashboardOption[];
  initialWidgets: CanvasWidgetDto[];
  connections: ConnectionOption[];
  canShare: boolean;
  /** Open the gallery at once: a new dashboard has nothing else to offer. */
  startAdding: boolean;
}) {
  const router = useRouter();
  const url = `/api/dashboards/${dashboard.id}/widgets`;
  const [widgets, setWidgets] = useState(initialWidgets);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState<"add" | "share" | "rename" | null>(startAdding ? "add" : null);
  const [configuring, setConfiguring] = useState<string | null>(null);
  const [starring, startStar] = useTransition();
  const close = () => setOpen(null);

  /** The account behind a widget, named only when several could be. */
  function sourceLabel(widget: CanvasWidgetDto) {
    const provider = getWidgetDefinition(widget.widgetType)?.provider;
    const candidates = connections.filter((c) => c.provider === provider);
    if (candidates.length < 2) return null;
    return (candidates.find((c) => c.id === widget.connectionId) ?? candidates[0]!).label;
  }

  async function add(widgetType: WidgetType) {
    const made = await api<{ widget: CanvasWidgetDto }>(url, { method: "POST", body: { widgetType }, fail: "Could not add the widget" });
    if (!made?.widget) return;
    setWidgets((prev) => [...prev, made.widget!]);
    setEditing(true);
    toast.success(`Added ${getWidgetDefinition(widgetType)?.name}`);
  }

  async function arrange(layout: Layout) {
    const layouts = layout.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }));
    const byId = new Map(layouts.map((item) => [item.i, item]));
    setWidgets((prev) => prev.map((w) => ({ ...w, layout: byId.get(w.id) ?? w.layout })));
    setSaving(true);
    await api(url, { method: "PUT", body: { layouts }, fail: "Could not save the layout" });
    setSaving(false);
  }

  async function configure(widgetId: string, patch: WidgetPatch) {
    const saved = await api<{ widget: CanvasWidgetDto }>(url, { method: "PATCH", body: { widgetId, ...patch }, fail: "Could not save the widget settings" });
    if (!saved?.widget) return false;
    setWidgets((prev) => prev.map((w) => (w.id === widgetId ? { ...saved.widget!, layout: w.layout } : w)));
    // A repointed widget must not show the old account until the next poll.
    refreshAllWidgets();
    return true;
  }

  async function remove(id: string) {
    if (await api(`${url}?widgetId=${id}`, { method: "DELETE", fail: "Could not remove the widget" })) {
      setWidgets((prev) => prev.filter((w) => w.id !== id));
    }
  }

  function toggleStar() {
    startStar(async () => {
      const result = await starDashboardAction(dashboard.id, !dashboard.starred);
      if (!result.ok) toast.error(result.error);
    });
  }

  const frame = (widget: CanvasWidgetDto) => (
    <WidgetFrame
      widget={widget}
      sourceLabel={sourceLabel(widget)}
      editing={editing}
      onConfigure={() => setConfiguring(widget.id)}
      onRemove={() => void remove(widget.id)}
    />
  );
  const target = widgets.find((w) => w.id === configuring);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <Menu
            trigger={
              <button type="button" className="flex max-w-full items-center gap-2 rounded-control hover:text-muted-foreground aria-expanded:text-muted-foreground">
                <span className="truncate">{dashboard.name}</span>
                <CaretDownIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Switch dashboard" />
              </button>
            }
          >
            {dashboards.map((d) => (
              <MenuItem key={d.id} render={<Link href={`/dashboards/${d.id}`} aria-current={d.id === dashboard.id ? "page" : undefined} />}>
                <span className="flex-1 truncate">{d.name}</span>
                {d.id === dashboard.id ? <CheckIcon aria-hidden /> : d.starred ? <StarIcon weight="fill" className="text-almond" aria-label="Starred" /> : null}
              </MenuItem>
            ))}
            <div role="separator" className="my-1.5 border-t" />
            <MenuItem onClick={() => setOpen("rename")}><TextTIcon aria-hidden />Rename this dashboard</MenuItem>
          </Menu>
        }
        description={editing ? (saving ? "Saving…" : <><span className="max-lg:hidden">Drag to move, pull a corner to resize. </span>Changes save by themselves.</>) : plural(widgets.length, "widget")}
        actions={
          <>
            <IconButton label={dashboard.starred ? "Unstar dashboard" : "Star dashboard"} aria-pressed={dashboard.starred} disabled={starring} onClick={toggleStar}>
              <StarIcon weight={dashboard.starred ? "fill" : "regular"} className={dashboard.starred ? "text-almond" : undefined} aria-hidden />
            </IconButton>
            <IconButton label="Share dashboard" onClick={() => setOpen("share")}><ShareNetworkIcon aria-hidden /></IconButton>
            {widgets.length ? (
              <Button variant="outline" aria-pressed={editing} onClick={() => setEditing(!editing)}>
                {editing ? <CheckIcon aria-hidden /> : <PencilSimpleIcon aria-hidden />}
                {editing ? "Done" : "Edit"}
              </Button>
            ) : null}
            <Button onClick={() => setOpen("add")}><PlusIcon aria-hidden />Add widget</Button>
          </>
        }
      />

      {widgets.length ? (
        editing ? (
          <Suspense fallback={<WidgetGrid widgets={widgets}>{frame}</WidgetGrid>}>
            <ArrangeGrid widgets={widgets} onArrange={(layout) => void arrange(layout)}>{frame}</ArrangeGrid>
          </Suspense>
        ) : <WidgetGrid widgets={widgets}>{frame}</WidgetGrid>
      ) : (
        <EmptyState
          title="Nothing on this canvas yet"
          description="Pick a widget and it lands here, ready to drag into place."
          action={<Button onClick={() => setOpen("add")}>Choose a widget</Button>}
        />
      )}

      {open === "add" ? <AddWidgetSheet connections={connections} onClose={close} onAdd={add} /> : null}
      {open === "share" ? <ShareDialog dashboardId={dashboard.id} dashboardName={dashboard.name} canShare={canShare} onClose={close} /> : null}
      {open === "rename" ? <DashboardNameDialog dashboard={dashboard} onClose={close} onDone={() => router.refresh()} /> : null}
      {target ? (
        <WidgetSettingsDialog widget={target} connections={connections} onClose={() => setConfiguring(null)} onSave={(patch) => configure(target.id, patch)} />
      ) : null}
    </div>
  );
}
