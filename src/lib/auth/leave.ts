import { APIError } from "better-auth/api";
import { eq, inArray } from "drizzle-orm";
import { getStripe } from "@/lib/billing/stripe";
import { getDb, schema } from "@/lib/db";
import { logger } from "@/lib/log";
import { toMemberRole } from "./roles";

const log = logger("auth");

/**
 * Runs before an account is deleted.
 *
 * An organization nobody else belongs to goes with it, and everything in it
 * cascades: dashboards, history, encrypted credentials. One with other people
 * in it stays, so its last owner cannot walk out and leave it unmanageable.
 *
 * Stripe comes before the database. If the plan cannot be cancelled nothing is
 * deleted, because an account that is gone could never stop paying.
 */
export async function closeOrganizations(userId: string): Promise<void> {
  const db = await getDb();
  const { member, organization, subscriptions } = schema;

  const mine = db.select({ id: member.organizationId }).from(member).where(eq(member.userId, userId));
  const people = await db
    .select({ org: member.organizationId, name: organization.name, userId: member.userId, role: member.role })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .where(inArray(member.organizationId, mine));

  const empty: string[] = [];
  for (const { org, name, role } of people.filter((p) => p.userId === userId)) {
    const others = people.filter((p) => p.org === org && p.userId !== userId);
    if (others.length === 0) empty.push(org);
    else if (toMemberRole(role) === "owner" && !others.some((p) => toMemberRole(p.role) === "owner")) {
      throw new APIError("CONFLICT", { message: `Remove the other members of ${name} first.` });
    }
  }
  if (empty.length === 0) return;

  const billed = await db
    .select({ customer: subscriptions.stripeCustomerId })
    .from(subscriptions)
    .where(inArray(subscriptions.organizationId, empty));
  for (const { customer } of billed) {
    try {
      // Also cancels every subscription the customer has. Stripe keeps the invoices.
      await getStripe().customers.del(customer);
    } catch (error) {
      if ((error as { code?: string }).code === "resource_missing") continue;
      log.error("could not delete the Stripe customer", { customer }, error);
      throw new APIError("BAD_GATEWAY", { message: "Could not cancel your plan, so nothing was deleted. Try again later." });
    }
  }

  await db.delete(organization).where(inArray(organization.id, empty));
}
