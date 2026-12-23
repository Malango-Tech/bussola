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
