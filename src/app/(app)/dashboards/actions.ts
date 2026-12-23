"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireTenant } from "@/lib/auth/tenant";
import { overLimit } from "@/lib/billing/guard";

/*
 * Mutations for the dashboard list. Server Actions, because the list is a
 * server component: revalidating re-renders it from the database, with no
 * client copy to keep in sync. The route handlers serve everything outside
 * the browser.
 */
const nameSchema = z.string().trim().min(1).max(80);
const NOT_FOUND: ActionResult = { ok: false, error: "Dashboard not found" };

export type ActionResult = { ok: true } | { ok: false; error: string };

function done(changed: unknown): ActionResult {
  if (!changed) return NOT_FOUND;
  revalidatePath("/dashboards", "layout");
  return { ok: true };
}

export async function createDashboardAction(name: string): Promise<ActionResult> {
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: "Give it a name of up to 80 characters" };

  const repos = await requireTenant();
  const denied = await overLimit(repos, "dashboards", await repos.dashboards.count());
  if (denied) {
    const body = (await denied.json()) as { error?: string };
    return { ok: false, error: body.error ?? "Plan limit reached" };
  }

  const dashboard = await repos.dashboards.create(parsed.data);
  revalidatePath("/dashboards");
  redirect(`/dashboards/${dashboard.id}?addWidget=1`);
}

export async function renameDashboardAction(id: string, name: string): Promise<ActionResult> {
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: "Give it a name of up to 80 characters" };
  return done(await (await requireTenant()).dashboards.rename(id, parsed.data));
}

export async function deleteDashboardAction(id: string): Promise<ActionResult> {
  return done(await (await requireTenant()).dashboards.remove(id));
}

export async function starDashboardAction(id: string, starred: boolean): Promise<ActionResult> {
  return done(await (await requireTenant()).dashboards.star(id, starred));
}
