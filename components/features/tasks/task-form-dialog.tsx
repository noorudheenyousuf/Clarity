"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { taskCreateSchema, type TaskCreateInput } from "@/lib/domain/schemas";
import { useClarity } from "@/components/features/clarity-provider";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlainTextInput } from "@/components/ui/plain-text-input";
import type { Priority, Task } from "@/types";

interface TaskFormDialogProps {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaultDate?: string | null;
  defaultGoalId?: string | null;
  defaultMilestoneId?: string | null;
}

export function TaskFormDialog({
  open,
  onClose,
  task,
  defaultDate = null,
  defaultGoalId = null,
  defaultMilestoneId = null,
}: TaskFormDialogProps) {
  const { categories, goals, milestones, createTask, updateTask } = useClarity();
  const isEditing = Boolean(task);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [scheduledDate, setScheduledDate] = React.useState("");
  const [scheduledTime, setScheduledTime] = React.useState("");
  const [durationMinutes, setDurationMinutes] = React.useState("");
  const [priority, setPriority] = React.useState<Priority>("medium");
  const [categoryId, setCategoryId] = React.useState("");
  const [goalId, setGoalId] = React.useState("");
  const [milestoneId, setMilestoneId] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const activeGoals = React.useMemo(
    () => goals.filter((g) => !g.deleted_at && g.status !== "archived"),
    [goals]
  );

  const goalMilestones = React.useMemo(
    () =>
      milestones
        .filter((m) => !m.deleted_at && m.goal_id === goalId)
        .sort((a, b) => a.order - b.order),
    [milestones, goalId]
  );

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setScheduledDate(task.scheduled_date ?? "");
      setScheduledTime(task.scheduled_time ? task.scheduled_time.slice(0, 5) : "");
      setDurationMinutes(
        task.duration_minutes !== null ? String(task.duration_minutes) : ""
      );
      setPriority(task.priority);
      setCategoryId(task.category_id ?? "");
      setGoalId(task.goal_id ?? "");
      setMilestoneId(task.milestone_id ?? "");
      setNotes(task.notes ?? "");
    } else {
      setTitle("");
      setDescription("");
      setScheduledDate(defaultDate ?? "");
      setScheduledTime("");
      setDurationMinutes("");
      setPriority("medium");
      setCategoryId("");
      setGoalId(defaultGoalId ?? "");
      setMilestoneId(defaultMilestoneId ?? "");
      setNotes("");
    }
  }, [open, task, defaultDate, defaultGoalId, defaultMilestoneId]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsedDuration =
      durationMinutes.trim() === "" ? null : Number(durationMinutes.trim());

    if (
      parsedDuration !== null &&
      (!Number.isInteger(parsedDuration) || parsedDuration <= 0)
    ) {
      setError("Duration must be a positive whole number of minutes.");
      return;
    }

    const payload: TaskCreateInput = {
      title,
      description: description.trim() || null,
      scheduled_date: scheduledDate.trim() || null,
      scheduled_time: scheduledTime.trim() || null,
      duration_minutes: parsedDuration,
      priority,
      category_id: categoryId || null,
      goal_id: goalId || null,
      milestone_id: goalId ? milestoneId || null : null,
      notes: notes.trim() || null,
    };

    const parsed = taskCreateSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the task details.");
      return;
    }

    setSubmitting(true);
    try {
      if (task) {
        await updateTask(task.id, parsed.data);
      } else {
        await createTask(parsed.data);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BottomSheetDialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Task" : "New Task"}
      titleId="task-dialog-title"
      closeLabel="Close task form"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <span className="block text-sm font-medium">
              Title *
            </span>
            <PlainTextInput
              id="task-title"
              aria-label="Title"
              autoFocus
              placeholder="What needs to be done?"
              maxLength={200}
              value={title}
              onChange={setTitle}
              className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium">
              Description
            </span>
            <PlainTextInput
              id="task-desc"
              aria-label="Description"
              placeholder="Optional context or details..."
              multiline
              maxLength={2000}
              value={description}
              onChange={setDescription}
              className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm focus:border-primary min-h-[72px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="task-date" className="text-sm font-medium">
                Scheduled date
              </label>
              <Input
                id="task-date"
                type="date"
                dir="ltr"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-time" className="text-sm font-medium">
                Time
              </label>
              <Input
                id="task-time"
                type="time"
                dir="ltr"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-duration" className="text-sm font-medium">
                Duration (min)
              </label>
              <Input
                id="task-duration"
                type="number"
                dir="ltr"
                min={1}
                max={1440}
                placeholder="e.g. 30"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="task-priority" className="text-sm font-medium">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-category" className="text-sm font-medium">
                Category
              </label>
              <select
                id="task-category"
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="task-goal" className="text-sm font-medium">
                Goal (optional)
              </label>
              <select
                id="task-goal"
                value={goalId}
                onChange={(e) => {
                  setGoalId(e.target.value);
                  setMilestoneId("");
                }}
                className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="">No goal</option>
                {activeGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            {goalId && (
              <div className="space-y-1.5">
                <label htmlFor="task-milestone" className="text-sm font-medium">
                  Topic
                </label>
                <select
                  id="task-milestone"
                  value={milestoneId}
                  onChange={(e) => setMilestoneId(e.target.value)}
                  className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                >
                  <option value="">No topic</option>
                  {goalMilestones.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium">
              Notes
            </span>
            <PlainTextInput
              id="task-notes"
              aria-label="Notes"
              placeholder="Optional notes..."
              multiline
              maxLength={5000}
              value={notes}
              onChange={setNotes}
              className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm focus:border-primary min-h-[72px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save changes" : "Create task"}
            </Button>
          </div>
        </form>
    </BottomSheetDialog>
  );
}
