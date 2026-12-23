"use client";

import { useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { seriesSummary, shareSummary } from "./chart-summary";

export type Point = { label: string; value: number; display: string; hint?: string };

/**
 * One measure over time, as an area or as columns.
 *
 * Drawn by hand: the plot is a single stretched path (or a row of divs), so a
 * chart costs no library and no measuring pass. The whole figure is one image
 * with a written summary; pointing at it reads out the nearest point.
 */
export function SeriesChart({ points, label, kind = "area", max, color = 1, className }: {
  points: Point[];
  /** What is measured: the start of the accessible name. */
  label: string;
  kind?: "area" | "bars";
  /** Fixed upper bound, so rates stay comparable from day to day. */
  max?: number;
  color?: 1 | 2;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const bars = kind === "bars";
  if (points.length < (bars ? 1 : 2)) {
    return <p className="text-sm text-muted-foreground">Not enough history to chart yet.</p>;
  }

  const values = points.map((point) => point.value);
  const high = max ?? (Math.max(...values) || 1);
  // Columns grow from zero. A line only has to show its shape, so it may zoom in.
  const low = bars || max ? 0 : Math.min(...values);
  const pad = bars || max ? 0 : Math.max((high - low) * 0.12, Math.abs(high) * 0.02, 1e-6);
  const y = (value: number) => ((value - low + pad) / (high - low + 2 * pad)) * 100;
  const x = (index: number) => (bars ? (index + 0.5) / points.length : index / (points.length - 1)) * 100;
  const line = points.map((point, i) => `${x(i).toFixed(2)} ${(100 - y(point.value)).toFixed(2)}`).join("L");
  const stroke = `var(--chart-${color})`;
  const point = active === null ? undefined : points[active];

  function track(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    setActive(bars ? Math.min(Math.floor(at * points.length), points.length - 1) : Math.round(at * (points.length - 1)));
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-1.5", className)}>
      <div
        role="img"
        aria-label={seriesSummary(label, points)}
        className="relative min-h-8 flex-1 touch-pan-y"
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setActive(null)}
      >
        {bars ? (
          <div className="flex h-full items-end border-b">
            {points.map((item, i) => (
              <div key={i} className="flex h-full flex-1 items-end px-px">
                <div
                  className={cn("mx-auto w-full max-w-6 rounded-t-[4px] transition-opacity", active !== null && active !== i && "opacity-45")}
                  style={{ height: `${Math.max(y(item.value), item.value > 0 ? 2 : 0)}%`, background: stroke }}
                />
              </div>
            ))}
          </div>
        ) : (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden>
            <path d={`M0 100L${line}L100 100Z`} fill={stroke} opacity=".14" />
            <path d={`M${line}`} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        {point && active !== null ? (
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {bars ? null : (
              <>
                <span className="absolute inset-y-0 w-px bg-muted-foreground/40" style={{ left: `${x(active)}%` }} />
                <span className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-card" style={{ left: `${x(active)}%`, bottom: `${y(point.value)}%`, background: stroke }} />
              </>
            )}
            {/* Shifting by its own share of the width keeps the readout inside the plot. */}
            <p className="absolute top-0 rounded-lg border bg-popover px-2 py-1 text-xs whitespace-nowrap shadow-lg" style={{ left: `${x(active)}%`, translate: `-${x(active)}%` }}>
              <b className="font-semibold tabular-nums">{point.display}</b>{" "}
              <span className="text-muted-foreground">{point.label}{point.hint ? `, ${point.hint}` : ""}</span>
            </p>
          </div>
        ) : null}
      </div>
      <p className="flex justify-between text-[11px] leading-none text-muted-foreground tabular-nums" aria-hidden>
        <span>{points[0]!.label}</span>
        <span>{points[points.length - 1]!.label}</span>
      </p>
    </div>
  );
}

export type Share = { id: string; name: string; value: number; display: string; sharePct: number };

const percent = (value: number) => `${value.toFixed(value % 1 === 0 ? 0 : 1)}%`;

/** How a whole splits up. The list beside the ring carries every figure. */
export function DonutChart({ items, label }: { items: Share[]; label: string }) {
  const total = items.reduce((sum, item) => sum + Math.max(item.value, 0), 0);
  if (total <= 0) return <p className="text-sm text-muted-foreground">No positive values to chart.</p>;

  // Colour follows the entry, and past the palette everything is neutral.
  const color = (index: number) => (index < 5 ? `var(--chart-${index + 1})` : "var(--muted-foreground)");
  const lengths = items.map((item) => (Math.max(item.value, 0) / total) * 100);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-4">
      <svg viewBox="0 0 42 42" role="img" aria-label={shareSummary(label, items)} className="max-h-full w-full -rotate-90">
        {items.map((item, i) => (
          <circle
            key={item.id}
            cx="21" cy="21" r="17"
            pathLength="100"
            fill="none"
            stroke={color(i)}
            strokeWidth="7"
            strokeDasharray={`${Math.max(lengths[i]! - (items.length > 1 ? 1 : 0), 0)} 100`}
            strokeDashoffset={-lengths.slice(0, i).reduce((sum, length) => sum + length, 0)}
          >
            <title>{`${item.name}: ${item.display}`}</title>
          </circle>
        ))}
      </svg>
      <ul className="max-h-full space-y-2 overflow-y-auto text-xs">
        {items.map((item, i) => (
          <li key={item.id} className="flex items-baseline gap-2">
            <span className="size-2 shrink-0 rounded-[2px]" style={{ background: color(i) }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <span className="text-right tabular-nums">
              {item.display} <span className="text-muted-foreground">{percent(item.sharePct)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
