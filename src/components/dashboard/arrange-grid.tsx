"use client";

import { GridLayout, useContainerWidth, type Layout } from "react-grid-layout";
import { GAP, ROW, WidgetGrid, type GridProps } from "@/components/dashboard/widget-grid";
import { COLUMNS } from "@/lib/widgets/layout";
import { getWidgetDefinition } from "@/lib/widgets/registry";
import "react-grid-layout/css/styles.css";

/**
 * The canvas while editing. Narrow screens keep the stacked view and never
 * write back, so arranging on a phone cannot scramble the desktop layout.
 */
export function ArrangeGrid({ widgets, onArrange, children }: GridProps & { onArrange: (layout: Layout) => void }) {
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });
  return (
    <div ref={containerRef} className="min-h-96">
      {!mounted || width < 900 ? <WidgetGrid widgets={widgets}>{children}</WidgetGrid> : (
        <GridLayout
          width={width}
          layout={widgets.map(({ widgetType, layout }) => {
            const { minW = 2, minH = 2 } = getWidgetDefinition(widgetType) ?? {};
            return { ...layout, minW, minH };
          })}
          gridConfig={{ cols: COLUMNS, rowHeight: ROW, margin: [GAP, GAP], containerPadding: [0, 0] }}
          dragConfig={{ enabled: true, handle: ".drag-handle", cancel: "a, button" }}
          resizeConfig={{ enabled: true }}
          onDragStop={onArrange}
          onResizeStop={onArrange}
        >
          {widgets.map((widget) => <div key={widget.id}>{children(widget)}</div>)}
        </GridLayout>
      )}
    </div>
  );
}
