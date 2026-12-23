"use client";

import { useState } from "react";
import { ProhibitIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api } from "@/components/api-client";
import { useApi } from "@/components/use-api";
import { Loading } from "@/components/brand/mark";
import { PermissionHint, Section } from "@/components/layout/page";
import { useCan } from "@/components/providers/role-provider";
import { Badge, Button, IconButton } from "@/components/ui/button";
import { CopyField, Field, Input, Select, copyText } from "@/components/ui/form";
import { fullDate } from "@/lib/format/date";
import { relativeAge } from "@/lib/widgets/widget-format";

type Token = { id: string; name: string; tokenPrefix: string; scope: "read" | "write"; expiresAt: string | null; revokedAt: string | null; lastUsedAt: string | null };
type Listing = { tokens: Token[]; canUseMcp: boolean; planName: string };

/** The shape every MCP client understands for a remote HTTP server. */
const config = (token: string) =>
  JSON.stringify({ mcpServers: { bussola: { type: "http", url: `${window.location.origin}/api/mcp`, headers: { Authorization: `Bearer ${token}` } } } }, null, 2);

/** Tokens for the MCP server. The config comes with the token, which shows once. */
export function McpSection() {
  const [data, reload] = useApi<Listing>("/api/tokens", null);
  const [name, setName] = useState("");
  const [scope, setScope] = useState("read");
  const [creating, setCreating] = useState(false);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  // Members may be asked to use a token; minting one for everybody is an admin's.
  const canManage = useCan("manageTokens");

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setCreating(true);
    const made = await api<{ token: string }>("/api/tokens", { method: "POST", body: { name: name.trim(), scope }, fail: "Could not create the token" });
    setCreating(false);
    if (!made?.token) return;
    setFreshToken(made.token);
    setName("");
    await reload();
  }

  async function revoke(id: string) {
    if (!(await api(`/api/tokens?id=${id}`, { method: "DELETE", fail: "Could not revoke the token" }))) return;
    toast.success("Token revoked");
    await reload();
  }

  if (data === undefined) return <Loading label="Loading tokens" />;
  if (!data?.tokens) return <p role="alert">Could not load tokens. Reload the page to try again.</p>;
  const active = data.tokens.filter((token) => !token.revokedAt);

  return (
    <div className="space-y-10">
      <Section title="MCP server" description="Point an assistant at Bussola and it can read every source and arrange your dashboards.">
        <p className="panel p-4 text-sm text-muted-foreground">
          It can read your synced data and create dashboards and widgets. It cannot see a credential or write to any connected product: no tool for either exists.
        </p>
        {data.canUseMcp ? null : <p className="text-sm">The MCP server is not part of the {data.planName} plan. Solo, Team and self-hosted include it.</p>}
        {freshToken ? (
          <div className="space-y-2">
            <CopyField once label="New token" value={freshToken} />
            <pre className="panel overflow-x-auto p-4 font-mono text-xs">{config(freshToken)}</pre>
            <Button size="sm" variant="outline" onClick={() => void copyText(config(freshToken))}>Copy client config</Button>
          </div>
        ) : null}
        {!data.canUseMcp ? null : !canManage ? <PermissionHint permission="manageTokens">create or revoke MCP tokens</PermissionHint> : (
          <form onSubmit={create} className="flex flex-wrap items-end gap-3">
            <Field id="token-name" label="Name" className="min-w-44 flex-1">
              <Input id="token-name" required value={name} placeholder="Claude Desktop" onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field id="token-scope" label="Access" className="w-44">
              <Select id="token-scope" value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="read">Read only</option>
                <option value="write">Read and write</option>
              </Select>
            </Field>
            <Button type="submit" disabled={creating || !name.trim()}>{creating ? "Creating…" : "Create token"}</Button>
          </form>
        )}
      </Section>

      <Section title="Active tokens">
        {active.length ? (
          <ul className="rows text-sm">
            {active.map((token) => (
              <li key={token.id} className="flex items-center gap-3 py-2.5 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{token.name}</p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span className="font-mono">{token.tokenPrefix}…</span>
                    <span>{token.lastUsedAt ? `Used ${relativeAge(token.lastUsedAt)}` : "Never used"}</span>
                    {token.expiresAt ? <span>Expires {fullDate(token.expiresAt)}</span> : null}
                  </p>
                </div>
                <Badge tone={token.scope === "write" ? "warn" : "neutral"}>{token.scope === "write" ? "Read and write" : "Read only"}</Badge>
                {canManage ? <IconButton label={`Revoke ${token.name}`} onClick={() => void revoke(token.id)}><ProhibitIcon aria-hidden /></IconButton> : null}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No tokens yet.</p>}
      </Section>
    </div>
  );
}
