"use client";

import type { CSSProperties, ReactNode } from "react";
import { compact } from "@/lib/widgets/layout";
import type { CanvasWidgetDto } from "@/lib/widgets/serialize";

export const ROW = 72;
export const GAP = 14;

export type GridProps = { widgets: CanvasWidgetDto[]; children: (widget: CanvasWidgetDto) => ReactNode };

/**
 * The canvas at rest, for the app and for share pages: plain CSS, so it needs
 * no measuring and no drag library. Below 900px the widgets stack in reading
 * order. ArrangeGrid places them identically once editing starts.
 */
export function WidgetGrid({ widgets, children }: GridProps) {
  return (
    <div className="@container min-h-96">
      <div className="grid auto-rows-auto grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))] gap-3.5 @min-[900px]:auto-rows-[72px] @min-[900px]:grid-cols-12">
        {compact(widgets.map((widget) => ({ ...widget.layout, widget }))).map(({ x, y, w, h, widget }) => {
          const style = { "--h": `${h * ROW + (h - 1) * GAP}px`, "--at": `${y + 1} / ${x + 1} / span ${h} / span ${w}` } as CSSProperties;
          return <div key={widget.id} style={style} className="h-(--h) min-w-0 @min-[900px]:[grid-area:var(--at)]">{children(widget)}</div>;
        })}
      </div>
    </div>
  );
}
