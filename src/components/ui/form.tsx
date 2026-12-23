"use client";

import type { ComponentProps, ReactNode } from "react";
import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A labelled control with an optional hint; `id` must be the control's own id. */
export function Field({ id, label, hint, className, children }: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("control", className)} {...props} />;
}

/** Native on purpose: keyboard, screen reader and touch behaviour come free. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn("control pr-2", className)} {...props} />;
}

export function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      className={cn("inline-flex h-5 w-9 shrink-0 rounded-full border bg-muted p-0.5 transition-colors data-checked:border-primary data-checked:bg-primary data-disabled:opacity-45", className)}
      {...props}
    >
      <SwitchPrimitive.Thumb className="size-3.5 rounded-full bg-muted-foreground transition-transform data-checked:translate-x-4 data-checked:bg-primary-foreground" />
    </SwitchPrimitive.Root>
  );
}

/** Copy to the clipboard and say so; clipboard access can be refused. */
export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Copied");
  } catch {
    toast.error("Could not copy — select and copy manually");
  }
}

/** A value to take along. `once` is for secrets of which only a hash is kept. */
export function CopyField({ label, value, once }: { label: string; value: string; once?: boolean }) {
  return (
    <div className={cn("space-y-2", once && "rounded-panel bg-success/10 p-4")}>
      {once ? <p role="status" className="font-medium">Copy this now. It is not shown again.</p> : null}
      <div className="flex gap-2">
        <Input readOnly aria-label={label} value={value} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
        <Button variant="outline" onClick={() => void copyText(value)}>Copy</Button>
      </div>
    </div>
  );
}
