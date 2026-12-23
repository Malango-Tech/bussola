import { expect, it } from "vitest";
import { compact, firstGap } from "./layout";

const at = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h });

it("closes the hole a removed widget left, and keeps neighbours in place", () => {
  const result = compact([at("low", 0, 6, 6, 2), at("side", 6, 0, 6, 3), at("wide", 0, 9, 12, 2)]);
  expect(result.map((w) => [w.id, w.x, w.y])).toEqual([["side", 6, 0], ["low", 0, 0], ["wide", 0, 3]]);
});

it("separates widgets saved on top of each other", () => {
  const [a, b] = compact([at("a", 0, 0, 4, 3), at("b", 2, 0, 4, 3)]);
  expect([a!.y, b!.y]).toEqual([0, 3]);
});

it("finds the first gap that is large enough", () => {
  const items = [at("a", 0, 0, 6, 2), at("b", 6, 0, 6, 4), at("c", 0, 4, 12, 1)];
  expect(firstGap([], 4, 3)).toEqual({ x: 0, y: 0 });
  expect(firstGap(items, 6, 2)).toEqual({ x: 0, y: 2 });
  expect(firstGap(items, 6, 3)).toEqual({ x: 0, y: 5 });
  // A stored width past the edge still gets a place.
  expect(firstGap(items, 14, 1)).toEqual({ x: 0, y: 5 });
});
