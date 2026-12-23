"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { StarIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { SourceIcon } from "@/components/brand/source-icons";
import { Button, IconButton } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { dayTime } from "@/lib/format/date";
import type { Provider } from "@/lib/providers";
import { deleteDashboardAction, starDashboardAction, type ActionResult } from "./actions";

type Tile = { provider: Provider | "multi"; x: number; y: number; w: number; h: number };
export type DashboardSummary = { id: string; name: string; updatedAt: Date; starred: boolean; tiles: Tile[] };

/** How many grid rows of the canvas the card shows. */
const ROWS = 8;

export function DashboardCard({ dashboard }: { dashboard: DashboardSummary }) {
  const { id, name, starred, tiles } = dashboard;
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    start(async () => {
      const result = await action();
      if (result.ok) onDone?.();
      else toast.error(result.error);
    });

  return (
    <li className="panel group relative overflow-hidden transition-colors hover:border-almond">
      {/* The canvas itself in miniature: the arrangement is what one recognises. */}
      <div className="planes relative h-40 overflow-hidden border-b" aria-hidden>
        <div className="absolute inset-x-4 top-4 h-36">
          {tiles.map((tile, i) => (
            <span
              key={i}
              className="absolute p-[2.5px]"
              style={{ left: `${(tile.x / 12) * 100}%`, top: `${(tile.y / ROWS) * 100}%`, width: `${(tile.w / 12) * 100}%`, height: `${(tile.h / ROWS) * 100}%` }}
            >
              <span className="flex size-full items-start overflow-hidden rounded-[5px] border bg-card p-1.5">
                <SourceIcon provider={tile.provider} className="size-3" decorative />
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1 py-3 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          {/* The pseudo-element spreads the link over the whole card. */}
          <Link href={`/dashboards/${id}`} className="block truncate font-medium before:absolute before:inset-0">{name}</Link>
          <p className="text-xs text-muted-foreground">Updated {dayTime(dashboard.updatedAt)}</p>
        </div>
        <IconButton className="relative z-10" label={starred ? `Unstar ${name}` : `Star ${name}`} aria-pressed={starred} disabled={pending} onClick={() => run(() => starDashboardAction(id, !starred))}>
          <StarIcon weight={starred ? "fill" : "regular"} className={starred ? "text-almond" : undefined} aria-hidden />
        </IconButton>
        <IconButton className="relative z-10" label={`Delete ${name}`} onClick={() => setConfirming(true)}><TrashIcon aria-hidden /></IconButton>
      </div>
      {confirming ? (
        <Modal
          onClose={() => setConfirming(false)}
          title={`Delete “${name}”?`}
          description="Its widgets and share links go with it. This cannot be undone."
          footer={
            <>
              <Button variant="outline" onClick={() => setConfirming(false)}>Keep it</Button>
              <Button variant="destructive" disabled={pending} onClick={() => run(() => deleteDashboardAction(id), () => setConfirming(false))}>
                {pending ? "Deleting…" : "Delete dashboard"}
              </Button>
            </>
          }
        />
      ) : null}
    </li>
  );
}
