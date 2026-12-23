"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

/** Better Auth does the accepting, including the check that the email matches. */
export function AcceptInvitation({ invitationId, organizationName }: { invitationId: string; organizationName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function answer(accept: boolean) {
    setBusy(true);
    const { organization } = authClient;
    const { error } = await (accept ? organization.acceptInvitation({ invitationId }) : organization.rejectInvitation({ invitationId }));
    if (error) {
      setBusy(false);
      toast.error(error.message || "Could not answer this invitation");
      return;
    }
    // Accepting switched the active organization, which the shell resolves on
    // the server: without the refresh this would land on the old one.
    router.refresh();
    router.push("/dashboards");
  }

  return (
    <div className="space-y-2">
      <Button className="w-full" disabled={busy} onClick={() => void answer(true)}>Join {organizationName}</Button>
      <Button variant="ghost" className="w-full" disabled={busy} onClick={() => void answer(false)}>Decline</Button>
    </div>
  );
}
