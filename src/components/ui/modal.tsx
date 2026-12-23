"use client";

import type { ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { XIcon } from "@phosphor-icons/react";
import { IconButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Every dialog in the app, centred or docked to the right edge as a `sheet`. */
export function Modal({ open = true, onClose, title, description, footer, sheet, className, children }: {
  open?: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  sheet?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          className={cn(
            "fixed z-50 flex flex-col border bg-popover text-sm shadow-2xl transition duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0",
            sheet
              ? "inset-y-0 right-0 w-full max-w-xl border-y-0 border-r-0 data-ending-style:translate-x-8 data-starting-style:translate-x-8"
              : "top-1/2 left-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 rounded-2xl data-ending-style:scale-97 data-starting-style:scale-97",
            className,
          )}
        >
          <header className="flex items-start gap-3 p-5 pb-4">
            <div className="min-w-0 flex-1 space-y-1">
              <Dialog.Title className="text-lg leading-snug font-medium tracking-tight">{title}</Dialog.Title>
              {description ? <Dialog.Description className="text-muted-foreground">{description}</Dialog.Description> : null}
            </div>
            <Dialog.Close render={<IconButton label="Close" className="-mt-1 -mr-1" />}><XIcon aria-hidden /></Dialog.Close>
          </header>
          {children ? <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5">{children}</div> : null}
          {footer ? <footer className="flex justify-end gap-2 border-t px-5 py-4">{footer}</footer> : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
