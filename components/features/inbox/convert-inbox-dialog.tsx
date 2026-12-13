"use client";

import * as React from "react";
import { Loader2, X } from "lucide-react";
import { useClarity } from "@/components/features/clarity-provider";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InboxItem, Priority } from "@/types";

type ConvertTarget = "task" | "goal" | "milestone" | "goal_task";

interface ConvertInboxDialogProps {
  item: InboxItem | null;
  onClose: () => void;
}

export function ConvertInboxDialog({ item, onClose }: ConvertInboxDialogProps) {
  const {
    goals,
    categories,
    todayStr,
    createTask,
    createGoal,
    createMilestone,
    markInboxItemConverted,
  } = useClarity();

  const [target, setTarget] = React.useState<ConvertTarget>("task");
  const [title, setTitle] = React.useState("");
  const [scheduledDate, setScheduledDate] = React.useState("");
  const [priority, setPriority] = React.useState<Priority>("medium");
  const [categoryId, setCategoryId] = React.useState("");
  const [goalId, setGoalId] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const activeGoals = React.useMemo(
    () =>
      goals.filter((g) => !g.deleted_at && g.status !== "archived"),
    [goals]
  );

  React.useEffect(() => {
    if (!item) return;
    setError(null);
    setTarget("task");
    setTitle(item.text);
    setScheduledDate(todayStr);
    setPriority("medium");
    setCategoryId("");
    setGoalId(activeGoals[0]?.id ?? "");
  }, [item, todayStr, activeGoals]);

  if (!item) return null;

  async function handleConvert(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!item) return;
    setError(null);

    const trimmed = title.trim();
    if (!trimmed) {
      setError("Title is required.");
      return;
    }

    if ((target === "milestone" || target === "goal_task") && !goalId) {
      setError("Please select a Goal first.");
      return;
    }

    setSubmitting(true);
    try {
      if (target === "task") {
        await createTask({
          title: trimmed,
          scheduled_date: scheduledDate.trim() || null,
          priority,
          category_id: categoryId || null,
        });
      } else if (target === "goal") {
        await createGoal({
          title: trimmed,
          priority,
          status: "active",
          category_id: categoryId || null,
        });
      } else if (target === "milestone") {
        await createMilestone({
          goal_id: goalId,
          title: trimmed,
        });
      } else if (target === "goal_task") {
        await createTask({
          title: trimmed,
          goal_id: goalId,
          scheduled_date: scheduledDate.trim() || null,
          priority,
          category_id: categoryId || null,
        });
      }

      await markInboxItemConverted(item.id, target);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="convert-inbox-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 p-4 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="convert-inbox-title" className="text-lg font-semibold">
            Convert Inbox Item
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close convert dialog"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <p className="mb-3 rounded-xl border border-border bg-subtle p-2.5 text-xs text-muted-foreground">
          <BidiText text={item.text} />
        </p>

        <form onSubmit={handleConvert} className="space-y-3" noValidate>
          {error && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger">
              {error}
            </p>
          )}

          <div className="space-y-1">
            <label htmlFor="convert-target" className="text-xs font-medium">
              Convert to
            </label>
            <select
              id="convert-target"
              value={target}
              onChange={(e) => setTarget(e.target.value as ConvertTarget)}
              className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
            >
              <option value="task">Task</option>
              <option value="goal">Goal</option>
              <option value="milestone">Milestone (inside a Goal)</option>
              <option value="goal_task">Goal Task (linked to a Goal)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="convert-title" className="text-xs font-medium">
              Title
            </label>
            <Input
              id="convert-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {(target === "milestone" || target === "goal_task") && (
            <div className="space-y-1">
              <label htmlFor="convert-goal" className="text-xs font-medium">
                Target Goal
              </label>
              <select
                id="convert-goal"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="">Select a goal...</option>
                {activeGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(target === "task" || target === "goal_task") && (
            <div className="space-y-1">
              <label htmlFor="convert-date" className="text-xs font-medium">
                Scheduled date (optional)
              </label>
              <Input
                id="convert-date"
                type="date"
                dir="ltr"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>
          )}

          {target !== "milestone" && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="convert-priority" className="text-xs font-medium">
                  Priority
                </label>
                <select
                  id="convert-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="convert-category" className="text-xs font-medium">
                  Category
                </label>
                <select
                  id="convert-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                >
                  <option value="">No category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Convert
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
