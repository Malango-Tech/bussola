import Link from "next/link";
import { PageHeader, Section } from "@/components/layout/page";
import { BillingSection } from "@/components/settings/billing-section";
import { Appearance, DeleteAccount, PasswordForm } from "@/components/settings/general-section";
import { McpSection } from "@/components/settings/mcp-section";
import { MembersSection } from "@/components/settings/members-section";
import { pill } from "@/components/ui/button";
import { requirePageTenant } from "@/lib/auth/tenant";
import { billingConfigured } from "@/lib/billing/stripe";
import { encryptionConfigured } from "@/lib/crypto/vault";
import { isCloud } from "@/lib/edition";

const NOTICE: Record<string, string> = {
  success: "Payment received. Your plan updates within a minute.",
  cancelled: "Checkout cancelled.",
};

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  await requirePageTenant();
  // Stripe returns to /settings?checkout=…
  const { tab, checkout } = await searchParams;
  const tabs = { general: "General", members: "Members", mcp: "MCP", ...(billingConfigured() ? { billing: "Billing" } : {}) };
  const wanted = checkout ? "billing" : String(tab);
  const current = Object.hasOwn(tabs, wanted) ? wanted : "general";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title="Settings" />
      <nav aria-label="Settings" className="-mx-1 flex gap-1 overflow-x-auto p-1">
        {Object.entries(tabs).map(([key, label]) => (
          <Link key={key} href={`/settings?tab=${key}`} aria-current={key === current ? "page" : undefined} className={pill({ variant: "ghost", size: "sm", className: "text-sm aria-[current]:bg-muted aria-[current]:text-foreground" })}>
            {label}
          </Link>
        ))}
      </nav>
      {typeof checkout === "string" && NOTICE[checkout] ? <p role="status" className="panel p-4">{NOTICE[checkout]}</p> : null}

      {current === "members" ? <MembersSection /> : current === "mcp" ? <McpSection /> : current === "billing" ? <BillingSection /> : (
        <div className="space-y-10">
          <Appearance />
          <PasswordForm />
          {isCloud ? <DeleteAccount /> : (
            <Section title="Encryption">
              <p className="panel p-4 text-sm text-muted-foreground">
                {encryptionConfigured()
                  ? "Back up BUSSOLA_ENCRYPTION_KEY. Without it, stored credentials cannot be read."
                  : "Back up the data directory. Without the key in it, stored credentials cannot be read."}
              </p>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
