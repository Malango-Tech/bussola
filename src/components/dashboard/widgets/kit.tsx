import type { ReactNode } from "react";
import Link from "next/link";
import { SourceIcon, getSourceMeta } from "@/components/brand/source-icons";
import type { Tone } from "@/components/ui/button";
import type { Provider } from "@/lib/providers";
import { useIsShared } from "@/lib/widgets/widget-data-store";
import { cn } from "@/lib/utils";
import { statusStripSummary } from "./chart-summary";

/* Everything a widget is drawn with. Widgets differ in data, not in looks. */

const TEXT: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  ok: "text-success",
  warn: "text-warning",
  error: "text-destructive",
};

export function Note({ children }: { children: ReactNode }) {
  return <p className="shrink-0 truncate text-xs text-muted-foreground">{children}</p>;
}

/** The number itself; every headline figure in the app is this. */
export function Figure({ children, tone }: { children: ReactNode; tone?: Tone }) {
  return (
    <p className={cn("truncate text-3xl leading-tight font-semibold tracking-tight tabular-nums", tone && TEXT[tone])}>
      {children}
    </p>
  );
}

export function Stat({ label, value, hint, trend, tone = "neutral" }: {
  label: string;
  value: string;
  hint?: string;
  trend?: string;
  tone?: Tone;
}) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-2">
      <div className="min-w-0">
        <Note>{label}</Note>
        <Figure>{value}</Figure>
      </div>
      <p className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{hint}</span>
        {trend ? <span className={cn("shrink-0 tabular-nums", TEXT[tone])}>{trend}</span> : null}
      </p>
    </div>
  );
}

const STATUS: Record<string, [word: string, color: string]> = {
  ok: ["Operational", "bg-success"],
  warn: ["Degraded", "bg-warning"],
  error: ["Down", "bg-destructive"],
  idle: ["Idle", "bg-muted-foreground/40"],
};

export const statusLabel = (status: string) => STATUS[status]?.[0] ?? "Unknown";

/** `announce` speaks the state where nothing beside the dot says it. */
export function StatusDot({ status, announce }: { status: string; announce?: boolean }) {
  return (
    <>
      <span className={cn("inline-block size-2 shrink-0 rounded-full", STATUS[status]?.[1] ?? "bg-muted-foreground/40")} aria-hidden />
      {announce ? <span className="sr-only">{statusLabel(status)}</span> : null}
    </>
  );
}

export type StatusRow = { id: string; name: string; status: string; detail?: string; provider?: string };

export function StatusList({ items, sources }: { items: StatusRow[]; sources?: boolean }) {
  return (
    <ul className="min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain">
      {items.map((item) => (
        <li key={`${item.provider}-${item.id}`} className="flex items-center gap-2.5 py-2 text-sm">
          <StatusDot status={item.status} />
          {sources ? <SourceIcon provider={item.provider as Provider} className="size-3.5" /> : null}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{item.name}</p>
            {sources ? null : <Note>{item.detail}</Note>}
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">{statusLabel(item.status)}</span>
        </li>
      ))}
    </ul>
  );
}

/** A history of states, oldest first. Read out as counts, since colour is all a block has. */
export function Strip({ data, label }: { label: string; data: Array<{ key?: string | number; color?: string; tooltip?: string; status?: string }> }) {
  return (
    <div role="img" aria-label={statusStripSummary(label, data)} className="flex h-8 gap-0.5">
      {data.map((block, i) => (
        <span key={block.key ?? i} title={block.tooltip} className={cn("flex-1 rounded-[3px] hover:opacity-60", block.color ?? "bg-muted-foreground/30")} />
      ))}
    </div>
  );
}

export type BarRow = { label: string; value: number; display: string; second?: boolean };

export function Bars({ rows, note }: { rows: BarRow[]; note?: ReactNode }) {
  const max = Math.max(...rows.map((row) => Math.abs(row.value)), Number.MIN_VALUE);
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center-safe gap-3 overflow-y-auto">
      {rows.map((row, i) => (
        <div key={i} className="space-y-1.5">
          <p className="flex justify-between gap-3 text-sm">
            <span className="truncate text-muted-foreground">{row.label}</span>
            <span className="font-medium tabular-nums">{row.display}</span>
          </p>
          <div className="h-2 rounded-full bg-muted" aria-hidden>
            <div
              className={cn("h-full rounded-full", row.second ? "bg-foreground/60" : "bg-chart")}
              style={{ width: `${Math.max((Math.abs(row.value) / max) * 100, 3)}%` }}
            />
          </div>
        </div>
      ))}
      {note ? <Note>{note}</Note> : null}
    </div>
  );
}

/** Two lines in one cell: what it is, and what it belongs to. */
export function Named({ name, sub, dot, announce }: { name: ReactNode; sub?: ReactNode; dot?: string; announce?: boolean }) {
  return (
    <div className="flex min-w-0 items-baseline gap-2">
      {dot ? <StatusDot status={dot} announce={announce} /> : null}
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        {sub ? <Note>{sub}</Note> : null}
      </div>
    </div>
  );
}

/** A column: its header and its cell. The first column stretches, the last sits right. */
export type Column<T> = [header: string, cell: (row: T) => ReactNode];

export function DataTable<T>({ rows, columns, id, children }: {
  rows: T[];
  columns: Column<T>[];
  id: (row: T) => string;
  children?: ReactNode;
}) {
  const align = (i: number) => (i === 0 ? "w-full max-w-28 pr-3 text-left" : i === columns.length - 1 ? "pl-3 text-right whitespace-nowrap tabular-nums" : "whitespace-nowrap text-left");
  return (
    <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-card text-xs text-muted-foreground">
          <tr>{columns.map(([header], i) => <th key={header} className={cn("border-b pb-2 font-normal", align(i))}>{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={id(row)}>{columns.map(([header, cell], i) => <td key={header} className={cn("py-2", align(i))}>{cell(row)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {children}
    </div>
  );
}

/** The way to a source's settings. A visitor on a share link has no such page, so they see none. */
export function ConnectionsLink({ children }: { children: ReactNode }) {
  if (useIsShared()) return null;
  return <Link href="/connections" className="truncate font-medium text-foreground underline-offset-4 hover:underline">{children}</Link>;
}

/** One treatment for every "nothing to show": empty, failed, or not connected. */
export function Message({ title, fix }: { title: string; fix?: string }) {
  return (
    <div data-slot="widget-message" className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 text-center text-sm">
      <p className="text-balance text-muted-foreground">{title}</p>
      {fix ? <ConnectionsLink>{fix}</ConnectionsLink> : null}
    </div>
  );
}

export const sourceName = (provider?: string) => (provider && provider !== "multi" ? getSourceMeta(provider).title : "a source");

export function ConnectPrompt({ provider }: { provider?: string }) {
  return <Message title={`Connect ${sourceName(provider)} to see this widget.`} fix="Open Connections" />;
}
