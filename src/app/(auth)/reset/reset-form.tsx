"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { authClient } from "@/lib/auth/client";

/** Asks for a reset link, or with the token from that link, for the new password. */
export function ResetForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const { error: refused } = token
      ? await authClient.resetPassword({ newPassword: value, token })
      : await authClient.requestPasswordReset({ email: value });
    setPending(false);

    if (refused) return setError(refused.code === "INVALID_TOKEN" ? "This link has expired." : refused.message || "That did not work. Try again.");
    if (!token) return setSent(true);
    toast.success("Password changed");
    router.push("/login");
  }

  if (sent) return <p role="status">If <strong className="font-medium">{value}</strong> has an account, a link is on its way.</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      {token ? (
        <Field id="password" label="New password" hint="At least 8 characters.">
          <Input id="password" type="password" autoComplete="new-password" minLength={8} required value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
      ) : (
        <Field id="email" label="Email">
          <Input id="email" type="email" autoComplete="email" required value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
      )}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "One moment…" : token ? "Change password" : "Send link"}</Button>
      <p className="text-center text-sm">
        {/* A full load, so the form starts over without the spent token. */}
        {error && token ? <a href="/reset" className="underline underline-offset-4">Request a new link</a> : <Link href="/login" className="underline underline-offset-4">Back to sign in</Link>}
      </p>
    </form>
  );
}
