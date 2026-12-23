"use client";

import type { ReactNode } from "react";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";

function Toasts() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="bottom-right"
      theme={resolvedTheme === "light" ? "light" : "dark"}
      style={{ "--normal-bg": "var(--popover)", "--normal-text": "var(--foreground)", "--normal-border": "var(--border)", "--border-radius": "var(--radius-panel)" } as React.CSSProperties}
    />
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      {children}
      <Toasts />
    </ThemeProvider>
  );
}
