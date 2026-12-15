"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { habitCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { HabitRecurrence, HabitTargetPeriod } from "@/types";

interface HabitFormDialogProps {
  open: boolean;
  onClose: () => void;
}

const DAY_LABELS = [
  { day: 0, label: "Sun" },
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
] as const;

export function HabitFormDialog({ open, onClose }: HabitFormDialogProps) {
  const { todayStr, createHabit } = useClarity();
  const [title, setTitle] = React.useState("");
  const [recurrence, setRecurrence] = React.useState<HabitRecurrence>("daily");
  const [customDays, setCustomDays] = React.useState<number[]>([1, 3, 5]);
  const [targetCount, setTargetCount] = React.useState("3");
  const [targetPeriod, setTargetPeriod] =
    React.useState<HabitTargetPeriod>("week");
  const [startDate, setStartDate] = React.useState(todayStr);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    setTitle("");
    setRecurrence("daily");
    setCustomDays([1, 3, 5]);
    setTargetCount("3");
    setTargetPeriod("week");
    setStartDate(todayStr);
  }, [open, todayStr]);

  function toggleDay(day: number) {
    setCustomDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (recurrence === "custom" && customDays.length === 0) {
      setError("Please select at least one day.");
      return;
    }

    const parsedCount =
      recurrence === "flexible" ? Number(targetCount.trim()) : null;
    if (
      recurrence === "flexible" &&
      (!parsedCount || !Number.isInteger(parsedCount) || parsedCount < 1)
    ) {
      setError("Please enter a valid target count (at least 1).");
      return;
    }

    const parsed = habitCreateSchema.safeParse({
      title,
      recurrence,
      custom_days: recurrence === "custom" ? customDays : null,
      target_count: parsedCount,
      target_period: recurrence === "flexible" ? targetPeriod : null,
      start_date: startDate,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid habit details.");
      return;
    }

    setSubmitting(true);
    try {
      await createHabit(parsed.data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create habit.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BottomSheetDialog
      open={open}
      onClose={onClose}
      title="New Habit"
      titleId="habit-dialog-title"
      closeLabel="Close habit form"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="habit-title" className="text-sm font-medium">
            Habit title *
          </label>
          <Input
            id="habit-title"
            autoFocus
            placeholder="e.g. Read 20 minutes"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="habit-recurrence" className="text-sm font-medium">
              Recurrence
            </label>
            <select
              id="habit-recurrence"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as HabitRecurrence)}
              className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekly">Weekly</option>
              <option value="custom">Custom days</option>
              <option value="flexible">Flexible target (X / period)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="habit-start" className="text-sm font-medium">
              Start date
            </label>
            <Input
              id="habit-start"
              type="date"
              dir="ltr"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>
        </div>

        {recurrence === "flexible" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="habit-target-count" className="text-sm font-medium">
                Target times
              </label>
              <Input
                id="habit-target-count"
                type="number"
                dir="ltr"
                min={1}
                max={366}
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="habit-target-period" className="text-sm font-medium">
                Per period
              </label>
              <select
                id="habit-target-period"
                value={targetPeriod}
                onChange={(e) =>
                  setTargetPeriod(e.target.value as HabitTargetPeriod)
                }
                className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="year">Year</option>
              </select>
            </div>
          </div>
        )}

        {recurrence === "custom" && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Select days
            </span>
            <div className="grid grid-cols-7 gap-1">
              {DAY_LABELS.map(({ day, label }) => {
                const active = customDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "min-h-[40px] rounded-xl border text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-surface"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create habit
          </Button>
        </div>
      </form>
    </BottomSheetDialog>
  );
}
