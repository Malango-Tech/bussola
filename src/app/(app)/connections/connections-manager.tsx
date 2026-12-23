"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowClockwiseIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, plural } from "@/components/api-client";
import { SourceIcon } from "@/components/brand/source-icons";
import { ConnectionDialog } from "@/components/connections/connection-dialog";
import { PageHeader, PermissionHint, Section } from "@/components/layout/page";
import { useCan } from "@/components/providers/role-provider";
import { Badge, Button, IconButton } from "@/components/ui/button";
import { PROVIDER_CATALOG } from "@/lib/connectors/catalog";
import { connectionHealth } from "@/lib/connectors/health";
import type { Provider } from "@/lib/providers";
import { relativeAge } from "@/lib/widgets/widget-format";
import { cn } from "@/lib/utils";

export type ConnectionView = {
  id: string;
  provider: Provider;
  label: string;
  status: string;
  lastError: string | null;
  syncEnabled: boolean;
  lastSyncedAt: Date | null;
  consecutiveFailures: number;
};

const HINT_ID = "connections-hint";

export function ConnectionsManager({ connections, liveProviders, comingSoon, widgetCounts }: {
  connections: ConnectionView[];
  liveProviders: Provider[];
  comingSoon: Provider[];
  /** How many widgets read from each provider. */
  widgetCounts: Record<string, number>;
}) {
  const router = useRouter();
  const canManage = useCan("manageConnections");
  const [dialog, setDialog] = useState<{ provider: Provider; connection?: ConnectionView } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // The page is re-rendered after each request instead of patched: health, sync
  // time and error text all come from the row, which only the server knows.
  async function run(connection: ConnectionView, action: "sync" | "test") {
    setBusy(connection.id);
    const answer = await api<{ ok: boolean; result: { ok: boolean; message: string } }>(`/api/connections/${connection.id}/${action}`, { method: "POST" });
    if (answer) {
      const message = answer.result?.message || answer.error;
      if (answer.result ? answer.result.ok : answer.ok) toast.success(message || (action === "sync" ? "Refreshed" : "Credentials work"));
      else toast.error(message || (action === "sync" ? "Refresh failed" : "Test failed"));
    }
    router.refresh();
    setBusy(null);
  }

  async function remove(connection: ConnectionView) {
    const { name } = PROVIDER_CATALOG[connection.provider];
    const others = connections.filter((c) => c.provider === connection.provider).length > 1;
    const uses = widgetCounts[connection.provider] ?? 0;
    const effect = uses && !others ? ` ${plural(uses, "widget")} will fall back to demo data.` : "";
    if (!window.confirm(`Remove the ${named(connection, name)} connection?${effect}`)) return;
    setBusy(connection.id);
    if (await api(`/api/connections?id=${connection.id}`, { method: "DELETE", fail: "Could not remove the connection" })) {
      toast.success("Connection removed");
      router.refresh();
    }
    setBusy(null);
  }

  return (
    <div className="space-y-10">
      <PageHeader title="Connections" description="Tokens are encrypted before they are stored, and never sent back to a browser." />
      {canManage ? null : <PermissionHint permission="manageConnections" id={HINT_ID}>connect, replace or remove a source. You can still refresh and test the ones already here</PermissionHint>}

      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...liveProviders]
          .sort((a, b) => Number(connections.some((c) => c.provider === b)) - Number(connections.some((c) => c.provider === a)))
          .map((provider) => {
            const { name, tagline, sunsetNote } = PROVIDER_CATALOG[provider];
            const mine = connections.filter((c) => c.provider === provider);
            return (
              <li key={provider} className="panel flex flex-col gap-4 p-5">
                <div className="flex items-start gap-3">
                  <SourceIcon provider={provider} className="mt-0.5 size-6" decorative />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-medium">{name}</h2>
                    <p className="text-sm text-pretty text-muted-foreground">{tagline}</p>
                    {sunsetNote ? <p className="mt-1 text-sm text-pretty text-warning">{sunsetNote}</p> : null}
                  </div>
                </div>
                {mine.map((connection) => {
                  const health = connectionHealth(connection);
                  const label = named(connection, name);
                  const waiting = busy === connection.id;
                  return (
                    <div key={connection.id} role="group" aria-label={label} className="space-y-2 border-t pt-3 text-sm">
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate font-medium">{connection.label}</p>
                        <Badge tone={health.tone}>{health.label}</Badge>
                      </div>
                      {connection.lastError ? (
                        <p className={cn("text-xs text-muted-foreground", !connection.syncEnabled && "text-destructive")}>
                          {connection.lastError}{connection.syncEnabled ? null : " Save new credentials to resume syncing."}
                        </p>
                      ) : null}
                      <div className="flex items-center">
                        <p className="flex-1 text-xs text-muted-foreground">{connection.lastSyncedAt ? `Synced ${relativeAge(connection.lastSyncedAt)}` : "Not synced yet"}</p>
                        <Button size="sm" variant="ghost" disabled={waiting} aria-label={`Test ${label} credentials`} onClick={() => void run(connection, "test")}>Test</Button>
                        <IconButton disabled={waiting} label={`Refresh ${label}`} onClick={() => void run(connection, "sync")}><ArrowClockwiseIcon aria-hidden className={cn(waiting && "animate-spin")} /></IconButton>
                        {canManage ? (
                          <>
                            <IconButton label={`Edit ${label} connection`} onClick={() => setDialog({ provider, connection })}><PencilSimpleIcon aria-hidden /></IconButton>
                            <IconButton disabled={waiting} label={`Remove ${label} connection`} onClick={() => void remove(connection)}><TrashIcon aria-hidden /></IconButton>
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                <div className="mt-auto">
                  {mine.length === 0 ? (
                    <Button size="sm" disabled={!canManage} aria-describedby={canManage ? undefined : HINT_ID} onClick={() => setDialog({ provider })}>Connect</Button>
                  ) : canManage ? (
                    <Button size="sm" variant="outline" onClick={() => setDialog({ provider })}>Add another account</Button>
                  ) : null}
                </div>
              </li>
            );
          })}
      </ul>

      {comingSoon.length ? (
        <Section title="Coming next">
          <ul className="flex flex-wrap gap-2">
            {comingSoon.map((provider) => (
              <li key={provider} title={PROVIDER_CATALOG[provider].tagline} className="flex h-9 items-center gap-2 rounded-full border px-4 text-sm">
                <SourceIcon provider={provider} className="size-4" decorative />
                {PROVIDER_CATALOG[provider].name}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {dialog ? (
        <ConnectionDialog
          provider={dialog.provider}
          connection={dialog.connection}
          suggestedLabel={secondName(dialog.provider)}
          onClose={() => {
            setDialog(null);
            // A save whose test failed still left a connection behind.
            router.refresh();
          }}
          onSaved={() => {
            setDialog(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );

  /** "Stripe 2" for a second account, so a picker never offers two alike. */
  function secondName(provider: Provider) {
    const count = connections.filter((c) => c.provider === provider).length;
    return count ? `${PROVIDER_CATALOG[provider].name} ${count + 1}` : undefined;
  }
}

/** The product and, when it was given its own name, that too. */
function named({ label }: ConnectionView, product: string) {
  return label === product ? product : `${product} ${label.startsWith(product) ? label.slice(product.length).trim() : label}`;
}
