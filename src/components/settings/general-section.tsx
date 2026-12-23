"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Section } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { authClient } from "@/lib/auth/client";

const THEMES = ["system", "light", "dark"] as const;

export function Appearance() {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  return (
    <Section title="Appearance">
      <div role="group" aria-label="Theme" className="flex gap-1">
        {THEMES.map((option) => {
          const on = mounted && theme === option;
          return <Button key={option} size="sm" variant={on ? "default" : "outline"} aria-pressed={on} className="capitalize" onClick={() => setTheme(option)}>{option}</Button>;
        })}
      </div>
    </Section>
  );
}

export function PasswordForm() {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    // This device stays signed in; every other one is signed out.
    const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setSaving(false);
    if (error) return void toast.error(error.message || "Could not change the password");
    setCurrent("");
    setNew("");
    toast.success("Password changed. Other devices are signed out.");
  }

  return (
    <Section title="Password">
      <form onSubmit={submit} className="max-w-sm space-y-4">
        <Field id="current-password" label="Current password">
          <Input id="current-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field id="new-password" label="New password" hint="At least 8 characters.">
          <Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(e) => setNew(e.target.value)} />
        </Field>
        <Button type="submit" disabled={saving}>{saving ? "Changing…" : "Change password"}</Button>
      </form>
    </Section>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setDeleting(true);
    const { error } = await authClient.deleteUser({ password });
    if (!error) {
      router.push("/login");
      return router.refresh();
    }
    setDeleting(false);
    toast.error(error.message || "Could not delete the account");
  }

  return (
    <Section title="Delete account">
      <Button variant="destructive" onClick={() => setOpen(true)}>Delete account</Button>
      {open ? (
        <Modal
          onClose={() => setOpen(false)}
          title="Delete your account?"
          description="Your dashboards, connections and history are deleted and your plan ends now. This cannot be undone."
        >
          <form onSubmit={submit} className="space-y-4">
            <Field id="delete-password" label="Password">
              <Input id="delete-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Button type="submit" variant="destructive" className="w-full" disabled={deleting}>{deleting ? "Deleting…" : "Delete account"}</Button>
          </form>
        </Modal>
      ) : null}
    </Section>
  );
}
