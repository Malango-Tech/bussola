import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { passwordResetAvailable } from "@/lib/auth";
import { safeNext } from "@/lib/auth/safe-next";
import { getSession, hasAccount } from "@/lib/auth/tenant";
import { isCloud } from "@/lib/edition";
import { AuthForm } from "../auth-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safeNext((await searchParams).next);
  if (!(await hasAccount())) redirect("/signup");
  if (await getSession()) redirect(next ?? "/dashboards");

  return (
    <AuthShell title="Sign in to Bussola">
      <AuthForm mode="login" submitLabel="Sign in" other={isCloud} next={next} canReset={passwordResetAvailable()} />
    </AuthShell>
  );
}
