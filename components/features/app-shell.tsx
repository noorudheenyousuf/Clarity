"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Home,
  Inbox,
  LogOut,
  Repeat,
  Settings,
  Target,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  HeaderSunThemeToggle,
  ThemeToggle,
} from "@/components/features/theme-toggle";
import { QuickCaptureFab } from "@/components/features/quick-capture-fab";
import {
  ClarityProvider,
  useClarity,
} from "@/components/features/clarity-provider";

const ALL_NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/planner", label: "Planner", icon: CalendarDays },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/habits", label: "Habits", icon: Repeat },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const MOBILE_BOTTOM_NAV = ALL_NAV_ITEMS.slice(0, 5);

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
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop / Tablet Sidebar (all 7 sections) */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border md:bg-card">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
            C
          </div>
          <div>
            <p className="text-base font-semibold leading-tight">Clarity</p>
            <p className="text-xs text-muted-foreground">External Brain</p>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex flex-1 flex-col gap-1 p-3"
        >
          {ALL_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-surface"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-border p-3">
          <ThemeToggle />

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-subtle px-3 py-2">
            <HeaderSunThemeToggle />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">
                {userName || "Clarity User"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {userEmail || "Not signed in"}
              </p>
            </div>
            {userEmail ? (
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  aria-label="Sign out"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-xs font-medium text-primary hover:underline"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        {/* Mobile Top Header (with Profile Menu for Insights & Settings) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-primary bg-primary px-4 pt-[calc(0.625rem+env(safe-area-inset-top))] pb-2.5 text-primary-foreground md:hidden">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-foreground/15 text-xs font-bold text-primary-foreground">
              C
            </div>
            <span className="text-base font-semibold text-primary-foreground">
              Clarity
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <HeaderSunThemeToggle variant="onPrimary" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Profile and more options"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
              >
                <User className="h-4 w-4" />
              </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-border bg-card p-2 text-foreground"
              >
                <div className="border-b border-border px-3 py-2">
                  <p className="truncate text-sm font-medium">
                    {userName || "Clarity User"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {userEmail || "Not signed in"}
                  </p>
                </div>

                <div className="py-1">
                  <Link
                    href="/habits"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-surface"
                  >
                    <Repeat className="h-4 w-4 text-primary" />
                    <span>Habits</span>
                  </Link>
                  <Link
                    href="/insights"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-surface"
                  >
                    <BarChart3 className="h-4 w-4 text-primary" />
                    <span>Insights</span>
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-surface"
                  >
                    <Settings className="h-4 w-4 text-primary" />
                    <span>Settings</span>
                  </Link>
                </div>

                <div className="border-t border-border px-1 pt-2 pb-1">
                  <ThemeToggle />
                </div>

                {userEmail ? (
                  <form action="/auth/signout" method="post" className="mt-1">
                    <button
                      type="submit"
                      role="menuitem"
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm text-danger hover:bg-surface"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign out</span>
                    </button>
                  </form>
                ) : (
                  <Link
                    href="/login"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="mt-1 flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-primary hover:bg-surface"
                  >
                    <span>Sign in</span>
                  </Link>
                )}
              </div>
            )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Floating Quick Capture "+" Button */}
      <QuickCaptureFab />

      {/* Mobile Bottom Bar (5 items: Home, Tasks, Goals, Planner, Inbox) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-border bg-card md:hidden"
      >
        {MOBILE_BOTTOM_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch={true}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-transform active:scale-95",
                active
                  ? "text-primary"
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
