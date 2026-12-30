"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, LogOut, User } from "lucide-react";
import { useClarity } from "@/components/features/clarity-provider";
import { ThemeToggle } from "@/components/features/theme-toggle";

interface FocusHeaderProps {
  title: string;
  eyebrow?: string;
  backHref?: string;
}

/** Shared page header: small eyebrow line, large title, profile button. */
export function FocusHeader({ title, eyebrow, backHref }: FocusHeaderProps) {
  const { userEmail, userName } = useClarity();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const initial = (userName || userEmail || "").trim().charAt(0).toUpperCase();

  return (
    <header className="flex items-start justify-between gap-3 px-5 pt-[calc(1.4rem+env(safe-area-inset-top))] md:px-0 md:pt-2">
      <div className="flex min-w-0 items-center gap-3">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Back"
            className="focus-card inline-flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
        )}
        <div className="min-w-0">
          {eyebrow && (
            <p className="truncate text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-1 text-[28px] leading-tight font-bold tracking-tight break-words md:text-3xl">
            {title}
          </h1>
        </div>
      </div>

      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="Profile options"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-card text-base font-bold text-primary shadow-[var(--card-shadow)]"
        >
          {initial || <User className="h-5 w-5" />}
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="focus-card absolute right-0 z-50 mt-2 w-64 p-2"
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
    </header>
  );
}
