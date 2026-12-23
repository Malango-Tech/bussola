import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { safeNext } from "@/lib/auth/safe-next";
import { getSession, hasAccount } from "@/lib/auth/tenant";
import { isCloud, isSelfHosted } from "@/lib/edition";
import { AuthForm } from "../auth-form";

export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  // Kept through every redirect, so an invitation survives making an account.
  const next = safeNext((await searchParams).next);
  if (await getSession()) redirect(next ?? "/dashboards");
  // A self-hosted install takes one account; after that the way in is /login.
  if (isSelfHosted && (await hasAccount())) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");

  return (
    <AuthShell
      title={isCloud ? "Create your workspace" : "Set up this Bussola"}
      description={isCloud ? undefined : "The first account owns this installation. Nobody else can sign up after it."}
    >
      <AuthForm mode="signup" submitLabel="Create account" other={isCloud} next={next} />
    </AuthShell>
  );
}
