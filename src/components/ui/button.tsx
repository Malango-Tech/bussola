import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const VARIANT = {
  default: "bg-primary text-primary-foreground hover:opacity-85",
  outline: "border bg-card hover:bg-muted aria-expanded:bg-muted aria-pressed:border-foreground",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted",
  destructive: "bg-destructive/12 text-destructive hover:bg-destructive/20",
};
const SIZE = {
  default: "h-9 gap-2 px-4 text-sm",
  sm: "h-8 gap-1.5 px-3 text-xs",
  icon: "size-8",
};

type Look = { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE; className?: string };

/** The pill. A function so links can wear it: `<Link className={pill()}>`. */
export function pill({ variant = "default", size = "default", className }: Look = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap transition-[opacity,background-color,border-color] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
    VARIANT[variant],
    SIZE[size],
    className,
  );
}

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & Look) {
  return <button type="button" className={pill({ variant, size, className })} {...props} />;
}

/** An icon-only control. Its label is both the accessible name and the hover hint. */
export function IconButton({ label, ...props }: Omit<ComponentProps<typeof Button>, "size"> & { label: string }) {
  return <Button variant="ghost" size="icon" aria-label={label} title={label} {...props} />;
}

const TONE = {
  neutral: "bg-muted text-muted-foreground",
  ok: "bg-success/12 text-success",
  warn: "bg-warning/14 text-warning",
  error: "bg-destructive/12 text-destructive",
};
export type Tone = keyof typeof TONE;

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn("inline-flex h-5 w-fit shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium whitespace-nowrap", TONE[tone], className)}
      {...props}
    />
  );
}
