import { env } from "@/lib/env";
import { setErrorReporter } from "@/lib/log";

const QUIET_MS = 10 * 60_000;

/**
 * Post every logged error to a Slack or Discord channel, if one is configured.
 *
 * Only what failed is sent, never the error's own message: a database error
 * quotes its parameters, and those are customers' data. The log has the rest.
 * The same failure is posted once per ten minutes, so an outage is one line.
 */
export function reportErrors(): void {
  const url = env().BUSSOLA_ERROR_WEBHOOK;
  if (!url) return;
  const field = new URL(url).hostname.startsWith("discord") ? "content" : "text";
  const posted = new Map<string, number>();

  setErrorReporter(({ scope, message, fields, error }) => {
    const where = typeof fields.route === "string" ? ` in ${fields.route}` : "";
    const line = `[${scope}] ${message}${where}${error instanceof Error ? ` (${error.name})` : ""}`;
    const now = Date.now();
    if (now - (posted.get(line) ?? 0) < QUIET_MS) return;
    posted.set(line, now);
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: line }),
      signal: AbortSignal.timeout(10_000),
      // Nothing to do about a failed report that would not be a report itself.
    }).catch(() => {});
  });
}
