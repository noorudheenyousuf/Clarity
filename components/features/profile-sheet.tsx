"use client";

import * as React from "react";
import Link from "next/link";
import { LogOut, Plus, User, X } from "lucide-react";
import { useClarity } from "@/components/features/clarity-provider";
import { ThemeToggle } from "@/components/features/theme-toggle";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { CalendarLink } from "@/components/features/calendar-link";
import { PlainTextInput } from "@/components/ui/plain-text-input";
import { MAX_MEMORY_LENGTH } from "@/lib/domain/assistant-actions";
import { cn } from "@/lib/utils/cn";

/** The signed-in photo, or the first letter of the name. */
export function Avatar({ className }: { className: string }) {
  const { userEmail, userName, userAvatar } = useClarity();
  const [broken, setBroken] = React.useState(false);
  const initial = (userName || userEmail || "").trim().charAt(0).toUpperCase();

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-primary",
        className
      )}
    >
      {userAvatar && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={userAvatar}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initial || <User className="h-5 w-5" />
      )}
    </span>
  );
}

export function ProfileSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { userEmail, userName, memories, addMemory, removeMemory } =
    useClarity();
  const [note, setNote] = React.useState("");
  const [failed, setFailed] = React.useState(false);

  const save = (change: Promise<void>) => {
    setFailed(false);
    change.catch(() => setFailed(true));
  };
  const add = () => {
    if (!note.trim()) return;
    save(addMemory(note));
    setNote("");
  };

  return (
    <BottomSheetDialog
      open={open}
      onClose={onClose}
      title="Profile & settings"
      titleId="profile-sheet-title"
      closeLabel="Close profile"
    >
      <div className="flex items-center gap-3.5 rounded-[20px] bg-subtle p-4">
        <Avatar className="h-14 w-14 bg-card text-xl" />
        <div className="min-w-0">
          <p className="truncate text-base font-bold">
            {userName || "Focus User"}
          </p>
          <p className="truncate text-[13px] text-muted-foreground">
            {userEmail || "Not signed in"}
          </p>
        </div>
      </div>

      <p className="mt-5 mb-2 text-[13px] font-medium text-muted-foreground">
        Appearance
      </p>
      <ThemeToggle />

      <p className="mt-5 mb-2 text-[13px] font-medium text-muted-foreground">
        What the assistant remembers
      </p>
      <ul className="space-y-1.5">
        {memories.map((m) => (
          <li
            key={m}
            className="flex items-center gap-2 rounded-2xl bg-subtle py-1 pr-1 pl-3.5 text-sm"
          >
            <span dir="auto" className="min-w-0 flex-1 break-words">
              {m}
            </span>
            <button
              type="button"
              aria-label={`Forget "${m}"`}
              onClick={() => save(removeMemory(m))}
              className="flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-border py-1 pr-1 pl-3.5">
        <PlainTextInput
          aria-label="Something to remember"
          placeholder="e.g. I like reading in the morning"
          value={note}
          onChange={setNote}
          onEnter={add}
          maxLength={MAX_MEMORY_LENGTH}
          className="flex-1 py-2 text-sm"
        />
        <button
          type="button"
          aria-label="Remember"
          onClick={add}
          className="flex h-10 w-10 shrink-0 items-center justify-center text-primary"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
      {failed && (
        <p role="alert" className="mt-1 text-sm text-danger">
          Could not save. Please try again.
        </p>
      )}

      {userEmail && <CalendarLink />}

      {userEmail ? (
        <form action="/auth/signout" method="post" className="mt-5">
          <button
            type="submit"
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-danger/10 text-sm font-semibold text-danger"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </form>
      ) : (
        <Link
          href="/login"
          className="mt-5 flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-accent text-sm font-semibold text-white"
        >
          Sign in
        </Link>
      )}
    </BottomSheetDialog>
  );
}
