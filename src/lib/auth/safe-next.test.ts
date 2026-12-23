import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it.each(["/dashboards", "/invite/abc?x=1#top"])("follows %s", (path) => {
    expect(safeNext(path)).toBe(path);
  });

  it.each([
    "https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "javascript:alert(1)", "dashboards", "", undefined, null, ["/a", "/b"],
  ])("refuses %j", (value) => {
    expect(safeNext(value)).toBeNull();
  });
});
