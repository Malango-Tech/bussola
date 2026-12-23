import Link from "next/link";
import { CheckCircleIcon, CircleIcon } from "@phosphor-icons/react/ssr";

const STEPS = [
  ["Connect a source", "Paste a read-only token. It is encrypted before it is stored.", "/connections"],
  ["Create a dashboard", "A canvas you arrange yourself, and as many as your plan allows.", "/dashboards"],
  ["Add a widget", "Open a dashboard and pick one from the gallery.", "/dashboards"],
] as const;

/** The first run, in order. Derived from what exists, so it can never drift from it. */
export function GettingStarted({ done }: { done: boolean[] }) {
  if (done.every(Boolean)) return null;
  return (
    <ol aria-label="Get set up" className="panel grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {STEPS.map(([title, text, href], i) => (
        <li key={title} className="flex gap-3 p-4">
          {done[i]
            ? <CheckCircleIcon weight="fill" className="mt-0.5 size-5 shrink-0 text-success" aria-label="Done" />
            : <CircleIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />}
          <div className="text-sm">
            {done[i] ? <p className="text-muted-foreground">{title}</p> : <Link href={href} className="font-medium underline-offset-4 hover:underline">{title}</Link>}
            {done[i] ? null : <p className="text-muted-foreground">{text}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
