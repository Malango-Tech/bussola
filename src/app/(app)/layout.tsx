import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getSession, hasAccount, requirePageTenant } from "@/lib/auth/tenant";
import { entitlementsFor } from "@/lib/billing/entitlements";
import { billingConfigured } from "@/lib/billing/stripe";

// Every page here is per tenant and reads the database; none may be prerendered.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  if (!(await hasAccount())) redirect("/signup");
  const session = await getSession();
  if (!session) redirect("/login");

  const repos = await requirePageTenant();
  const [unacknowledged, entitlements] = await Promise.all([
    repos.alertEvents.unacknowledgedCount(),
    billingConfigured() ? entitlementsFor(session.organizationId) : null,
  ]);

  return (
    <AppShell
      role={session.role}
      user={{ name: session.user.name, email: session.user.email }}
      planName={entitlements?.planName ?? null}
      unacknowledged={unacknowledged}
    >
      {children}
    </AppShell>
  );
}
