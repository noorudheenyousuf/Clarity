"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, Sparkles } from "lucide-react";
import { Avatar, ProfileSheet } from "@/components/features/profile-sheet";

interface FocusHeaderProps {
  title: string;
  eyebrow?: string;
  backHref?: string;
}

/** Shared page header: small eyebrow line, large title, profile button. */
export function FocusHeader({ title, eyebrow, backHref }: FocusHeaderProps) {
  const [profileOpen, setProfileOpen] = React.useState(false);
  const closeProfile = React.useCallback(() => setProfileOpen(false), []);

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

      <div className="flex shrink-0 gap-2">
        <Link
          href="/assistant"
          aria-label="Open assistant"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-card text-primary shadow-[var(--card-shadow)]"
        >
          <Sparkles className="h-5 w-5" />
        </Link>
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          aria-haspopup="dialog"
          aria-label="Profile and settings"
          className="rounded-full shadow-[var(--card-shadow)]"
        >
          <Avatar className="h-11 w-11 bg-card text-base" />
        </button>
      </div>
      <ProfileSheet open={profileOpen} onClose={closeProfile} />
    </header>
  );
}
