import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createId } from "@/lib/id";
import { startTestDb, type TestDb } from "@/test/db";

const del = vi.fn<(customer: string) => Promise<object>>();
vi.mock("@/lib/billing/stripe", () => ({ getStripe: () => ({ customers: { del } }) }));

let t: TestDb;

beforeAll(async () => {
  vi.stubEnv("BETTER_AUTH_URL", "https://app.example.test");
  vi.stubEnv("BUSSOLA_EMAIL_FROM", "bussola@example.test");
  vi.stubEnv("BUSSOLA_RESEND_API_KEY", "re_test");
  t = await startTestDb("account");
}, 60_000);

afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await t?.close();
});

describe("a forgotten password", () => {
  it("is reset once through the emailed link, and ends every session", async () => {
    const sent = vi.fn<(url: string, init: { body: string }) => Promise<Response>>(async () => Response.json({}));
    vi.stubGlobal("fetch", sent);
    const { getAuth } = await import(".");
    const { api } = await getAuth();
    const email = "jane@example.test";
    await api.signUpEmail({ body: { name: "Jane", email, password: "old-password" } });

    await api.requestPasswordReset({ body: { email: "nobody@example.test" } });
    expect(sent).not.toHaveBeenCalled();

    // A forged Host must not end up in the link.
    await api.requestPasswordReset({ body: { email }, headers: new Headers({ host: "evil.test" }) });
    const { to, text } = JSON.parse(sent.mock.calls[0]![1].body);
    expect(to).toEqual([email]);
    const token = /https:\/\/app\.example\.test\/reset\?token=(\S+)/.exec(text)![1]!;

    await api.resetPassword({ body: { newPassword: "new-password", token } });
    expect(await t.db.select().from(t.schema.session)).toHaveLength(0);
    await expect(api.resetPassword({ body: { newPassword: "third-password", token } })).rejects.toThrow();
    await expect(api.signInEmail({ body: { email, password: "old-password" } })).rejects.toThrow();
    expect((await api.signInEmail({ body: { email, password: "new-password" } })).user.email).toBe(email);
  });
});

describe("closing an account", () => {
  const organizations = async (id: string) => t.db.select().from(t.schema.organization).where(eq(t.schema.organization.id, id));
  const close = async (userId: string) => (await import("./leave")).closeOrganizations(userId);
  const bill = (organizationId: string, stripeCustomerId: string) =>
    t.db.insert(t.schema.subscriptions).values({ id: createId("sub"), organizationId, stripeCustomerId, plan: "solo", status: "active" });

  beforeEach(() => del.mockReset().mockResolvedValue({}));

  it("cancels the plan and takes the organization's data along", async () => {
    const org = await t.organization("Alone");
    const { userId } = await t.person(org, "owner");
    await bill(org, "cus_alone");
    await t.db.insert(t.schema.dashboards).values({ id: "dash_gone", organizationId: org, name: "Ops" });

    await close(userId);
    expect(del).toHaveBeenCalledExactlyOnceWith("cus_alone");
    expect(await organizations(org)).toHaveLength(0);
    expect(await t.db.select().from(t.schema.dashboards).where(eq(t.schema.dashboards.id, "dash_gone"))).toHaveLength(0);
  });

  it("deletes nothing when Stripe cannot cancel, unless the customer is already gone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const org = await t.organization("Stuck");
    const { userId } = await t.person(org, "owner");
    await bill(org, "cus_stuck");

    del.mockRejectedValueOnce(new Error("Stripe is down"));
    await expect(close(userId)).rejects.toThrow(/nothing was deleted/);
    expect(await organizations(org)).toHaveLength(1);

    del.mockRejectedValueOnce(Object.assign(new Error("No such customer"), { code: "resource_missing" }));
    await close(userId);
    expect(await organizations(org)).toHaveLength(0);
  });

  it("holds the last owner back while others remain, and lets everyone else go", async () => {
    const org = await t.organization("Shared");
    const owner = await t.person(org, "owner");
    const member = await t.person(org, "member");

    await expect(close(owner.userId)).rejects.toThrow("Remove the other members of Shared first.");
    await close(member.userId);
    await t.person(org, "owner", "second");
    await close(owner.userId);
    expect(await organizations(org)).toHaveLength(1);
    expect(del).not.toHaveBeenCalled();
  });
});
