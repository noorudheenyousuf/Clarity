"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, LogOut, User } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import {
  HeaderSunThemeToggle,
  ThemeToggle,
} from "@/components/features/theme-toggle";

interface FocusHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  tallBottom?: boolean;
}

/**
 * Shared curved gradient blue header matching the Focus HTML reference screens.
 */
export function FocusHeader({
  title,
  subtitle,
  backHref,
  tallBottom = false,
}: FocusHeaderProps) {
  const { userEmail, userName } = useClarity();
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <header
      className={cn(
        "focus-header-gradient sticky top-0 z-30 rounded-none px-5 text-white md:static md:rounded-2xl md:px-6",
        tallBottom
          ? "pt-[calc(1.25rem+env(safe-area-inset-top))] pb-12 md:py-6"
          : "pt-[calc(1.25rem+env(safe-area-inset-top))] pb-6 md:py-5"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {backHref && (
            <Link
              href={backHref}
              aria-label="Back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/35 bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
          )}
          <div>
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-white md:text-[26px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-[13px] text-[#D3E2F6] md:text-sm">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <HeaderSunThemeToggle variant="onPrimary" />

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Profile options"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/35 bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <User className="h-5 w-5" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-border bg-card p-2 text-foreground shadow-lg"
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
                    onClick={() => setMenuOpen(false)}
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
  );
}
