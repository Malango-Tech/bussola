"use client";

import { Mark } from "@/components/brand/mark";
import { WidgetFrame } from "@/components/dashboard/widget-frame";
import { WidgetGrid } from "@/components/dashboard/widget-grid";
import { EmptyState, PageHeader } from "@/components/layout/page";
import type { CanvasWidgetDto } from "@/lib/widgets/serialize";
import { WidgetDataEndpoint } from "@/lib/widgets/widget-data-store";

/**
 * A dashboard as a visitor sees it: the owner's own frame and grid with editing
 * off, so the two cannot drift. Every request goes to the share endpoint, which
 * checks the token each time.
 */
export function SharedCanvas({ token, dashboardName, widgets, whiteLabel }: {
  token: string;
  dashboardName: string;
  widgets: CanvasWidgetDto[];
  whiteLabel: boolean;
}) {
  return (
    <WidgetDataEndpoint endpoint={`/api/share/${token}/data`}>
      <main className="mx-auto w-full max-w-[90rem] space-y-6 px-4 py-8 sm:px-6">
        <PageHeader title={dashboardName} description="Read-only, updates live" />
        {widgets.length
          ? <WidgetGrid widgets={widgets}>{(widget) => <WidgetFrame widget={widget} />}</WidgetGrid>
          : <EmptyState title="This dashboard has no widgets yet" />}
        {/* White-label removes the mark and the link, not the page. */}
        {whiteLabel ? null : (
          <footer className="flex items-center justify-center gap-2 pt-4 text-sm text-muted-foreground">
            <Mark className="size-4" />
            <span>Shared with <a href="https://usebussola.com" target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">Bussola</a></span>
          </footer>
        )}
      </main>
    </WidgetDataEndpoint>
  );
}
