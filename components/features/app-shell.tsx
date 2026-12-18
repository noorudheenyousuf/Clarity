"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  CalendarDays,
  LogOut,
  Target,
  User,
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
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border md:bg-card">
        <div className="bg-primary px-5 py-5 text-primary-foreground">
          <p className="text-xl font-bold tracking-tight">Focus</p>
          <p className="mt-0.5 text-xs text-primary-foreground/85">
            Clarity over brain fog
          </p>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex flex-1 flex-col gap-1.5 p-3"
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
                {userName || "Focus User"}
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
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 bg-primary px-4 pt-[calc(0.875rem+env(safe-area-inset-top))] text-primary-foreground md:hidden">
          <div className="flex items-start justify-between gap-3 pb-3">
            <div>
              <Link href="/" className="block">
                <h1 className="text-2xl font-bold leading-tight tracking-tight text-primary-foreground">
                  Focus
                </h1>
                <p className="text-xs text-primary-foreground/85">
                  Clarity over brain fog
                </p>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <HeaderSunThemeToggle variant="onPrimary" />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Profile options"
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
                        {userName || "Focus User"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {userEmail || "Not signed in"}
                      </p>
                    </div>

                    <div className="px-1 pt-2 pb-1">
                      <ThemeToggle />
                    </div>

                    {userEmail ? (
                      <form
                        action="/auth/signout"
                        method="post"
                        className="mt-1"
                      >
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
          </div>

        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-5">
          {children}
        </main>

        <nav
          aria-label="Primary tabs"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <div className="mx-auto flex max-w-2xl items-stretch justify-around px-3">
            {PRIMARY_TABS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={true}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-16 min-w-20 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
