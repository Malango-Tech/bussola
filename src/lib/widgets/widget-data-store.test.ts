import { describe, expect, it } from "vitest";
import { WIDGET_REGISTRY } from "./registry";
import { sourceOf } from "./widget-data-store";

describe("sourceOf", () => {
  it("routes each widget type to its provider", () => {
    expect(sourceOf("railway-deploys")).toBe("railway");
    expect(sourceOf("netlify-forms")).toBe("netlify");
    expect(sourceOf("supabase-traffic")).toBe("supabase");
    expect(sourceOf("qonto-balance")).toBe("qonto");
    expect(sourceOf("qonto-transactions")).toBe("qonto");
    expect(sourceOf("status-board")).toBe("status-board");
  });

  it("covers every registered widget type", () => {
    for (const def of WIDGET_REGISTRY) {
      expect(() => sourceOf(def.type)).not.toThrow();
      expect(sourceOf(def.type)).toBeTruthy();
    }
  });
});
