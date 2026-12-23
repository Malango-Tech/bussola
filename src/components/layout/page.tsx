import type { ReactNode } from "react";
import { LockSimpleIcon } from "@phosphor-icons/react/ssr";
import { Mark } from "@/components/brand/mark";
import { ROLE_FOR, type Permission } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

/* The scaffolding every screen shares: one rhythm, one type scale. */

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 space-y-1">
        <h1 className="truncate text-3xl font-medium tracking-tight">{title}</h1>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Section({ title, description, actions, className, children }: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-medium tracking-tight">{title}</h2>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel planes flex flex-col items-center px-6 py-16 text-center">
      <Mark className="mb-4 size-9" />
      <p className="text-xl font-medium tracking-tight">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-balance text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

/**
 * Why a control is missing or disabled, in the words of the 403 that
 * `withTenant` would send. `children` finishes "Only an owner or admin can …".
 */
export function PermissionHint({ permission, id, children }: { permission: Permission; id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-2 text-sm text-muted-foreground">
      <LockSimpleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>Only {ROLE_FOR[permission] === "owner" ? "an owner" : "an owner or admin"} can {children}.</span>
    </p>
  );
}
