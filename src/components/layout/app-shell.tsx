"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { BellRingingIcon, GearSixIcon, MoonIcon, PlugsConnectedIcon, SignOutIcon, SquaresFourIcon, SunIcon } from "@phosphor-icons/react";
import { Mark } from "@/components/brand/mark";
import { RoleProvider } from "@/components/providers/role-provider";
import { Menu, MenuItem } from "@/components/ui/menu";
import { signOut } from "@/lib/auth/client";
import type { MemberRole } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

const NAV = [
  ["/dashboards", "Dashboards", SquaresFourIcon],
  ["/connections", "Connections", PlugsConnectedIcon],
  ["/alerts", "Alerts", BellRingingIcon],
] as const;

type User = { name: string; email: string };

export function AppShell({ role, user, planName, unacknowledged, children }: {
  /** For hiding controls this person cannot use; the server refuses them anyway. */
  role: MemberRole;
  user: User;
  /** Null where nobody is charged. */
  planName: string | null;
  unacknowledged: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  return (
    <RoleProvider role={role}>
      <a href="#main" className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-1 px-4 sm:gap-6 sm:px-6">
          <Link href="/dashboards" aria-label="Bussola home" className="mr-auto flex items-center gap-2 sm:mr-0">
            <Mark className="size-6" />
            <span className="hidden text-lg font-medium tracking-tight sm:inline">Bussola</span>
          </Link>
          <nav aria-label="Main" className="flex gap-1 sm:mr-auto">
            {NAV.map(([href, label, Icon]) => {
              const active = pathname.startsWith(href);
              const count = href === "/alerts" ? unacknowledged : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-9 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:text-foreground", active && "bg-muted text-foreground")}
                >
                  <Icon className="size-4.5 sm:hidden" weight={active ? "fill" : "regular"} aria-hidden />
                  <span className="sr-only sm:not-sr-only">{label}</span>
                  {count ? (
                    <span className="rounded-full bg-destructive px-1.5 text-xs font-medium text-background tabular-nums">
                      {count > 99 ? "99+" : count}<span className="sr-only"> unacknowledged</span>
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
          <UserMenu user={user} planName={planName} />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-8 sm:px-6">{children}</main>
    </RoleProvider>
  );
}

function UserMenu({ user: { name, email }, planName }: { user: User; planName: string | null }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";

  async function logout() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Menu
      align="end"
      trigger={
        <button type="button" aria-label="Account menu" className="grid size-8 place-items-center rounded-full bg-plane text-sm font-medium uppercase">
          {(name.trim() || email).charAt(0)}
        </button>
      }
    >
      <div className="px-2.5 pt-1.5 pb-2.5">
        <p className="truncate font-medium">{name || email}</p>
        <p className="truncate text-xs text-muted-foreground">{name ? email : null}</p>
        {planName ? <p className="text-xs text-muted-foreground">{planName} plan</p> : null}
      </div>
      <MenuItem render={<Link href="/settings" />}><GearSixIcon aria-hidden />Settings</MenuItem>
      <MenuItem closeOnClick={false} onClick={() => setTheme(next)}>
        {next === "light" ? <SunIcon aria-hidden /> : <MoonIcon aria-hidden />}
        {next === "light" ? "Light mode" : "Dark mode"}
      </MenuItem>
      <MenuItem onClick={() => void logout()}><SignOutIcon aria-hidden />Log out</MenuItem>
    </Menu>
  );
}
