import type { Instrumentation } from "next";

/**
 * Next runs this once per server process.
 *
 * First, in both editions, it validates the environment: a malformed or
 * missing variable should stop the server at boot with a message naming it,
 * not surface as a 500 on whichever request first happens to read it.
 *
 * Then two jobs, both self-hosted only.
 *
 * Migrations: a single-server install should just work after `npm run dev`.
 * Making someone run a migration command first — and getting "relation does
 * not exist" when they don't — is a bad first five minutes for a product whose
 * pitch is plug-and-play. Cloud keeps migrations an explicit deploy step,
 * because several instances racing to migrate is its own failure mode.
 *
 * Sync: a self-hosted install is one long-running server, so it hosts the
 * scheduler itself and needs no second process. Cloud is replicated and/or
 * serverless, where an in-process loop would run once per instance and fight
 * over the queue — there the worker runs standalone (`npm run worker`) or on a
 * cron hitting /api/internal/sync.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { logger } = await import("./lib/log");
  const log = logger("bussola");

  const { env } = await import("./lib/env");
  try {
    env();
  } catch (error) {
    log.error("refusing to start: invalid configuration", {}, error);
    throw error;
  }

  const { reportErrors } = await import("./lib/notify/errors");
  reportErrors();

  const { isSelfHosted } = await import("./lib/edition");
  if (!isSelfHosted) return;

  try {
    const { runMigrations } = await import("./lib/db");
    await runMigrations();
  } catch (error) {
    log.error(
      "migrations failed — the app will not work until this is fixed",
      {},
      error,
    );
    return;
  }

  try {
    const { reencryptLegacySecrets } = await import("./lib/crypto/rotate");
    await reencryptLegacySecrets();
  } catch (error) {
    // Legacy rows still decrypt, so a failed rotation is worth a log line,
    // not a server that refuses to start.
    log.error("re-encrypting stored secrets failed", {}, error);
  }

  if (env().BUSSOLA_DISABLE_INLINE_SYNC) return;

  const { startScheduler } = await import("./lib/sync/scheduler");
  startScheduler();
}

/** Everything a request throws, in the log's shape. The path stays out: share links carry a token in it. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logger } = await import("./lib/log");
  logger("app").error("request failed", { method: request.method, route: context.routePath }, error);
};
