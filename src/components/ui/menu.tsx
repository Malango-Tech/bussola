"use client";

import type { ReactElement, ReactNode } from "react";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

export function Menu({ trigger, align = "start", children }: {
  trigger: ReactElement;
  align?: "start" | "end";
  children: ReactNode;
}) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger render={trigger} />
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner align={align} sideOffset={6} className="isolate z-50">
          <MenuPrimitive.Popup className="max-h-80 min-w-56 overflow-y-auto rounded-panel border bg-popover p-1.5 text-sm shadow-xl outline-none transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0">
            {children}
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

export function MenuItem({ className, ...props }: MenuPrimitive.Item.Props) {
  return (
    <MenuPrimitive.Item
      className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 outline-none data-highlighted:bg-muted [&_svg]:size-4 [&_svg]:shrink-0", className)}
      {...props}
    />
  );
}
