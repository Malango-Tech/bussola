"use client";

import Link from "next/link";
import { ArrowSquareOutIcon, DotsSixVerticalIcon, GearSixIcon, TrashIcon } from "@phosphor-icons/react";
import { Loading } from "@/components/brand/mark";
import { SourceIcon, getSourceMeta } from "@/components/brand/source-icons";
import { IconButton, pill } from "@/components/ui/button";
import { ConnectPrompt, Message, Note, sourceName } from "@/components/dashboard/widgets/kit";
import { READ_THROUGH_WIDGETS, renderSnapshotWidget } from "@/components/dashboard/widgets/renderers";
import { applyWidgetConfig, type WidgetConfig } from "@/lib/widgets/config";
import { getWidgetDefinition, type WidgetType } from "@/lib/widgets/registry";
import type { CanvasWidgetDto } from "@/lib/widgets/serialize";
import { isReadThroughType, readEnvelope, type SnapshotWidgetType } from "@/lib/widgets/snapshots";
import { useWidgetData } from "@/lib/widgets/widget-data-store";
import { relativeAge } from "@/lib/widgets/widget-format";
import { cn } from "@/lib/utils";

type BodyProps = { type: WidgetType; connectionId?: string | null; config?: WidgetConfig };

/** A widget's content, with everything that is the same for all of them around it. */
export function WidgetBody({ type, connectionId, config = {} }: BodyProps) {
  if (isReadThroughType(type)) {
    const ReadThrough = READ_THROUGH_WIDGETS[type];
    // Keyed on the connection: a cursor belongs to one account.
    return <ReadThrough key={connectionId ?? "default"} connectionId={connectionId} config={config} />;
  }
  return <SnapshotWidget type={type} connectionId={connectionId} config={config} />;
}

function SnapshotWidget({ type, connectionId, config }: { type: SnapshotWidgetType; connectionId?: string | null; config: WidgetConfig }) {
  const { data, error, loading } = useWidgetData(type, connectionId);
  if (loading) return <Loading label="Loading widget" />;
  // One failed poll does not take away figures that are already on screen.
  if (!data) return error ? <Message title={error} action={{ href: "/connections", label: "Check Connections" }} /> : null;

  const { needsConnection, provider = getWidgetDefinition(type)?.provider, _sync: sync, _demo: demo } = readEnvelope(data);
  if (needsConnection) return <ConnectPrompt provider={provider} />;
  // The worker gave up on this source, so its last snapshot must not pass for current.
  if (sync?.disabled) {
    return <Message title={sync.lastError || "Syncing stopped for this source."} action={{ href: "/connections", label: "Reconnect" }} />;
  }

  // Sample rows belong to no connection, so a chosen set would hide them all.
  const view = applyWidgetConfig(type, demo ? { ...config, connectionIds: undefined } : config, data);
  const synced = relativeAge(sync?.fetchedAt);
  return (
    <>
      {demo ? (
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Demo data</span>
          <Link href="/connections" className="truncate font-medium text-foreground underline-offset-4 hover:underline">
            Connect {sourceName(provider)}
          </Link>
        </div>
      ) : null}
      {sync?.stale || error ? <div className="mb-2"><Note>{synced ? `Last updated ${synced}` : (error ?? "Out of date")}</Note></div> : null}
      {/* Scope, limit and range narrow the snapshot all widgets of a source share. */}
      <div className="flex min-h-0 flex-1 flex-col">{renderSnapshotWidget(type, view)}</div>
    </>
  );
}

/** Names these widgets once shipped with, stored back when the title was copied at creation. */
const LEGACY_TITLES = new Set([
  "Railway Tracker", "Railway Uptime", "Supabase Health", "Netlify Tracker", "Qonto Balance", "Qonto Transactions",
]);

export function WidgetFrame({ widget, sourceLabel, editing, onConfigure, onRemove }: {
  widget: CanvasWidgetDto;
  /** The account's own name, when several could be feeding this widget. */
  sourceLabel?: string | null;
  editing?: boolean;
  onConfigure?: () => void;
  onRemove?: () => void;
}) {
  const type = widget.widgetType as WidgetType;
  const def = getWidgetDefinition(type);
  const heading = (widget.title && !LEGACY_TITLES.has(widget.title) && widget.title) || def?.name || type;
  const narrowed = [sourceLabel, widget.config.scope].filter(Boolean).join(", ");

  return (
    <article className={cn("panel flex h-full min-h-0 flex-col overflow-hidden", editing && "border-almond/60")}>
      <header className={cn("flex h-11 shrink-0 items-center gap-2 pr-1.5 pl-4", editing && "drag-handle cursor-grab active:cursor-grabbing")}>
        {editing ? <DotsSixVerticalIcon className="-ml-1.5 size-4 shrink-0 text-muted-foreground max-lg:hidden" aria-hidden /> : null}
        {def ? <SourceIcon provider={def.provider} className="size-4" decorative /> : null}
        <h2 className="truncate text-sm font-medium">{heading}</h2>
        {narrowed ? <Note>{narrowed}</Note> : null}
        <div className="ml-auto flex shrink-0 items-center">
          {editing ? (
            <>
              <IconButton label={`Configure ${heading}`} onClick={onConfigure}><GearSixIcon aria-hidden /></IconButton>
              <IconButton label={`Remove ${heading}`} onClick={onRemove}><TrashIcon aria-hidden /></IconButton>
            </>
          ) : null}
          {def?.sourceUrl ? (
            <a
              href={def.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${heading} in ${getSourceMeta(def.provider).title}`}
              title={`Open in ${getSourceMeta(def.provider).title}`}
              className={pill({ variant: "ghost", size: "icon" })}
            >
              <ArrowSquareOutIcon aria-hidden />
            </a>
          ) : null}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 pb-4">
        <WidgetBody type={type} connectionId={widget.connectionId} config={widget.config} />
      </div>
    </article>
  );
}
