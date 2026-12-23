"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/components/api-client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { PROVIDER_CATALOG } from "@/lib/connectors/catalog";
import type { Provider } from "@/lib/providers";

/**
 * Connect a source, or replace a connection's credentials.
 *
 * A stored secret never comes back to the browser, so editing means entering a
 * new one. Saving tests it before reporting success.
 */
export function ConnectionDialog({ provider, connection, suggestedLabel, onClose, onSaved }: {
  provider: Provider;
  connection?: { id: string; label: string };
  suggestedLabel?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const entry = PROVIDER_CATALOG[provider];
  // A save whose test fails has still made the connection; keeping its id makes
  // the corrected retry an update instead of a duplicate.
  const [id, setId] = useState(connection?.id);
  const [label, setLabel] = useState(connection?.label ?? suggestedLabel ?? entry.name);
  const [credentials, setCredentials] = useState({ apiKey: "", login: "", secretKey: "", orgSlug: "" });
  const [saving, setSaving] = useState(false);
  const field = (name: keyof typeof credentials) => ({
    autoComplete: "off",
    value: credentials[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCredentials((prev) => ({ ...prev, [name]: e.target.value })),
  });
  const ready = credentials.apiKey.trim() || credentials.secretKey.trim();

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const filled = Object.entries(credentials).map(([name, value]) => [name, value.trim() || undefined]);
    const saved = await api<{ id: string; testResult: { ok: boolean; message: string } | null }>("/api/connections", {
      method: "POST",
      body: { id, provider, label: label.trim() || entry.name, credentials: Object.fromEntries(filled), test: true },
      fail: "Could not save the connection",
    });
    setSaving(false);
    if (!saved) return;
    setId(saved.id);
    if (saved.testResult && !saved.testResult.ok) return void toast.error(saved.testResult.message);
    toast.success(saved.testResult?.message ?? `${entry.name} connected`);
    onSaved();
  }

  return (
    <Modal onClose={onClose} title={connection ? `Update ${entry.name}` : `Connect ${entry.name}`} description={entry.tagline}>
      <form onSubmit={save} noValidate className="space-y-4">
        {entry.sunsetNote ? <p className="text-warning">{entry.sunsetNote}</p> : null}
        <Field id="connection-label" label="Name">
          <Input id="connection-label" value={label} placeholder={entry.name} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <Field
          id="connection-api-key"
          label={provider === "qonto" ? "API key (login:secret)" : "API token"}
          hint={
            <>
              {entry.hint}{" "}
              {entry.docsUrl ? <a href={entry.docsUrl} target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">Get one at {entry.name}<span className="sr-only"> (opens in a new tab)</span></a> : null}
            </>
          }
        >
          <Input id="connection-api-key" type="password" autoFocus placeholder={connection ? "A new token replaces the stored one" : undefined} {...field("apiKey")} />
        </Field>
        {entry.fields.includes("orgSlug") ? (
          <Field id="connection-org-slug" label={entry.orgSlugLabel || "Organization"}><Input id="connection-org-slug" {...field("orgSlug")} /></Field>
        ) : null}
        {entry.fields.includes("login") ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="connection-login" label="Or login"><Input id="connection-login" {...field("login")} /></Field>
            <Field id="connection-secret-key" label="Secret key"><Input id="connection-secret-key" type="password" {...field("secretKey")} /></Field>
          </div>
        ) : null}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || !ready}>{saving ? "Testing…" : connection ? "Save" : "Connect"}</Button>
        </div>
      </form>
    </Modal>
  );
}
