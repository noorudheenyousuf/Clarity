"use client";

import * as React from "react";
import { Check, Loader2, Trash2 } from "lucide-react";
import {
  CARD_COLORS,
  type CardColorKey,
} from "@/lib/domain/card-colors";
import { taskCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Input } from "@/components/ui/input";
import { PlainTextInput } from "@/components/ui/plain-text-input";
import type { Task } from "@/types";

interface FocusTaskSheetProps {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaultDate?: string | null;
}

/**
 * Minimal bottom-to-top task sheet with ONLY:
 * Title, Date, Time, Card Colour (5 justified theme colors), and Save.
 */
export function FocusTaskSheet({
  open,
  onClose,
  task,
  defaultDate = null,
}: FocusTaskSheetProps) {
  const {
    cardColors,
    setCardColor,
    createTask,
    updateTask,
    deleteTask,
    todayStr,
  } = useClarity();

  const isEditing = Boolean(task);
  const [title, setTitle] = React.useState("");
  const [date, setDate] = React.useState("");
  const [time, setTime] = React.useState("");
  const [color, setColor] = React.useState<CardColorKey>("blue");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (task) {
      setTitle(task.title);
      setDate(task.scheduled_date ?? "");
      setTime(task.scheduled_time ? task.scheduled_time.slice(0, 5) : "");
      setColor(cardColors[task.id] ?? "blue");
    } else {
      setTitle("");
      setDate(defaultDate ?? "");
      setTime("");
      setColor("blue");
    }
  }, [open, task, defaultDate, cardColors]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = taskCreateSchema.safeParse({
      title,
      scheduled_date: date.trim() || null,
      scheduled_time: time.trim() || null,
      priority: task?.priority ?? "medium",
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please enter a task title.");
      return;
    }

    setSubmitting(true);
    try {
      if (task) {
        await updateTask(task.id, parsed.data);
        setCardColor(task.id, color);
      } else {
        const created = await createTask(parsed.data);
        setCardColor(created.id, color);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save task.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!task) return;
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    setSubmitting(true);
    try {
      await deleteTask(task.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BottomSheetDialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit task" : "New task"}
      titleId="focus-task-sheet-title"
      closeLabel="Close task sheet"
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-5" noValidate>
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <div className="space-y-1.5">
          <span className="block text-[13px] font-medium text-muted-foreground">
            Title
          </span>
          <PlainTextInput
            id="focus-task-title"
            aria-label="Title"
            autoFocus
            placeholder="What needs doing?"
            maxLength={200}
            value={title}
            onChange={setTitle}
            className="rounded-2xl border border-border bg-card px-3.5 py-3 text-base font-medium focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-muted-foreground">
              Date
            </span>
            <DateField
              id="focus-task-date"
              label="Date"
              value={date}
              todayStr={todayStr}
              onChange={(value) => {
                setDate(value);
                // A time without a day means nothing.
                if (!value) setTime("");
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="focus-task-time"
              className="block text-[13px] font-medium text-muted-foreground"
            >
              Time
            </label>
            <Input
              id="focus-task-time"
              type="time"
              dir="ltr"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-12 rounded-2xl"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <span className="block text-[13px] font-medium text-muted-foreground">
            Card colour
          </span>
          <div
            role="radiogroup"
            aria-label="Card colour"
            className="flex w-full items-center justify-between gap-2"
          >
            {CARD_COLORS.map((c) => {
              const selected = color === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={c.name}
                  onClick={() => setColor(c.key)}
                  style={{
                    backgroundColor: c.hex,
                    boxShadow: selected
                      ? `0 0 0 3px var(--bg-card), 0 0 0 5px ${c.hex}`
                      : "0 2px 6px rgba(15,23,42,0.22)",
                  }}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform",
                    selected && "scale-105"
                  )}
                >
                  <Check
                    className={cn(
                      "h-5 w-5 transition-opacity",
                      selected ? "opacity-100" : "opacity-0"
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="sticky bottom-0 flex items-center gap-2.5 bg-card pt-2 pb-1">
          {isEditing && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={submitting}
              onClick={() => void handleDelete()}
              aria-label="Delete task"
              className="h-12 w-12 shrink-0 rounded-full border-danger/30 text-danger hover:bg-danger/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <Button
            type="submit"
            disabled={submitting}
            className="h-12 flex-1 rounded-full text-base font-semibold shadow-[0_4px_10px_rgba(37,73,127,0.35)]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </div>
      </form>
    </BottomSheetDialog>
  );
}
