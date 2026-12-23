"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ProhibitIcon } from "@phosphor-icons/react";
import { api, plural } from "@/components/api-client";
import { useApi } from "@/components/use-api";
import { Loading } from "@/components/brand/mark";
import { useCan } from "@/components/providers/role-provider";
import { Badge, Button, IconButton } from "@/components/ui/button";
import { CopyField, Field, Input, Select, Switch } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { fullDate } from "@/lib/format/date";

type Share = {
  id: string;
  tokenPrefix: string;
  label: string | null;
  whiteLabel: boolean;
  expiresAt: string | null;
  revokedAt: string | null;
  viewCount: number;
};
type Listing = { shares: Share[]; canWhiteLabel: boolean; planName: string };

/**
 * Read-only links to one dashboard.
 *
 * Only a token's hash is stored, so the link is visible once, right after it is
 * made. Everyone may see which links are live; making and revoking them is an
 * admin's call, and the server refuses a member regardless of what shows here.
 */
export function ShareDialog({ dashboardId, dashboardName, canShare, onClose }: {
  dashboardId: string;
  dashboardName: string;
  /** Whether this plan includes links at all. */
  canShare: boolean;
  onClose: () => void;
}) {
  const url = `/api/dashboards/${dashboardId}/shares`;
  const canManage = useCan("manageShares");
  const [listing, reload] = useApi<Listing>(url, "Could not load the links");
  const [label, setLabel] = useState("");
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [expiry, setExpiry] = useState(0);
  const [creating, setCreating] = useState(false);
  const [freshLink, setFreshLink] = useState<string | null>(null);

  async function create() {
    setCreating(true);
    const made = await api<{ token: string; downgraded: boolean }>(url, {
      method: "POST",
      body: { label: label.trim() || undefined, whiteLabel, expiresInDays: expiry || undefined },
      fail: "Could not create the link",
    });
    setCreating(false);
    if (!made?.token) return;
    setFreshLink(`${window.location.origin}/share/${made.token}`);
    setLabel("");
    if (made.downgraded) toast("Link created with Bussola branding. White-label needs Team.");
    await reload();
  }

  async function revoke(id: string) {
    if (!(await api(`${url}?shareId=${id}`, { method: "DELETE", fail: "Could not revoke the link" }))) return;
    toast.success("Link revoked");
    await reload();
  }

  const active = listing?.shares?.filter((share) => !share.revokedAt) ?? [];

  return (
    <Modal onClose={onClose} title={`Share “${dashboardName}”`} description="Anyone with the link sees these widgets, read-only and without an account." className="max-w-lg">
      {!canShare ? (
        <p className="rounded-panel bg-muted p-4">
          Read-only links are not part of the {listing?.planName || "current"} plan. Upgrade to Team to send a live view instead of a screenshot.
        </p>
      ) : !canManage ? (
        <p className="text-muted-foreground">Only admins can create or revoke links. Ask one if this dashboard needs a change.</p>
      ) : (
        <>
          {freshLink ? <CopyField once label="New share link" value={freshLink} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="share-label" label="Label (optional)">
              <Input id="share-label" value={label} placeholder="Investor update" onChange={(e) => setLabel(e.target.value)} />
            </Field>
            <Field id="share-expiry" label="Expires">
              <Select id="share-expiry" value={expiry} onChange={(e) => setExpiry(Number(e.target.value))}>
                <option value={0}>Until I revoke it</option>
                {[7, 30, 90].map((days) => <option key={days} value={days}>After {days} days</option>)}
              </Select>
            </Field>
          </div>
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="font-medium">White-label</span>
              <span className="block text-xs text-muted-foreground">
                {listing?.canWhiteLabel ? "Hide Bussola branding on the shared page." : "Team plan and self-hosted only."}
              </span>
            </span>
            <Switch checked={whiteLabel} disabled={!listing?.canWhiteLabel} onCheckedChange={setWhiteLabel} />
          </label>
          <Button className="w-full" onClick={() => void create()} disabled={creating}>{creating ? "Creating…" : "Create link"}</Button>
        </>
      )}

      {listing === undefined ? <Loading label="Loading links" /> : active.length ? (
        <ul className="rows">
          {active.map((share) => {
            const name = share.label || `${share.tokenPrefix}…`;
            return (
              <li key={share.id} className="flex items-center gap-3 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{name}</p>
                  <p className="text-xs text-muted-foreground">
                    {plural(share.viewCount, "view")}, {share.expiresAt ? `expires ${fullDate(share.expiresAt)}` : "no expiry"}
                  </p>
                </div>
                {share.whiteLabel ? <Badge>White-label</Badge> : null}
                {canManage ? <IconButton label={`Revoke link ${name}`} onClick={() => void revoke(share.id)}><ProhibitIcon aria-hidden /></IconButton> : null}
              </li>
            );
          })}
        </ul>
      ) : <p className="text-muted-foreground">No live links for this dashboard.</p>}
    </Modal>
  );
}
