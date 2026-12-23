"use client";

import { useState } from "react";
import { CopyIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api } from "@/components/api-client";
import { useApi } from "@/components/use-api";
import { Loading } from "@/components/brand/mark";
import { PermissionHint, Section } from "@/components/layout/page";
import { Badge, Button, IconButton } from "@/components/ui/button";
import { CopyField, Field, Input, Select, copyText } from "@/components/ui/form";
import { authClient } from "@/lib/auth/client";
import { can, hasRole, toMemberRole } from "@/lib/auth/roles";
import { fullDate } from "@/lib/format/date";

type Member = { id: string; name: string; email: string; role: string; joinedAt: string; isYou: boolean };
type Roster = {
  members: Member[];
  invitations: Array<{ id: string; email: string; expiresAt: string }>;
  seats: { used: number; included: number | null };
  planName: string;
  yourRole: string | null;
  emailConfigured: boolean;
  emailSetupHint: string;
};

const inviteLink = (id: string) => `${window.location.origin}/invite/${id}`;

/**
 * Who is in this organization, and how someone else gets in. Better Auth owns
 * the invitation; its link is always shown, because an install without a mail
 * provider would otherwise invite people who never hear of it.
 */
export function MembersSection() {
  const [data, reload] = useApi<Roster>("/api/members", null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [inviting, setInviting] = useState(false);
  const [freshLink, setFreshLink] = useState<string | null>(null);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    setInviting(true);
    const { data: made, error } = await authClient.organization.inviteMember({ email: email.trim(), role });
    setInviting(false);
    // Includes the seat guard's "Your Solo plan includes 1 seat."
    if (error) return void toast.error(error.message || "Could not send the invitation");
    setEmail("");
    setFreshLink(made?.id ? inviteLink(made.id) : null);
    toast.success(data?.emailConfigured ? "Invitation sent" : "Invitation created. Copy the link below.");
    await reload();
  }

  async function revoke(invitationId: string) {
    const { error } = await authClient.organization.cancelInvitation({ invitationId });
    if (error) return void toast.error(error.message || "Could not revoke the invitation");
    toast.success("Invitation revoked");
    await reload();
  }

  async function remove(memberId: string) {
    if (!(await api(`/api/members?memberId=${memberId}`, { method: "DELETE", fail: "Could not remove this member" }))) return;
    toast.success("Member removed");
    await reload();
  }

  if (data === undefined) return <Loading label="Loading members" />;
  if (!data?.members || !data.seats) return <p role="alert">Could not load members. Reload the page to try again.</p>;

  const { used, included } = data.seats;
  const full = included !== null && used >= included;
  // The table the server enforces with, so the two cannot disagree.
  const yourRole = toMemberRole(data.yourRole);
  const canManage = can(yourRole, "manageMembers");
  /** Only an owner may remove another owner. */
  const canRemove = (m: Member) => canManage && !m.isYou && (toMemberRole(m.role) !== "owner" || hasRole(yourRole, "owner"));

  return (
    <div className="space-y-10">
      <Section title="Members" description={included === null ? `${used} in this organization` : `${used} of ${included} seats used on ${data.planName}`}>
        <ul className="rows text-sm">
          {data.members.map((member) => (
            <li key={member.id} className="flex min-h-14 items-center gap-3 py-2.5 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium"><span>{member.name || member.email}</span>{member.isYou ? " (you)" : ""}</p>
                <p className="truncate text-xs text-muted-foreground">{member.name ? `${member.email}, joined` : "Joined"} {fullDate(member.joinedAt)}</p>
              </div>
              <Badge className="capitalize">{member.role}</Badge>
              {canRemove(member) ? <IconButton label={`Remove ${member.email}`} onClick={() => void remove(member.id)}><TrashIcon aria-hidden /></IconButton> : null}
            </li>
          ))}
        </ul>
        {canManage ? null : <PermissionHint permission="manageMembers">invite or remove people</PermissionHint>}
      </Section>

      {canManage ? (
        <Section title="Invite someone" description={full ? `Every seat on ${data.planName} is in use. Add a seat to invite more people.` : "They join once they accept the link."}>
          <form onSubmit={invite} className="flex flex-wrap items-end gap-3">
            <Field id="invite-email" label="Email" className="min-w-52 flex-1">
              <Input id="invite-email" type="email" required value={email} placeholder="teammate@yourcompany.com" onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field id="invite-role" label="Role" className="w-36">
              <Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as "member" | "admin")}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </Select>
            </Field>
            <Button type="submit" disabled={inviting || full}>{inviting ? "Sending…" : "Invite"}</Button>
          </form>
          {data.emailConfigured ? null : (
            <p className="text-sm text-muted-foreground">No mail provider is configured, so copy the link and send it yourself. {data.emailSetupHint}</p>
          )}
          {freshLink ? <CopyField label="Invitation link" value={freshLink} /> : null}
        </Section>
      ) : null}

      {data.invitations?.length ? (
        <Section title="Pending invitations" description="Each holds a seat until it is accepted or revoked.">
          <ul className="rows text-sm">
            {data.invitations.map((invitation) => (
              <li key={invitation.id} className="flex items-center gap-1 py-2.5 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate">{invitation.email}</p>
                  <p className="text-xs text-muted-foreground">Expires {fullDate(invitation.expiresAt)}</p>
                </div>
                <IconButton label={`Copy invitation link for ${invitation.email}`} onClick={() => void copyText(inviteLink(invitation.id))}><CopyIcon aria-hidden /></IconButton>
                {canManage ? <IconButton label={`Revoke invitation for ${invitation.email}`} onClick={() => void revoke(invitation.id)}><TrashIcon aria-hidden /></IconButton> : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}
