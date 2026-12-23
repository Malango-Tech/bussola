import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createId } from "@/lib/id";
import { startTestDb, type TestDb } from "@/test/db";

vi.mock("@/lib/edition", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/edition")>()),
  isCloud: true,
  isSelfHosted: false,
}));

let t: TestDb;

beforeAll(async () => {
  t = await startTestDb("share-plan");
}, 60_000);

afterAll(() => t?.close());

it("follows the plan: Solo shares with our branding, a lapsed plan pauses the link", async () => {
  const { forTenant } = await import("@/lib/db/tenant");
  const { mintToken } = await import("./tokens");
  const { resolveShare } = await import("./resolve");

  const organizationId = await t.organization();
  const { userId } = await t.person(organizationId, "owner");
  const repos = forTenant({ organizationId, userId });
  const { id: dashboardId } = await repos.dashboards.create("Ops");
  const { token, hash, prefix } = mintToken("shr");
  await repos.shares.create({ dashboardId, tokenHash: hash, tokenPrefix: prefix, label: null, whiteLabel: true, expiresAt: null });

  const { subscriptions } = t.schema;
  await t.db.insert(subscriptions).values({ id: createId("sub"), organizationId, stripeCustomerId: "cus_1", plan: "team", status: "active" });
  const set = (values: Partial<typeof subscriptions.$inferInsert>) =>
    t.db.update(subscriptions).set(values).where(eq(subscriptions.organizationId, organizationId));

  expect(await resolveShare(token)).toMatchObject({ dashboardId, whiteLabel: true });
  await set({ plan: "solo" });
  expect(await resolveShare(token)).toMatchObject({ dashboardId, whiteLabel: false });
  await set({ status: "canceled" });
  expect(await resolveShare(token)).toBeNull();
  await set({ status: "active" });
  expect(await resolveShare(token)).not.toBeNull();
});
