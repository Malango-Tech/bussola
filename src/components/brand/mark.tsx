// The /ssr entry stays usable from server components (not-found, invites).
import { CompassRoseIcon } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

/** The compass rose. `seeking` swings it: the one loading state in the app. */
export function Mark({ className, seeking }: { className?: string; seeking?: boolean }) {
  return (
    <CompassRoseIcon
      weight="fill"
      aria-hidden
      className={cn("size-5 shrink-0 text-almond", seeking && "animate-seek", className)}
    />
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid h-full min-h-16 place-items-center" role="status" aria-busy="true">
      <Mark seeking className="size-7 opacity-70" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
