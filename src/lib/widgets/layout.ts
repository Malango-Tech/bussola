/** The canvas is this many columns wide. */
export const COLUMNS = 12;

type Placed = { x: number; y: number; w: number; h: number };

/**
 * Lets every widget rise until it meets another, the way the drag grid does.
 * Removing a widget saves no new layout, so a stored one can have holes.
 */
export function compact<T extends Placed>(items: T[]): T[] {
  const placed: T[] = [];
  for (const item of items.toSorted((a, b) => a.y - b.y || a.x - b.x)) {
    const above = placed.filter((other) => other.x < item.x + item.w && item.x < other.x + other.w);
    placed.push({ ...item, y: Math.max(0, ...above.map((other) => other.y + other.h)) });
  }
  return placed;
}

/** The first gap, reading left to right and down, that takes a widget this size. */
export function firstGap(items: Placed[], w: number, h: number): { x: number; y: number } {
  for (let y = 0; ; y++) {
    for (let x = 0; x === 0 || x + w <= COLUMNS; x++) {
      if (!items.some((o) => o.x < x + w && x < o.x + o.w && o.y < y + h && y < o.y + o.h)) return { x, y };
    }
  }
}

/** `compact` for widgets that carry their place in `layout`. */
export function settle<T extends { layout: Placed }>(widgets: T[]): T[] {
  return compact(widgets.map((widget) => ({ ...widget.layout, widget }))).map(({ widget, y }) => ({ ...widget, layout: { ...widget.layout, y } }));
}
