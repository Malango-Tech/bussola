"use client";

import { useEffect } from "react";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";

/** The raw message can carry internals, so only the digest shows; it finds the error in the logs. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error("[bussola] page error:", error), [error]);
  return (
    <AuthShell title="Something broke on this page" description="The rest of Bussola still works. If this keeps happening, look for the reference in the logs.">
      {error.digest ? <p className="font-mono text-xs text-muted-foreground">{error.digest}</p> : null}
      <Button className="w-full" onClick={reset}>Try again</Button>
    </AuthShell>
  );
}
