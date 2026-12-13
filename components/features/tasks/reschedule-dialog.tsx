"use client";

import * as React from "react";
import { Calendar, History, Loader2, X } from "lucide-react";
import { addDaysToDateString, formatDisplayDate } from "@/lib/domain/dates";
import { useClarity } from "@/components/features/clarity-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BidiText } from "@/components/ui/bidi-text";
import type { Task } from "@/types";

interface RescheduleDialogProps {
  task: Task | null;
  onClose: () => void;
}

export function RescheduleDialog({ task, onClose }: RescheduleDialogProps) {
  const { todayStr, reschedules, rescheduleTask } = useClarity();
  const [date, setDate] = React.useState(todayStr);
  const [time, setTime] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!task) return;
    setError(null);
    setDate(task.scheduled_date ?? todayStr);
    setTime(task.scheduled_time ? task.scheduled_time.slice(0, 5) : "");
  }, [task, todayStr]);

  if (!task) return null;

  const taskHistory = reschedules.filter((r) => r.task_id === task.id);
  const tomorrowStr = addDaysToDateString(todayStr, 1);
  const nextWeekStr = addDaysToDateString(todayStr, 7);

  async function submitDate(targetDate: string, targetTime: string | null) {
    if (!task) return;
    if (!targetDate) {
      setError("Please select a date.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await rescheduleTask(task, targetDate, targetTime);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reschedule.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-dialog-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 p-4 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="reschedule-dialog-title" className="text-lg font-semibold">
            Reschedule Task
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close reschedule dialog"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <p className="mb-4 text-sm text-muted-foreground">
          <BidiText text={task.title} />
        </p>

        {error && (
          <p className="mb-3 rounded-xl border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger">
            {error}
          </p>
        )}

        <div className="mb-4 grid grid-cols-3 gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={() => submitDate(todayStr, time.trim() || null)}
          >
            Today
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={() => submitDate(tomorrowStr, time.trim() || null)}
          >
            Tomorrow
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={() => submitDate(nextWeekStr, time.trim() || null)}
          >
            Next week
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitDate(date, time.trim() || null);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="reschedule-date" className="text-xs font-medium">
                New date
              </label>
              <Input
                id="reschedule-date"
                type="date"
                dir="ltr"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="reschedule-time" className="text-xs font-medium">
                Time (optional)
              </label>
              <Input
                id="reschedule-time"
                type="time"
                dir="ltr"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calendar className="h-4 w-4" />
              )}
              Save date
            </Button>
          </div>
        </form>

        {taskHistory.length > 0 && (
          <div className="mt-5 border-t border-border pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <History className="h-3.5 w-3.5" />
              <span>Reschedule history ({taskHistory.length})</span>
            </div>
            <ul className="max-h-28 space-y-1.5 overflow-y-auto text-xs text-muted-foreground">
              {taskHistory.map((item) => (
                <li key={item.id} className="flex items-center justify-between">
                  <span>
                    {item.from_date ? formatDisplayDate(item.from_date) : "Unscheduled"}{" "}
                    →{" "}
                    {item.to_date ? formatDisplayDate(item.to_date) : "Unscheduled"}
                  </span>
                  <span>{item.at.slice(0, 10)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
