import { afterEach, expect, it, vi } from "vitest";
import { logger, setErrorReporter } from "@/lib/log";
import { reportErrors } from "./errors";

const fetchMock = vi.fn<(url: string, init: { body: string }) => Promise<Response>>(async () => new Response());

afterEach(() => {
  setErrorReporter(undefined);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockClear();
});

it("posts what failed once, without the error's own message", () => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("BUSSOLA_ERROR_WEBHOOK", "https://hooks.slack.com/services/x");
  reportErrors();

  const log = logger("app");
  log.error("request failed", { route: "/api/x" }, new TypeError("params: jane@example.test"));
  log.error("request failed", { route: "/api/x" }, new TypeError("params: joe@example.test"));
  log.warn("not an error");

  expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body))).toEqual([{ text: "[app] request failed in /api/x (TypeError)" }]);
});

it("uses Discord's field for a Discord webhook, and stays off without one", () => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  reportErrors();
  logger("app").error("ignored");
  expect(fetchMock).not.toHaveBeenCalled();

  vi.stubEnv("BUSSOLA_ERROR_WEBHOOK", "https://discord.com/api/webhooks/x");
  reportErrors();
  logger("app").error("down");
  expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ content: "[app] down" });
});
