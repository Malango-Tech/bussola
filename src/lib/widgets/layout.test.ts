import { expect, it } from "vitest";
import { compact } from "./layout";

const at = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h });

it("closes the hole a removed widget left, and keeps neighbours in place", () => {
  const result = compact([at("low", 0, 6, 6, 2), at("side", 6, 0, 6, 3), at("wide", 0, 9, 12, 2)]);
  expect(result.map((w) => [w.id, w.x, w.y])).toEqual([["side", 6, 0], ["low", 0, 0], ["wide", 0, 3]]);
});

it("separates widgets saved on top of each other", () => {
  const [a, b] = compact([at("a", 0, 0, 4, 3), at("b", 2, 0, 4, 3)]);
  expect([a!.y, b!.y]).toEqual([0, 3]);
});
