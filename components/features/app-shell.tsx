"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  House,
  Lightbulb,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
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
import { AddActionContext } from "@/components/features/add-action";

const PRIMARY_TABS = [
  { href: "/", label: "Today", icon: House },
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

  // The chat screen has its own bar at the bottom.
  const chat = pathname.startsWith("/assistant");

  const addRef = React.useRef<(() => void) | null>(null);
  const router = useRouter();
  // Pages without their own "+" action fall back to the Today screen.
  const handleAdd = () => {
    if (addRef.current) addRef.current();
    else router.push("/");
  };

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
        <div className="flex items-center justify-between gap-2 bg-accent px-4 py-5 text-white">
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
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 pb-32 md:px-8 md:py-6 md:pb-24">
          <AddActionContext.Provider value={addRef}>
            {children}
          </AddActionContext.Provider>
        </main>
      </div>

      {!chat && (
        <>
          <button
            type="button"
            onClick={handleAdd}
            aria-label="Add"
            className="fixed right-8 bottom-8 z-30 hidden h-14 w-14 items-center justify-center rounded-[19px] bg-accent text-white shadow-[0_8px_18px_rgba(23,37,84,0.35)] md:flex"
          >
            <Plus className="h-7 w-7" />
          </button>

          {/* Floating mobile navigation with the add button in the middle */}
          <nav
            aria-label="Main"
            className="fixed right-4 bottom-[calc(14px+env(safe-area-inset-bottom,0px))] left-4 z-30 flex h-[70px] items-center justify-around rounded-[26px] bg-card px-1.5 shadow-[0_10px_30px_rgba(20,27,45,0.16)] md:hidden"
          >
            {PRIMARY_TABS.map(({ href, label, icon: Icon }, index) => {
              const active = isActive(href);
              return (
                <React.Fragment key={href}>
                  {index === 2 && (
                    <button
                      type="button"
                      onClick={handleAdd}
                      aria-label="Add"
                      className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[19px] bg-accent text-white shadow-[0_8px_18px_rgba(23,37,84,0.35)] transition-transform active:scale-95"
                    >
                      <Plus className="h-7 w-7" />
                    </button>
                  )}
                  <Link
                    href={href}
                    prefetch={true}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    <Icon className="h-[21px] w-[21px]" />
                    <span>{label}</span>
                  </Link>
                </React.Fragment>
              );
            })}
          </nav>
        </>
      )}
    </div>
  );
}
