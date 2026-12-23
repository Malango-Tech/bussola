"use client";

import type { ReactNode } from "react";
import { GridLayout, useContainerWidth, type Layout } from "react-grid-layout";
import { getWidgetDefinition } from "@/lib/widgets/registry";
import type { CanvasWidgetDto } from "@/lib/widgets/serialize";
import "react-grid-layout/css/styles.css";

const ROW = 72;
const GAP = 14;
/** Below this the twelve columns stop working and widgets stack instead. */
const MIN_WIDTH = 900;

/**
 * The canvas, for the app and for share pages.
 *
 * There is one saved layout, the twelve-column one. Narrow screens stack it in
 * reading order and never write back, so arranging on a phone cannot scramble
 * the desktop.
 */
export function WidgetGrid({ widgets, editing = false, onArrange, children }: {
  widgets: CanvasWidgetDto[];
  editing?: boolean;
  onArrange?: (layout: Layout) => void;
  children: (widget: CanvasWidgetDto) => ReactNode;
}) {
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });

  return (
    <div ref={containerRef} className="min-h-96">
      {!mounted ? null : width < MIN_WIDTH ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))] gap-3.5">
          {[...widgets]
            .sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x)
            .map((widget) => (
              <div key={widget.id} style={{ height: widget.layout.h * ROW + (widget.layout.h - 1) * GAP }}>{children(widget)}</div>
            ))}
        </div>
      ) : (
        <GridLayout
          width={width}
          layout={widgets.map(({ widgetType, layout }) => {
            const { minW = 2, minH = 2 } = getWidgetDefinition(widgetType) ?? {};
            return { ...layout, minW, minH, static: !editing };
          })}
          gridConfig={{ cols: 12, rowHeight: ROW, margin: [GAP, GAP], containerPadding: [0, 0] }}
          dragConfig={{ enabled: editing, handle: ".drag-handle", cancel: "a, button" }}
          resizeConfig={{ enabled: editing }}
          onDragStop={onArrange}
          onResizeStop={onArrange}
        >
          {widgets.map((widget) => <div key={widget.id}>{children(widget)}</div>)}
        </GridLayout>
      )}
    </div>
  );
}
