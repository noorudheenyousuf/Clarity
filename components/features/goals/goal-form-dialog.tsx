"use client";

import * as React from "react";
import { Loader2, X } from "lucide-react";
import { goalCreateSchema, type GoalCreateInput } from "@/lib/domain/schemas";
import { useClarity } from "@/components/features/clarity-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Goal, GoalStatus, Priority } from "@/types";

interface GoalFormDialogProps {
  open: boolean;
  onClose: () => void;
  goal?: Goal | null;
}

export function GoalFormDialog({ open, onClose, goal }: GoalFormDialogProps) {
  const { categories, createGoal, updateGoal } = useClarity();
  const isEditing = Boolean(goal);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [targetDate, setTargetDate] = React.useState("");
  const [priority, setPriority] = React.useState<Priority>("medium");
  const [status, setStatus] = React.useState<GoalStatus>("active");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (goal) {
      setTitle(goal.title);
      setDescription(goal.description ?? "");
      setCategoryId(goal.category_id ?? "");
      setStartDate(goal.start_date ?? "");
      setTargetDate(goal.target_date ?? "");
      setPriority(goal.priority);
      setStatus(goal.status);
      setNotes(goal.notes ?? "");
    } else {
      setTitle("");
      setDescription("");
      setCategoryId("");
      setStartDate("");
      setTargetDate("");
      setPriority("medium");
      setStatus("active");
      setNotes("");
    }
  }, [open, goal]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const payload: GoalCreateInput = {
      title,
      description: description.trim() || null,
      category_id: categoryId || null,
      start_date: startDate.trim() || null,
      target_date: targetDate.trim() || null,
      priority,
      status,
      notes: notes.trim() || null,
    };

    const parsed = goalCreateSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check goal details.");
      return;
    }

    setSubmitting(true);
    try {
      if (goal) {
        await updateGoal(goal.id, parsed.data);
      } else {
        await createGoal(parsed.data);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save goal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-dialog-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 p-4 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="goal-dialog-title" className="text-lg font-semibold">
            {isEditing ? "Edit Goal" : "New Goal"}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close goal form"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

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
            <label htmlFor="goal-title" className="text-sm font-medium">
              Title *
            </label>
            <Input
              id="goal-title"
              autoFocus
              placeholder="e.g. Complete Arabic morphology series"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal-desc" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="goal-desc"
              placeholder="Why does this goal matter?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[72px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="goal-status" className="text-sm font-medium">
                Status
              </label>
              <select
                id="goal-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as GoalStatus)}
                className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="not_started">Not started</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="goal-priority" className="text-sm font-medium">
                Priority
              </label>
              <select
                id="goal-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="goal-category" className="text-sm font-medium">
                Category
              </label>
              <select
                id="goal-category"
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

            <div className="space-y-1.5">
              <label htmlFor="goal-start" className="text-sm font-medium">
                Start date
              </label>
              <Input
                id="goal-start"
                type="date"
                dir="ltr"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="goal-target" className="text-sm font-medium">
                Target date
              </label>
              <Input
                id="goal-target"
                type="date"
                dir="ltr"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal-notes" className="text-sm font-medium">
              Notes
            </label>
            <Textarea
              id="goal-notes"
              placeholder="Optional reference notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[72px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save changes" : "Create goal"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
