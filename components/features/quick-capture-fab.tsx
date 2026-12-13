"use client";

import * as React from "react";
import { Loader2, Plus, X } from "lucide-react";
import { inboxItemCreateSchema, taskCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Priority } from "@/types";

export function QuickCaptureFab() {
  const { todayStr, categories, createTask, createInboxItem } = useClarity();
  const [open, setOpen] = React.useState(false);
  const [destination, setDestination] = React.useState<"inbox" | "task">(
    "inbox"
  );
  const [title, setTitle] = React.useState("");
  const [scheduleToday, setScheduleToday] = React.useState(true);
  const [priority, setPriority] = React.useState<Priority>("medium");
  const [categoryId, setCategoryId] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (destination === "inbox") {
      const parsed = inboxItemCreateSchema.safeParse({
        text: title,
        type: "note",
      });
      if (!parsed.success) {
        setError(
          parsed.error.issues[0]?.message ?? "Please enter a thought or note."
        );
        return;
      }
      setSubmitting(true);
      try {
        await createInboxItem(parsed.data);
        setTitle("");
        setOpen(false);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save to inbox."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const parsed = taskCreateSchema.safeParse({
      title,
      scheduled_date: scheduleToday ? todayStr : null,
      priority,
      category_id: categoryId || null,
    });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Please enter a task title."
      );
      return;
    }

    setSubmitting(true);
    try {
      await createTask(parsed.data);
      setTitle("");
      setPriority("medium");
      setCategoryId("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save task.");
    } finally {
      setSubmitting(false);
    }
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

            {/* Destination switch: Inbox vs Task */}
            <div
              role="tablist"
              aria-label="Quick capture destination"
              className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-border bg-subtle p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={destination === "inbox"}
                onClick={() => setDestination("inbox")}
                className={cn(
                  "min-h-[40px] rounded-lg text-xs font-medium transition-colors",
                  destination === "inbox"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Save to Inbox
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={destination === "task"}
                onClick={() => setDestination("task")}
                className={cn(
                  "min-h-[40px] rounded-lg text-xs font-medium transition-colors",
                  destination === "task"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Save as Task
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              <Input
                autoFocus
                placeholder={
                  destination === "inbox"
                    ? "Capture a thought or idea..."
                    : "What needs to be done?"
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Quick capture text"
              />

              {destination === "task" && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      aria-label="Quick capture priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as Priority)}
                      className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                    >
                      <option value="high">High priority</option>
                      <option value="medium">Medium priority</option>
                      <option value="low">Low priority</option>
                    </select>

                    <select
                      aria-label="Quick capture category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                    >
                      <option value="">No category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={scheduleToday}
                      onChange={(e) => setScheduleToday(e.target.checked)}
                      className="h-4 w-4 rounded border-border accent-primary"
                    />
                    <span>Schedule for Today</span>
                  </label>
                </>
              )}

              {error && <p className="text-xs text-danger">{error}</p>}

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {destination === "inbox" ? "Save to Inbox" : "Save task"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
