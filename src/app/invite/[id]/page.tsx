import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { pill } from "@/components/ui/button";
import { getSession } from "@/lib/auth/tenant";
import { resolveInvitation } from "@/lib/invites/resolve";
import { AcceptInvitation } from "./accept-invitation";

export const dynamic = "force-dynamic";

function Dead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AuthShell title={title} description={children}>
      <Link href="/login" className={pill({ className: "w-full" })}>Go to sign in</Link>
    </AuthShell>
  );
}

/**
 * Accepting an invitation. Open without a session, since most invitees have no
 * account yet. The id is not the credential: accepting checks that the signed-in
 * email is the invited one, so a forwarded link is worth nothing.
 */
export default async function InvitePage({ params }: PageProps<"/invite/[id]">) {
  const { id } = await params;
  const invitation = await resolveInvitation(id);
  if (!invitation) return <Dead title="This invitation could not be found">Ask for a new link.</Dead>;
  const { email } = invitation;
  if (invitation.status !== "pending") {
    return <Dead title="This invitation has already been used">It was sent to {email}.</Dead>;
  }
  if (invitation.expiresAt < new Date()) return <Dead title="This invitation has expired">It was sent to {email}. Ask for a new one.</Dead>;

  const session = await getSession();
  // Signing up is the common case; that screen links to signing in.
  if (!session) redirect(`/signup?next=${encodeURIComponent(`/invite/${id}`)}`);

  const you = session.user.email;
  if (you.toLowerCase() !== email.toLowerCase()) {
    return (
      <AuthShell title="This invitation is for someone else" description={`It was sent to ${email}. You are signed in as ${you}.`}>
        <Link href="/dashboards" className={pill({ variant: "outline", className: "w-full" })}>Back to your dashboards</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={`Join ${invitation.organizationName}`} description={`You are signed in as ${you}.`}>
      <AcceptInvitation invitationId={id} organizationName={invitation.organizationName} />
    </AuthShell>
  );
}
