"use client";

import * as React from "react";
import { format } from "date-fns";
import { SquarePen, Trash2, X } from "lucide-react";
import { MAX_CHATS, type Chat } from "@/lib/domain/chats";
import { cn } from "@/lib/utils/cn";

interface ChatDrawerProps {
  chats: Chat<unknown>[];
  currentId: string;
  onClose: () => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

/** Side panel with "New chat" and the recent conversations. */
export function ChatDrawer({
  chats,
  currentId,
  onClose,
  onNew,
  onOpen,
  onDelete,
}: ChatDrawerProps) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chats"
      className="fixed inset-0 z-50 bg-foreground/25"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex h-full w-[82%] max-w-80 flex-col bg-card px-3 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-lg font-bold">Chats</h2>
          <button
            type="button"
            aria-label="Close chats"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="mt-2 flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-accent text-sm font-semibold text-white"
        >
          <SquarePen className="h-4 w-4" />
          New chat
        </button>

        <ul className="mt-3 flex-1 space-y-1 overflow-y-auto">
          {chats.map((chat) => (
            <li
              key={chat.id}
              className={cn(
                "flex items-center rounded-2xl",
                chat.id === currentId && "bg-subtle"
              )}
            >
              <button
                type="button"
                onClick={() => onOpen(chat.id)}
                aria-current={chat.id === currentId || undefined}
                className="min-w-0 flex-1 px-3 py-2.5 text-left"
              >
                <span dir="auto" className="block truncate text-sm font-semibold">
                  {chat.title}
                </span>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(chat.updatedAt), "d MMM, h:mm a")}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete chat "${chat.title}"`}
                onClick={() => {
                  if (window.confirm("Delete this chat?")) onDelete(chat.id);
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <p className="px-2 pt-2 text-xs text-muted-foreground">
          {chats.length === 0 ? "No chats yet. " : ""}Saved on this phone; only
          the latest {MAX_CHATS} are kept.
        </p>
      </div>
    </div>
  );
}
