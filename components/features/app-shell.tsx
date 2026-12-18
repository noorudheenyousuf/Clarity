"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  CalendarDays,
  Lightbulb,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  HeaderSunThemeToggle,
  ThemeToggle,
} from "@/components/features/theme-toggle";
import {
  ClarityProvider,
  useClarity,
} from "@/components/features/clarity-provider";

const PRIMARY_TABS = [
  { href: "/", label: "Today", icon: CalendarCheck2 },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/planner", label: "Planner", icon: CalendarDays },
  { href: "/ideas", label: "Ideas", icon: Lightbulb },
] as const;

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <ClarityProvider>
      <AppShellInner>{children}</AppShellInner>
    </ClarityProvider>
  );
}

function AppShellInner({ children }: AppShellProps) {
  const pathname = usePathname();
  const { userEmail, userName } = useClarity();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" || pathname.startsWith("/tasks");
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-dvh w-full max-w-full overflow-x-hidden bg-background text-foreground">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:border-r md:border-border md:bg-card md:transition-all md:duration-200",
          sidebarCollapsed ? "md:w-20" : "md:w-64"
        )}
      >
        <div className="focus-header-gradient flex items-center justify-between gap-2 px-4 py-5 text-white">
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-xl font-bold tracking-tight">Focus</p>
              <p className="mt-0.5 truncate text-xs text-[#D3E2F6]">
                Clarity over brain fog
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"
            }
            title={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"}
            className="mx-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex flex-1 flex-col gap-2 p-3"
        >
          {PRIMARY_TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                title={sidebarCollapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[48px] items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold transition-colors",
                  sidebarCollapsed && "justify-center px-0",
                  active
                    ? "bg-surface text-primary"
                    : "text-muted-foreground hover:bg-subtle hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!sidebarCollapsed && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-border p-3">
          {!sidebarCollapsed && <ThemeToggle />}

          <div
            className={cn(
              "flex items-center gap-2 rounded-2xl border border-border bg-subtle p-2",
              sidebarCollapsed ? "flex-col justify-center" : "justify-between"
            )}
          >
            <HeaderSunThemeToggle />

            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">
                  {userName || "Focus User"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {userEmail || "Not signed in"}
                </p>
              </div>
            )}

            {userEmail ? (
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[40px] items-center rounded-xl px-2 text-xs font-semibold text-primary hover:underline"
              >
                {sidebarCollapsed ? "In" : "Sign in"}
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 pb-28 md:px-8 md:py-6 md:pb-12">
          {children}
        </main>
      </div>

      {/* Floating Mobile Bottom Pill Navigation (Today | Goals | Planner) */}
      <nav
        aria-label="Main"
        className="fixed right-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] left-3 z-30 flex items-center justify-around rounded-[22px] border border-border bg-card p-2 shadow-[0_2px_4px_rgba(15,23,42,0.06),0_10px_24px_rgba(15,23,42,0.13)] md:hidden"
      >
        {PRIMARY_TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch={true}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-[68px] flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-xs transition-transform active:scale-95",
                active
                  ? "bg-surface font-semibold text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
