"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { signIn, signUp } from "@/lib/auth/client";

/** Signing in and signing up. `next` is already validated as a path on this site. */
export function AuthForm({ mode, submitLabel, other, next, canReset }: {
  mode: "login" | "signup";
  submitLabel: string;
  /** Whether the other screen is open to this visitor at all. */
  other: boolean;
  next: string | null;
  /** Whether a reset link can be emailed. */
  canReset?: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [checkInbox, setCheckInbox] = useState(false);
  const signup = mode === "signup";
  const field = (name: keyof typeof values) => ({
    id: name,
    required: true,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((prev) => ({ ...prev, [name]: e.target.value })),
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const { email, password } = values;
    const target = next ?? "/dashboards";
    const { data, error: refused } = signup
      ? await signUp.email({ name: values.name.trim(), email, password, callbackURL: target })
      : await signIn.email({ email, password });
    setPending(false);

    // Trying to sign in sends the confirmation link again.
    if (refused?.code === "EMAIL_NOT_VERIFIED") return setCheckInbox(true);
    if (refused) return setError(refused.message || "That did not work. Check your details and try again.");
    // An account without a session means the address has to be confirmed first.
    if (signup && !data?.token) return setCheckInbox(true);
    router.push(target);
    router.refresh();
  }

  if (checkInbox) {
    return <p role="status">We sent a confirmation link to <strong className="font-medium">{values.email}</strong>. Open it to continue.</p>;
  }

  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <form onSubmit={submit} className="space-y-4">
      {signup ? <Field id="name" label="Name"><Input autoComplete="name" {...field("name")} /></Field> : null}
      <Field id="email" label="Email"><Input type="email" autoComplete="email" {...field("email")} /></Field>
      <Field id="password" label="Password" hint={signup ? "At least 8 characters." : undefined}>
        <Input type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} {...field("password")} />
      </Field>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "One moment…" : submitLabel}</Button>
      {canReset ? <p className="text-center text-sm"><Link href="/reset" className="underline underline-offset-4">Forgot password?</Link></p> : null}
      {other ? (
        <p className="text-center text-sm text-muted-foreground">
          {signup ? "Already have an account?" : "No account yet?"}{" "}
          <Link href={(signup ? "/login" : "/signup") + query} className="text-foreground underline underline-offset-4">{signup ? "Sign in" : "Create one"}</Link>
        </p>
      ) : null}
    </form>
  );
}
