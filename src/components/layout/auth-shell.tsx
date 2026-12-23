import type { ReactNode } from "react";
import { Mark } from "@/components/brand/mark";

/** The frame for every screen outside the app: sign-in, invitations, dead links, errors. */
export function AuthShell({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <main className="planes flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-6 sm:p-8">
        <div className="space-y-2">
          <Mark className="mb-5 size-10" />
          <h1 className="text-2xl leading-tight font-medium tracking-tight">{title}</h1>
          {description ? <p className="text-muted-foreground">{description}</p> : null}
        </div>
        {children}
      </div>
    </main>
  );
}
