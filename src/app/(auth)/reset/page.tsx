import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { passwordResetAvailable } from "@/lib/auth";
import { ResetForm } from "./reset-form";

export const dynamic = "force-dynamic";

export default async function ResetPage({ searchParams }: PageProps<"/reset">) {
  if (!passwordResetAvailable()) redirect("/login");
  const { token } = await searchParams;
  return (
    <AuthShell title={token ? "Choose a new password" : "Reset your password"}>
      <ResetForm token={typeof token === "string" ? token : null} />
    </AuthShell>
  );
}
