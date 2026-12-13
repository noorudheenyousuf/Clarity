"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inboxItemCreateSchema } from "@/lib/domain/schemas";

export function QuickCaptureFab() {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [savedNotice, setSavedNotice] = React.useState(false);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = inboxItemCreateSchema.safeParse({ text, type: "note" });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please enter a thought or task.");
      return;
    }

    // Phase 2/5 will persist Quick Capture directly to Tasks / Inbox in Supabase.
    setSavedNotice(true);
    setText("");
    setTimeout(() => {
      setSavedNotice(false);
      setOpen(false);
    }, 900);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Quick capture"
        className="fixed right-4 bottom-20 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-accent md:right-6 md:bottom-6"
      >
        <Plus className="h-6 w-6" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-capture-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 p-4 sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="quick-capture-title" className="text-base font-semibold">
                Quick Capture
              </h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close quick capture"
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <Input
                autoFocus
                placeholder="Capture a thought, task, or idea..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="Quick capture text"
              />
              {error && <p className="text-xs text-danger">{error}</p>}
              {savedNotice && (
                <p className="text-xs text-success">
                  Validated! Persistence activates in Phase 2 &amp; Phase 5.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
